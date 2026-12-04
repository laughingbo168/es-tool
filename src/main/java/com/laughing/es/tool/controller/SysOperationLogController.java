package com.laughing.es.tool.controller;

import com.laughing.es.tool.domain.dto.PageResult;
import com.laughing.es.tool.domain.dto.Result;
import com.laughing.es.tool.domain.entity.SysOperationLog;
import com.laughing.es.tool.service.SysOperationLogService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.*;

/**
 * 操作日志控制器
 */
@RestController
@RequestMapping("/estool/system/operation-log")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class SysOperationLogController {

    private final SysOperationLogService operationLogService;

    /**
     * 分页查询操作日志
     */
    @GetMapping("/list")
    public Result<PageResult<SysOperationLog>> list(
            @RequestParam(required = false) String username,
            @RequestParam(required = false) String module,
            @RequestParam(required = false) String operationType,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "desc") String order) {

        Sort sort = order.equalsIgnoreCase("asc")
                ? Sort.by(sortBy).ascending()
                : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(page, size, sort);

        Page<SysOperationLog> result;
        if (username != null && !username.isEmpty()) {
            result = operationLogService.findByUsername(username, pageable);
        } else if (module != null && !module.isEmpty()) {
            result = operationLogService.findByModule(module, pageable);
        } else if (operationType != null && !operationType.isEmpty()) {
            result = operationLogService.findByOperationType(operationType, pageable);
        } else {
            result = operationLogService.findAll(pageable);
        }

        return Result.success(PageResult.from(result));
    }

    /**
     * 删除日志
     */
    @DeleteMapping("/{id}")
    public Result<Void> delete(@PathVariable Long id) {
        try {
            operationLogService.deleteById(id);
            return Result.success(null);
        } catch (Exception e) {
            return Result.error(e.getMessage());
        }
    }

    /**
     * 清空所有日志
     */
    @DeleteMapping("/clear")
    public Result<Void> clearAll() {
        try {
            operationLogService.deleteAll();
            return Result.success(null);
        } catch (Exception e) {
            return Result.error(e.getMessage());
        }
    }

    /**
     * 批量删除N天前的日志
     */
    @DeleteMapping("/batch-delete")
    public Result<Integer> batchDeleteBeforeDays(@RequestParam int days) {
        try {
            if (days <= 0) {
                return Result.error("天数必须大于0");
            }
            int deletedCount = operationLogService.deleteLogsBeforeDays(days);
            return Result.success("成功删除 " + deletedCount + " 条日志", deletedCount);
        } catch (Exception e) {
            return Result.error(e.getMessage());
        }
    }
}
