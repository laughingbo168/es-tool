package com.laughing.es.tool.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.laughing.es.tool.domain.dto.RoleDTO;
import com.laughing.es.tool.domain.entity.SysRole;
import com.laughing.es.tool.repository.SysRoleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * 角色服务
 */
@Service
@RequiredArgsConstructor
public class SysRoleService {

    private final SysRoleRepository roleRepository;
    private final ObjectMapper objectMapper;

    /**
     * 分页查询角色列表
     */
    public Page<RoleDTO> findAll(Pageable pageable) {
        return roleRepository.findAll(pageable).map(this::convertToDTO);
    }

    /**
     * 根据ID查询角色
     */
    public Optional<RoleDTO> findById(Long id) {
        return roleRepository.findById(id).map(this::convertToDTO);
    }

    /**
     * 保存角色（新增或更新）
     */
    @Transactional
    public RoleDTO save(RoleDTO roleDTO) {
        SysRole role = new SysRole();
        if (roleDTO.getId() != null) {
            role = roleRepository.findById(roleDTO.getId())
                    .orElseThrow(() -> new RuntimeException("角色不存在"));
        }

        role.setRoleCode(roleDTO.getRoleCode());
        role.setRoleName(roleDTO.getRoleName());
        role.setDescription(roleDTO.getDescription());

        // 将菜单权限列表转换为JSON字符串存储
        try {
            if (roleDTO.getMenuPermissions() != null) {
                role.setMenuPermissions(objectMapper.writeValueAsString(roleDTO.getMenuPermissions()));
            }
        } catch (Exception e) {
            throw new RuntimeException("菜单权限序列化失败", e);
        }

        SysRole savedRole = roleRepository.save(role);
        return convertToDTO(savedRole);
    }

    /**
     * 删除角色
     */
    @Transactional
    public void deleteById(Long id) {
        roleRepository.deleteById(id);
    }

    /**
     * 实体转DTO
     */
    private RoleDTO convertToDTO(SysRole role) {
        RoleDTO dto = new RoleDTO();
        dto.setId(role.getId());
        dto.setRoleCode(role.getRoleCode());
        dto.setRoleName(role.getRoleName());
        dto.setDescription(role.getDescription());

        // 将JSON字符串转换为菜单权限列表
        try {
            if (role.getMenuPermissions() != null && !role.getMenuPermissions().isEmpty()) {
                dto.setMenuPermissions(
                    objectMapper.readValue(role.getMenuPermissions(), new TypeReference<List<String>>() {})
                );
            } else {
                dto.setMenuPermissions(new ArrayList<>());
            }
        } catch (Exception e) {
            dto.setMenuPermissions(new ArrayList<>());
        }

        return dto;
    }
}
