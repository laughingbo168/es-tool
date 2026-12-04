package com.laughing.es.tool.controller;

import com.laughing.es.tool.annotation.OperationLog;
import com.laughing.es.tool.domain.dto.Result;
import com.laughing.es.tool.domain.dto.UserDTO;
import com.laughing.es.tool.service.SysUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * 用户管理控制器
 */
@RestController
@RequestMapping("/estool/system/user")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class SysUserController {

    private final SysUserService userService;

    /**
     * 分页查询用户列表
     */
    @GetMapping("/list")
    @OperationLog(module = "系统管理", type = "QUERY", description = "查询用户列表")
    public Result<Page<UserDTO>> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "desc") String order) {

        Sort sort = order.equalsIgnoreCase("asc")
                ? Sort.by(sortBy).ascending()
                : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(page, size, sort);

        return Result.success(userService.findAll(pageable));
    }

    /**
     * 根据ID查询用户
     */
    @GetMapping("/{id}")
    public Result<UserDTO> getById(@PathVariable Long id) {
        return userService.findById(id)
                .map(Result::success)
                .orElseGet(() -> Result.error("用户不存在"));
    }

    /**
     * 保存用户（新增或更新）
     */
    @PostMapping
    @OperationLog(module = "系统管理", type = "CREATE", description = "#userDTO.id == null ? '新增用户: ' + #userDTO.username : '修改用户: ' + #userDTO.username")
    public Result<UserDTO> save(@RequestBody UserDTO userDTO) {
        return Result.success(userService.save(userDTO));
    }

    /**
     * 删除用户
     */
    @DeleteMapping("/{id}")
    @OperationLog(module = "系统管理", type = "DELETE", description = "'删除用户ID: ' + #id")
    public Result<Void> delete(@PathVariable Long id) {
        userService.deleteById(id);
        return Result.success(null);
    }

    /**
     * 重置密码
     */
    @PostMapping("/{id}/reset-password")
    @OperationLog(module = "系统管理", type = "UPDATE", description = "'重置用户密码ID: ' + #id")
    public Result<Map<String, Object>> resetPassword(@PathVariable Long id) {
        return Result.success(userService.resetPassword(id));
    }
}
