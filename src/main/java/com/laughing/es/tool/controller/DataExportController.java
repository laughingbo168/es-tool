package com.laughing.es.tool.controller;

import com.laughing.es.tool.annotation.OperationLog;
import com.laughing.es.tool.domain.dto.EsDataTaskDTO;
import com.laughing.es.tool.domain.dto.Result;
import com.laughing.es.tool.service.DataExportService;
import com.laughing.es.tool.service.EsDataTaskService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * 数据导出接口
 */
@RestController
@RequestMapping("/estool/data/export")
@RequiredArgsConstructor
public class DataExportController {

    private final DataExportService dataExportService;
    private final EsDataTaskService dataTaskService;

    /**
     * 导出JSON格式
     */
    @PostMapping("/json")
    @OperationLog(module = "数据管理", type = "QUERY", description = "'导出JSON数据: ' + #indexName")
    public Result<EsDataTaskDTO> exportJson(
            @RequestParam Long serverId,
            @RequestParam String indexName,
            @RequestParam(required = false) String dsl,
            @RequestParam(defaultValue = "10000") int maxCount) {
        try {
            return Result.success(dataTaskService.submitExport(serverId, indexName, dsl, maxCount, "json"));
        } catch (Exception e) {
            return Result.error(e.getMessage());
        }
    }

    /**
     * 导出CSV格式
     */
    @PostMapping("/csv")
    @OperationLog(module = "数据管理", type = "QUERY", description = "'导出CSV数据: ' + #indexName")
    public Result<EsDataTaskDTO> exportCsv(
            @RequestParam Long serverId,
            @RequestParam String indexName,
            @RequestParam(required = false) String dsl,
            @RequestParam(defaultValue = "10000") int maxCount) {
        try {
            return Result.success(dataTaskService.submitExport(serverId, indexName, dsl, maxCount, "csv"));
        } catch (Exception e) {
            return Result.error(e.getMessage());
        }
    }

    /** 导出 SQL INSERT 格式。 */
    @PostMapping("/sql")
    @OperationLog(module = "数据管理", type = "QUERY", description = "'导出SQL数据: ' + #indexName")
    public Result<EsDataTaskDTO> exportSql(
            @RequestParam Long serverId,
            @RequestParam String indexName,
            @RequestParam(required = false) String dsl,
            @RequestParam(defaultValue = "10000") int maxCount) {
        try {
            return Result.success(dataTaskService.submitExport(serverId, indexName, dsl, maxCount, "sql"));
        } catch (Exception e) {
            return Result.error(e.getMessage());
        }
    }

    /**
     * 预览导出数据
     */
    @GetMapping("/preview")
    @OperationLog(module = "数据管理", type = "QUERY", description = "'预览导出数据: ' + #indexName")
    public Result<Map<String, Object>> preview(
            @RequestParam Long serverId,
            @RequestParam String indexName,
            @RequestParam(required = false) String dsl,
            @RequestParam(defaultValue = "100") int maxCount) {
        try {
            if (dsl == null || dsl.isEmpty()) {
                dsl = "{\"query\":{\"match_all\":{}}}";
            }
            return Result.success(dataExportService.previewExport(serverId, indexName, dsl, maxCount));
        } catch (Exception e) {
            return Result.error(e.getMessage());
        }
    }
}
