package com.laughing.es.tool.service;

import com.laughing.es.tool.domain.dto.IndexTemplateGroupDTO;
import com.laughing.es.tool.domain.entity.IndexTemplateGroup;
import com.laughing.es.tool.repository.IndexTemplateRepository;
import com.laughing.es.tool.repository.IndexTemplateGroupRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
@RequiredArgsConstructor
public class IndexTemplateGroupService {
    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private final IndexTemplateGroupRepository groupRepository;
    private final IndexTemplateRepository templateRepository;

    public List<IndexTemplateGroupDTO> list() {
        return groupRepository.findAllByOrderBySortOrderAscIdAsc().stream().map(this::toDTO).toList();
    }

    @Transactional
    public IndexTemplateGroupDTO create(IndexTemplateGroupDTO dto) {
        validateName(dto.getName(), null);
        IndexTemplateGroup group = new IndexTemplateGroup();
        apply(dto, group);
        group.setCreateTime(LocalDateTime.now());
        group.setUpdateTime(LocalDateTime.now());
        return toDTO(groupRepository.save(group));
    }

    @Transactional
    public IndexTemplateGroupDTO update(Long id, IndexTemplateGroupDTO dto) {
        IndexTemplateGroup group = find(id);
        validateName(dto.getName(), id);
        apply(dto, group);
        group.setUpdateTime(LocalDateTime.now());
        return toDTO(groupRepository.save(group));
    }

    @Transactional
    public void delete(Long id) {
        find(id);
        templateRepository.clearGroupIdByGroupId(id);
        groupRepository.deleteById(id);
    }

    public IndexTemplateGroup find(Long id) {
        return groupRepository.findById(id).orElseThrow(() -> new RuntimeException("模板组不存在"));
    }

    private void validateName(String name, Long id) {
        if (name == null || name.isBlank()) throw new RuntimeException("模板组名称不能为空");
        boolean exists = id == null ? groupRepository.existsByName(name.trim()) : groupRepository.existsByNameAndIdNot(name.trim(), id);
        if (exists) throw new RuntimeException("模板组名称已存在");
    }

    private void apply(IndexTemplateGroupDTO dto, IndexTemplateGroup group) {
        group.setName(dto.getName().trim());
        group.setDescription(dto.getDescription());
        group.setSortOrder(dto.getSortOrder() == null ? 0 : dto.getSortOrder());
        group.setStatus("disabled".equals(dto.getStatus()) ? "disabled" : "enabled");
    }

    private IndexTemplateGroupDTO toDTO(IndexTemplateGroup group) {
        IndexTemplateGroupDTO dto = new IndexTemplateGroupDTO();
        dto.setId(group.getId()); dto.setName(group.getName()); dto.setDescription(group.getDescription());
        dto.setSortOrder(group.getSortOrder()); dto.setStatus(group.getStatus());
        dto.setCreateTime(group.getCreateTime() == null ? null : group.getCreateTime().format(FMT));
        dto.setUpdateTime(group.getUpdateTime() == null ? null : group.getUpdateTime().format(FMT));
        return dto;
    }
}
