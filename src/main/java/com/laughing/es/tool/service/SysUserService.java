package com.laughing.es.tool.service;

import com.laughing.es.tool.domain.entity.SysUser;
import com.laughing.es.tool.domain.dto.UserDTO;
import com.laughing.es.tool.repository.SysRoleRepository;
import com.laughing.es.tool.repository.SysUserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

/**
 * 用户服务
 */
@Service
@RequiredArgsConstructor
public class SysUserService {

    private static final SecureRandom PASSWORD_RANDOM = new SecureRandom();

    private final SysUserRepository userRepository;
    private final SysRoleRepository roleRepository;

    /**
     * 分页查询用户列表
     */
    public Page<UserDTO> findAll(Pageable pageable) {
        return userRepository.findAll(pageable).map(this::convertToDTO);
    }

    /**
     * 根据ID查询用户
     */
    public Optional<UserDTO> findById(Long id) {
        return userRepository.findById(id).map(this::convertToDTO);
    }

    /**
     * 保存用户（新增或更新）
     */
    @Transactional
    public UserDTO save(UserDTO userDTO) {
        SysUser user = new SysUser();
        if (userDTO.getId() != null) {
            user = userRepository.findById(userDTO.getId())
                    .orElseThrow(() -> new RuntimeException("用户不存在"));
        }

        user.setUsername(userDTO.getUsername());
        user.setRealName(userDTO.getRealName());
        user.setEmail(userDTO.getEmail());
        user.setPhone(userDTO.getPhone());
        user.setRoleId(userDTO.getRoleId());
        user.setStatus(userDTO.getStatus());

        // 新增用户时设置默认密码（明文）
        if (userDTO.getId() == null) {
            user.setPassword("123456");
        }

        SysUser savedUser = userRepository.save(user);
        return convertToDTO(savedUser);
    }

    /**
     * 删除用户
     */
    @Transactional
    public void deleteById(Long id) {
        userRepository.deleteById(id);
    }

    /**
     * 重置密码
     */
    public Map<String, Object> resetPassword(Long id) {
        SysUser user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("用户不存在"));
        String initialPassword = String.format("%06d", PASSWORD_RANDOM.nextInt(1_000_000));
        user.setPassword(initialPassword);
        userRepository.save(user);

        Map<String, Object> result = new HashMap<>();
        result.put("password", initialPassword);
        result.put("message", "密码已重置为: " + initialPassword);
        return result;
    }

    /**
     * 实体转DTO
     */
    private UserDTO convertToDTO(SysUser user) {
        UserDTO dto = new UserDTO();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setRealName(user.getRealName());
        dto.setEmail(user.getEmail());
        dto.setPhone(user.getPhone());
        dto.setRoleId(user.getRoleId());
        dto.setStatus(user.getStatus());

        // 获取角色名称
        if (user.getRoleId() != null) {
            roleRepository.findById(user.getRoleId())
                    .ifPresent(role -> dto.setRoleName(role.getRoleName()));
        }

        return dto;
    }
}
