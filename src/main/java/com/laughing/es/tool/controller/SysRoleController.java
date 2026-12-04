package com.laughing.es.tool.controller;

import com.laughing.es.tool.annotation.OperationLog;
import com.laughing.es.tool.domain.dto.Result;
import com.laughing.es.tool.domain.dto.RoleDTO;
import com.laughing.es.tool.service.SysRoleService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 角色管理控制器
 */
@RestController
@RequestMapping("/estool/system/role")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class SysRoleController {

    private final SysRoleService roleService;

    /**
     * 分页查询角色列表
     */
    @GetMapping("/list")
    @OperationLog(module = "系统管理", type = "QUERY", description = "查询角色列表")
    public Result<Page<RoleDTO>> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "desc") String order) {

        Sort sort = order.equalsIgnoreCase("asc")
                ? Sort.by(sortBy).ascending()
                : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(page, size, sort);

        return Result.success(roleService.findAll(pageable));
    }

    /**
     * 查询所有角色（用于下拉选择）
     */
    @GetMapping("/all")
    public Result<List<RoleDTO>> all() {
        Pageable pageable = PageRequest.of(0, 1000, Sort.by("id").ascending());
        return Result.success(roleService.findAll(pageable).getContent());
    }

    /**
     * 根据ID查询角色
     */
    @GetMapping("/{id}")
    public Result<RoleDTO> getById(@PathVariable Long id) {
        return roleService.findById(id)
                .map(Result::success)
                .orElseGet(() -> Result.error("角色不存在"));
    }

    /**
     * 保存角色（新增或更新）
     */
    @PostMapping
    @OperationLog(module = "系统管理", type = "CREATE", description = "#roleDTO.id == null ? '新增角色: ' + #roleDTO.roleName : '修改角色: ' + #roleDTO.roleName")
    public Result<RoleDTO> save(@RequestBody RoleDTO roleDTO) {
        return Result.success(roleService.save(roleDTO));
    }

    /**
     * 删除角色
     */
    @DeleteMapping("/{id}")
    @OperationLog(module = "系统管理", type = "DELETE", description = "'删除角色ID: ' + #id")
    public Result<Void> delete(@PathVariable Long id) {
        roleService.deleteById(id);
        return Result.success(null);
    }
}
