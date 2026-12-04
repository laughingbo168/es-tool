package com.laughing.es.tool.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.laughing.es.tool.domain.dto.*;
import com.laughing.es.tool.domain.entity.IndexTemplate;
import com.laughing.es.tool.domain.entity.IndexTemplateScenario;
import com.laughing.es.tool.domain.entity.IndexTemplateScenarioItem;
import com.laughing.es.tool.repository.IndexTemplateRepository;
import com.laughing.es.tool.repository.IndexTemplateScenarioItemRepository;
import com.laughing.es.tool.repository.IndexTemplateScenarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;

/** 场景只管理模板组合；创建规则始终以模板当前配置为准。 */
@Service
@RequiredArgsConstructor
public class IndexTemplateScenarioService {
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("yyyyMMdd");
    private static final DateTimeFormatter DATE_TIME = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private final IndexTemplateScenarioRepository scenarioRepository;
    private final IndexTemplateScenarioItemRepository itemRepository;
    private final IndexTemplateRepository templateRepository;
    private final IndexTemplateService templateService;
    private final IndexCreateService indexCreateService;
    private final ObjectMapper objectMapper;

    public List<IndexTemplateScenarioDTO> list() {
        return scenarioRepository.findAll().stream()
                .sorted(Comparator.comparing(IndexTemplateScenario::getUpdateTime, Comparator.nullsLast(Comparator.reverseOrder())))
                .map(this::toDTO).toList();
    }

    public IndexTemplateScenarioDTO get(Long id) { return toDTO(find(id)); }

    @Transactional
    public IndexTemplateScenarioDTO create(IndexTemplateScenarioDTO dto) {
        validate(dto, null);
        IndexTemplateScenario entity = new IndexTemplateScenario();
        copy(dto, entity);
        entity.setCode("scenario-" + UUID.randomUUID());
        return save(entity, dto.getTemplateIds());
    }

    @Transactional
    public IndexTemplateScenarioDTO update(Long id, IndexTemplateScenarioDTO dto) {
        validate(dto, id);
        IndexTemplateScenario entity = find(id);
        copy(dto, entity);
        itemRepository.deleteByScenarioId(id);
        // 新关联使用 IDENTITY 主键保存时会立即发起 INSERT；先同步删除旧关联，避免唯一约束先命中旧行。
        itemRepository.flush();
        return save(entity, dto.getTemplateIds());
    }

    @Transactional
    public IndexTemplateScenarioDTO copy(Long id) {
        IndexTemplateScenario source = find(id);
        IndexTemplateScenario copy = new IndexTemplateScenario();
        copy.setName(source.getName() + " - 副本");
        copy.setCode(source.getCode() + "-copy-" + System.currentTimeMillis());
        copy.setDescription(source.getDescription());
        copy.setStatus("disabled");
        List<Long> ids = itemRepository.findByScenarioIdOrderBySortOrderAsc(id).stream().map(IndexTemplateScenarioItem::getTemplateId).toList();
        return save(copy, ids);
    }

    @Transactional
    public void delete(Long id) {
        itemRepository.deleteByScenarioId(id);
        scenarioRepository.delete(find(id));
    }

    @Transactional
    public IndexTemplateScenarioDTO changeStatus(Long id, String status) {
        if (!Set.of("enabled", "disabled").contains(status)) throw new IllegalArgumentException("场景状态只能为 enabled 或 disabled");
        IndexTemplateScenario entity = find(id);
        entity.setStatus(status);
        return toDTO(scenarioRepository.save(entity));
    }

    public IndexTemplateScenarioPreviewDTO preview(Long scenarioId, IndexTemplateScenarioExecuteDTO request) {
        validateExecution(request);
        IndexTemplateScenario scenario = findEnabled(scenarioId);
        IndexTemplateScenarioPreviewDTO result = new IndexTemplateScenarioPreviewDTO();
        for (IndexTemplate template : templatesOf(scenario.getId())) {
            IndexCreatePreviewDTO preview = indexCreateService.generateIndexPreview(toCreateDTO(template, request));
            IndexTemplateScenarioPreviewDTO.TemplatePreview item = new IndexTemplateScenarioPreviewDTO.TemplatePreview();
            item.setTemplateId(template.getId());
            item.setTemplateName(template.getName());
            item.setIndexType(template.getIndexType());
            item.setPreview(preview);
            result.getTemplates().add(item);
            result.setTotalIndices(result.getTotalIndices() + preview.getIndices().size());
            result.setTotalAliases(result.getTotalAliases() + preview.getAliases().size());
        }
        return result;
    }

    public IndexTemplateScenarioExecutionResultDTO execute(Long scenarioId, IndexTemplateScenarioExecuteDTO request) {
        validateExecution(request);
        IndexTemplateScenario scenario = findEnabled(scenarioId);
        String batchId = UUID.randomUUID().toString();
        IndexTemplateScenarioExecutionResultDTO result = new IndexTemplateScenarioExecutionResultDTO();
        result.setBatchId(batchId);
        for (IndexTemplate template : templatesOf(scenario.getId())) {
            IndexCreateDTO create = toCreateDTO(template, request);
            result.getLogs().add(indexCreateService.execute(create, template.getMappingJson(), template.getName(), batchId,
                    scenario.getId(), scenario.getName(), scenarioSnapshot(scenario, request)));
        }
        return result;
    }

    private IndexCreateDTO toCreateDTO(IndexTemplate template, IndexTemplateScenarioExecuteDTO request) {
        IndexCreateDTO dto = new IndexCreateDTO();
        dto.setTemplateId(template.getId());
        dto.setTemplateName(template.getName());
        dto.setServerId(request.getServerId());
        dto.setIndexPrefix(nullToEmpty(request.getIndexPrefix()));
        dto.setIndexName(template.getIndexName());
        dto.setIndexType(template.getIndexType());
        dto.setDateInterval(template.getDateInterval());
        dto.setSliceStart(template.getSliceStart());
        dto.setSliceEnd(template.getSliceEnd());
        dto.setPrefixForRead(prefix(request.getIndexPrefix(), template.getPrefixForRead()));
        dto.setPrefixForWrite(prefix(request.getIndexPrefix(), template.getPrefixForWrite()));
        dto.setAliasMode(template.getAliasMode());
        dto.setStartDate(request.getStartDate());
        dto.setEndDate(request.getEndDate());
        return dto;
    }

    private String prefix(String commonPrefix, String configuredPrefix) {
        return configuredPrefix == null || configuredPrefix.isBlank() ? null : nullToEmpty(commonPrefix) + configuredPrefix;
    }
    private String nullToEmpty(String value) { return value == null ? "" : value; }

    private void validateExecution(IndexTemplateScenarioExecuteDTO request) {
        if (request.getServerId() == null) throw new IllegalArgumentException("请选择目标 ES 服务器");
        if (request.getStartDate() == null || request.getEndDate() == null) throw new IllegalArgumentException("请设置开始时间和结束时间");
        try {
            if (LocalDate.parse(request.getStartDate(), DATE).isAfter(LocalDate.parse(request.getEndDate(), DATE))) {
                throw new IllegalArgumentException("结束时间不能早于开始时间");
            }
        } catch (java.time.format.DateTimeParseException e) {
            throw new IllegalArgumentException("开始时间和结束时间必须为 yyyyMMdd 格式");
        }
    }

    private String scenarioSnapshot(IndexTemplateScenario scenario, IndexTemplateScenarioExecuteDTO request) {
        try { return objectMapper.writeValueAsString(Map.of("scenarioId", scenario.getId(), "scenarioName", scenario.getName(), "request", request)); }
        catch (Exception e) { return "{}"; }
    }

    private void validate(IndexTemplateScenarioDTO dto, Long id) {
        if (dto.getName() == null || dto.getName().isBlank()) throw new IllegalArgumentException("场景名称不能为空");
        if (dto.getTemplateIds() == null || dto.getTemplateIds().isEmpty()) throw new IllegalArgumentException("请至少选择一个索引模板");
        if (new HashSet<>(dto.getTemplateIds()).size() != dto.getTemplateIds().size()) throw new IllegalArgumentException("同一场景不能重复选择模板");
        if (templateRepository.findAllById(dto.getTemplateIds()).size() != dto.getTemplateIds().size()) throw new IllegalArgumentException("存在已删除的索引模板");
    }

    private IndexTemplateScenarioDTO save(IndexTemplateScenario scenario, List<Long> templateIds) {
        scenario = scenarioRepository.save(scenario);
        int order = 0;
        for (Long templateId : templateIds) {
            IndexTemplateScenarioItem item = new IndexTemplateScenarioItem();
            item.setScenarioId(scenario.getId()); item.setTemplateId(templateId); item.setSortOrder(order++);
            itemRepository.save(item);
        }
        return toDTO(scenario);
    }

    private List<IndexTemplate> templatesOf(Long scenarioId) {
        Map<Long, IndexTemplate> map = new HashMap<>();
        for (IndexTemplate template : templateRepository.findAll()) map.put(template.getId(), template);
        return itemRepository.findByScenarioIdOrderBySortOrderAsc(scenarioId).stream().map(item -> {
            IndexTemplate template = map.get(item.getTemplateId());
            if (template == null) throw new IllegalStateException("场景引用的索引模板已删除: " + item.getTemplateId());
            return template;
        }).toList();
    }

    private IndexTemplateScenarioDTO toDTO(IndexTemplateScenario entity) {
        IndexTemplateScenarioDTO dto = new IndexTemplateScenarioDTO();
        dto.setId(entity.getId()); dto.setName(entity.getName()); dto.setDescription(entity.getDescription()); dto.setStatus(entity.getStatus());
        dto.setCreateTime(entity.getCreateTime() == null ? null : entity.getCreateTime().format(DATE_TIME));
        dto.setUpdateTime(entity.getUpdateTime() == null ? null : entity.getUpdateTime().format(DATE_TIME));
        for (IndexTemplateScenarioItem item : itemRepository.findByScenarioIdOrderBySortOrderAsc(entity.getId())) dto.getTemplateIds().add(item.getTemplateId());
        for (Long id : dto.getTemplateIds()) { IndexTemplateDTO template = templateService.getById(id); if (template != null) dto.getTemplates().add(template); }
        return dto;
    }

    private void copy(IndexTemplateScenarioDTO dto, IndexTemplateScenario entity) {
        entity.setName(dto.getName().trim()); entity.setDescription(dto.getDescription());
        entity.setStatus(dto.getStatus() == null ? "enabled" : dto.getStatus());
    }
    private IndexTemplateScenario find(Long id) { return scenarioRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("模板场景不存在")); }
    private IndexTemplateScenario findEnabled(Long id) { IndexTemplateScenario scenario = find(id); if (!"enabled".equals(scenario.getStatus())) throw new IllegalStateException("模板场景已停用"); return scenario; }
}
