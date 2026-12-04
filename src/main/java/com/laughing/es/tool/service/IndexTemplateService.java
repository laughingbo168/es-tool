package com.laughing.es.tool.service;

import com.laughing.es.tool.domain.dto.IndexTemplateBatchCreateDTO;
import com.laughing.es.tool.domain.dto.IndexTemplateDTO;
import com.laughing.es.tool.domain.entity.IndexTemplate;
import com.laughing.es.tool.domain.entity.IndexTemplateGroup;
import com.laughing.es.tool.domain.dto.IndexTemplateBatchCreateResultDTO;
import com.laughing.es.tool.repository.IndexTemplateGroupRepository;
import com.laughing.es.tool.repository.IndexTemplateRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;

/**
 * 索引模板Service - 简化版，直接存储 mapping JSON
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class IndexTemplateService {

    private final IndexTemplateRepository indexTemplateRepository;
    private final IndexTemplateGroupRepository groupRepository;
    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    /**
     * 查询模板列表
     */
    public List<IndexTemplateDTO> list(String name) {
        return list(name, null, false);
    }

    /** 按名称、分组或未分组状态查询模板。 */
    public List<IndexTemplateDTO> list(String name, Long groupId, boolean ungrouped) {
        List<IndexTemplate> templates;
        boolean hasName = name != null && !name.isBlank();
        if (ungrouped) {
            templates = hasName ? indexTemplateRepository.findByNameContainingAndGroupIdIsNull(name) : indexTemplateRepository.findByGroupIdIsNull();
        } else if (groupId != null) {
            templates = hasName ? indexTemplateRepository.findByNameContainingAndGroupId(name, groupId) : indexTemplateRepository.findByGroupId(groupId);
        } else if (hasName) {
            templates = indexTemplateRepository.findByNameContaining(name);
        } else {
            templates = indexTemplateRepository.findAll();
        }
        return templates.stream().map(this::toDTO).collect(Collectors.toList());
    }

    /**
     * 根据ID查询
     */
    public IndexTemplateDTO getById(Long id) {
        return indexTemplateRepository.findById(id).map(this::toDTO).orElse(null);
    }

    /**
     * 创建模板
     */
    @Transactional
    public IndexTemplateDTO create(IndexTemplateDTO dto) {
        validateTemplateName(dto.getName());
        IndexTemplate template = toEntity(dto);
        validateGroupForCreate(dto.getGroupId());
        template.setCreateTime(LocalDateTime.now());
        template.setUpdateTime(LocalDateTime.now());
        template = indexTemplateRepository.save(template);
        return toDTO(template);
    }

    /**
     * 批量创建不使用整体事务，单个条目的失败不能回滚已成功创建的模板。
     */
    public IndexTemplateBatchCreateResultDTO batchCreate(IndexTemplateBatchCreateDTO request) {
        if (request == null || request.getItems() == null || request.getItems().isEmpty()) {
            throw new IllegalArgumentException("请选择至少一个有效模板文件");
        }
        IndexTemplateBatchCreateResultDTO result = new IndexTemplateBatchCreateResultDTO();
        for (IndexTemplateBatchCreateDTO.Item item : request.getItems()) {
            IndexTemplateBatchCreateResultDTO.ItemResult itemResult = new IndexTemplateBatchCreateResultDTO.ItemResult();
            itemResult.setFileName(item.getFileName());
            itemResult.setName(item.getName());
            try {
                IndexTemplateDTO dto = new IndexTemplateDTO();
                dto.setName(item.getName());
                dto.setIndexName(item.getIndexName());
                dto.setMappingJson(item.getMappingJson());
                dto.setGroupId(request.getGroupId());
                dto.setIndexType(request.getIndexType());
                dto.setDateInterval(request.getDateInterval());
                dto.setAliasMode(request.getAliasMode());
                IndexTemplateDTO created = create(dto);
                itemResult.setSuccess(true);
                itemResult.setTemplateId(created.getId());
                result.setSuccessCount(result.getSuccessCount() + 1);
            } catch (Exception exception) {
                itemResult.setSuccess(false);
                itemResult.setErrorMessage(exception.getMessage() == null ? "导入失败" : exception.getMessage());
                result.setFailedCount(result.getFailedCount() + 1);
            }
            result.getItems().add(itemResult);
        }
        return result;
    }

    /**
     * 更新模板
     */
    @Transactional
    public IndexTemplateDTO update(Long id, IndexTemplateDTO dto) {
        IndexTemplate template = indexTemplateRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("模板不存在"));
        template.setName(dto.getName());
        template.setDescription(dto.getDescription());
        template.setIndexName(dto.getIndexName());
        template.setIndexType(dto.getIndexType());
        template.setDateInterval(dto.getDateInterval());
        template.setSliceStart(dto.getSliceStart());
        template.setSliceEnd(dto.getSliceEnd());
        template.setPrefixForRead(dto.getPrefixForRead());
        template.setPrefixForWrite(dto.getPrefixForWrite());
        template.setAliasMode(dto.getAliasMode());
        template.setMappingJson(dto.getMappingJson());
        if (!java.util.Objects.equals(template.getGroupId(), dto.getGroupId())) {
            validateGroupForCreate(dto.getGroupId());
        }
        template.setGroupId(dto.getGroupId());
        template.setUpdateTime(LocalDateTime.now());
        template = indexTemplateRepository.save(template);
        return toDTO(template);
    }

    /**
     * 删除模板
     */
    @Transactional
    public void delete(Long id) {
        indexTemplateRepository.deleteById(id);
    }

    /**
     * 转换为DTO
     */
    private IndexTemplateDTO toDTO(IndexTemplate entity) {
        IndexTemplateDTO dto = new IndexTemplateDTO();
        dto.setId(entity.getId());
        dto.setName(entity.getName());
        dto.setDescription(entity.getDescription());
        dto.setGroupId(entity.getGroupId());
        dto.setIndexName(entity.getIndexName());
        dto.setIndexType(entity.getIndexType());
        dto.setDateInterval(entity.getDateInterval());
        dto.setSliceStart(entity.getSliceStart());
        dto.setSliceEnd(entity.getSliceEnd());
        dto.setPrefixForRead(entity.getPrefixForRead());
        dto.setPrefixForWrite(entity.getPrefixForWrite());
        dto.setAliasMode(entity.getAliasMode());
        dto.setMappingJson(entity.getMappingJson());
        dto.setCreateTime(entity.getCreateTime() != null ? entity.getCreateTime().format(FMT) : null);
        dto.setUpdateTime(entity.getUpdateTime() != null ? entity.getUpdateTime().format(FMT) : null);
        return dto;
    }

    private IndexTemplate toEntity(IndexTemplateDTO dto) {
        IndexTemplate template = new IndexTemplate();
        template.setId(dto.getId());
        template.setName(dto.getName());
        template.setDescription(dto.getDescription());
        template.setGroupId(dto.getGroupId());
        template.setIndexName(dto.getIndexName());
        template.setIndexType(dto.getIndexType());
        template.setDateInterval(dto.getDateInterval());
        template.setSliceStart(dto.getSliceStart());
        template.setSliceEnd(dto.getSliceEnd());
        template.setPrefixForRead(dto.getPrefixForRead());
        template.setPrefixForWrite(dto.getPrefixForWrite());
        template.setAliasMode(dto.getAliasMode());
        template.setMappingJson(dto.getMappingJson());
        return template;
    }

    private void validateGroupForCreate(Long groupId) {
        if (groupId == null) return;
        IndexTemplateGroup group = groupRepository.findById(groupId)
                .orElseThrow(() -> new RuntimeException("模板组不存在"));
        if (!"enabled".equals(group.getStatus())) {
            throw new RuntimeException("模板组已停用，不能归入该分组");
        }
    }

    private void validateTemplateName(String name) {
        if (name == null || name.isBlank()) throw new IllegalArgumentException("模板名称不能为空");
        if (indexTemplateRepository.existsByName(name.trim())) throw new IllegalArgumentException("模板名称已存在");
    }
}
