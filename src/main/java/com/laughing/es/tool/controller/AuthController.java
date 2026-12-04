package com.laughing.es.tool.controller;

import com.laughing.es.tool.config.AuthConfig;
import com.laughing.es.tool.domain.entity.SysRole;
import com.laughing.es.tool.domain.entity.SysUser;
import com.laughing.es.tool.repository.SysRoleRepository;
import com.laughing.es.tool.repository.SysUserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

/**
 * 认证控制器
 */
@Slf4j
@RestController
@RequestMapping("/estool/auth")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class AuthController {

    private final AuthConfig authConfig;
    private final SysUserRepository userRepository;
    private final SysRoleRepository roleRepository;

    /**
     * 登录
     */
    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody Map<String, String> params) {
        Map<String, Object> result = new HashMap<>();
        String username = params.get("username");
        String password = params.get("password");

        if (username == null || password == null) {
            result.put("code", 400);
            result.put("message", "用户名和密码不能为空");
            return result;
        }

        // 1. 检查超级管理员。配置密码仅作为首次密码；修改后的密码持久化在 sys_user。
        if (authConfig.getUsername().equals(username) && adminPasswordMatches(username, password)) {
            log.info("超级管理员登录: {}", username);
            result.put("code", 200);
            result.put("message", "登录成功");
            result.put("data", Map.of(
                "token", "super-admin-token-" + System.currentTimeMillis(),
                "username", username,
                "role", "SUPER_ADMIN",
                "roleName", "超级管理员"
            ));
            return result;
        }

        // 2. 检查数据库中的普通用户
        Optional<SysUser> userOpt = userRepository.findByUsername(username);
        if (userOpt.isPresent()) {
            SysUser user = userOpt.get();

            // 检查用户状态
            if (!"active".equals(user.getStatus())) {
                result.put("code", 403);
                result.put("message", "用户已被禁用，请联系管理员");
                return result;
            }

            // 验证密码（明文比较）
            if (user.getPassword().equals(password)) {
                log.info("普通用户登录: {}", username);

                // 获取角色信息和菜单权限
                String roleName = "普通用户";
                Long roleId = user.getRoleId();
                String menuPermissions = "[]";

                if (roleId != null) {
                    Optional<SysRole> roleOpt = roleRepository.findById(roleId);
                    if (roleOpt.isPresent()) {
                        SysRole role = roleOpt.get();
                        roleName = role.getRoleName();
                        // 获取角色的菜单权限
                        if (role.getMenuPermissions() != null && !role.getMenuPermissions().isEmpty()) {
                            menuPermissions = role.getMenuPermissions();
                        }
                    }
                }

                result.put("code", 200);
                result.put("message", "登录成功");
                result.put("data", Map.of(
                    "token", "user-token-" + user.getId() + "-" + System.currentTimeMillis(),
                    "username", user.getUsername(),
                    "realName", user.getRealName() != null ? user.getRealName() : user.getUsername(),
                    "roleId", roleId,
                    "roleName", roleName,
                    "menuPermissions", menuPermissions,
                    "role", "USER"
                ));
                return result;
            } else {
                result.put("code", 401);
                result.put("message", "用户名或密码错误");
                return result;
            }
        }

        // 3. 用户不存在
        result.put("code", 401);
        result.put("message", "用户名或密码错误");
        return result;
    }

    /**
     * 登出
     */
    @PostMapping("/logout")
    public Map<String, Object> logout() {
        Map<String, Object> result = new HashMap<>();
        result.put("code", 200);
        result.put("message", "登出成功");
        return result;
    }

    @PostMapping("/change-password")
    public Map<String, Object> changePassword(@RequestBody Map<String, String> params) {
        Map<String, Object> result = new HashMap<>();
        String username = params.get("username");
        String currentPassword = params.get("currentPassword");
        String newPassword = params.get("newPassword");
        if (username == null || currentPassword == null || newPassword == null || newPassword.length() < 8) {
            result.put("code", 400);
            result.put("message", "请填写当前密码；新密码长度至少为 8 位");
            return result;
        }

        if (authConfig.getUsername().equals(username)) {
            if (!adminPasswordMatches(username, currentPassword)) {
                result.put("code", 401);
                result.put("message", "当前密码不正确");
                return result;
            }
            SysUser admin = userRepository.findByUsername(username).orElseGet(() -> SysUser.builder()
                    .username(username).realName("超级管理员").status("active").build());
            admin.setPassword(newPassword);
            userRepository.save(admin);
        } else {
            SysUser user = userRepository.findByUsername(username).orElse(null);
            if (user == null || !"active".equals(user.getStatus()) || !user.getPassword().equals(currentPassword)) {
                result.put("code", 401);
                result.put("message", "当前密码不正确");
                return result;
            }
            user.setPassword(newPassword);
            userRepository.save(user);
        }
        log.info("用户修改密码: {}", username);
        result.put("code", 200);
        result.put("message", "密码修改成功，请重新登录");
        return result;
    }

    private boolean adminPasswordMatches(String username, String password) {
        String effectivePassword = userRepository.findByUsername(username)
                .map(SysUser::getPassword)
                .orElse(authConfig.getPassword());
        return effectivePassword.equals(password);
    }
}
