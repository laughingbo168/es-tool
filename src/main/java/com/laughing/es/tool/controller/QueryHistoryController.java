package com.laughing.es.tool.controller;

import com.laughing.es.tool.annotation.OperationLog;
import com.laughing.es.tool.domain.dto.Result;
import com.laughing.es.tool.domain.entity.QueryHistory;
import com.laughing.es.tool.service.QueryHistoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 查询历史接口
 */
@RestController
@RequestMapping("/estool/es/query-history")
@RequiredArgsConstructor
public class QueryHistoryController {

    private final QueryHistoryService queryHistoryService;

    /**
     * 分页查询历史
     */
    @GetMapping
    @OperationLog(module = "数据管理", type = "QUERY", description = "查询历史记录")
    public Result<Page<QueryHistory>> page(
            @RequestParam(required = false) Long serverId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startTime,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endTime,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return Result.success(queryHistoryService.findPage(serverId, startTime, endTime, page, size));
    }

    /**
     * 获取最新记录
     */
    @GetMapping("/recent")
    @OperationLog(module = "数据管理", type = "QUERY", description = "查询最近历史记录")
    public Result<List<QueryHistory>> recent() {
        return Result.success(queryHistoryService.findRecent());
    }

    /**
     * 根据ID获取
     */
    @GetMapping("/{id}")
    @OperationLog(module = "数据管理", type = "QUERY", description = "'查询历史记录详情 ID: ' + #id")
    public Result<QueryHistory> getById(@PathVariable Long id) {
        return queryHistoryService.findById(id)
                .map(Result::success)
                .orElse(Result.error("记录不存在"));
    }

    /**
     * 保存查询历史
     */
    @PostMapping
    @OperationLog(module = "数据管理", type = "CREATE", description = "保存查询历史")
    public Result<QueryHistory> save(@RequestBody QueryHistory history) {
        return Result.success("保存成功", queryHistoryService.save(history));
    }

    /**
     * 删除记录
     */
    @DeleteMapping("/{id}")
    @OperationLog(module = "数据管理", type = "DELETE", description = "'删除历史记录 ID: ' + #id")
    public Result<Void> delete(@PathVariable Long id) {
        queryHistoryService.delete(id);
        return Result.success("删除成功", null);
    }

    /**
     * 删除指定日期之前的所有记录（包含当天）
     */
    @DeleteMapping("/before")
    @OperationLog(module = "数据管理", type = "DELETE", description = "'删除指定日期前的历史记录: ' + #date")
    public Result<Void> deleteBefore(@RequestParam String date) {
        queryHistoryService.deleteBefore(date);
        return Result.success("删除成功", null);
    }

    /**
     * 删除N天前的记录
     */
    @DeleteMapping("/before-days")
    @OperationLog(module = "数据管理", type = "DELETE", description = "'删除N天前的历史记录: ' + #days + '天'")
    public Result<Void> deleteBeforeDays(@RequestParam int days) {
        queryHistoryService.deleteBeforeDays(days);
        return Result.success("删除成功", null);
    }
}