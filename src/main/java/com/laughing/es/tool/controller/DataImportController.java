package com.laughing.es.tool.controller;

import com.laughing.es.tool.annotation.OperationLog;
import com.laughing.es.tool.domain.dto.EsDataTaskDTO;
import com.laughing.es.tool.domain.dto.Result;
import com.laughing.es.tool.service.DataImportService;
import com.laughing.es.tool.service.EsDataTaskService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * 数据导入接口
 */
@RestController
@RequestMapping("/estool/data/import")
@RequiredArgsConstructor
public class DataImportController {

    private final DataImportService dataImportService;
    private final EsDataTaskService dataTaskService;

    /**
     * 解析导入数据（预览）
     */
    @PostMapping("/parse")
    @OperationLog(module = "数据管理", type = "QUERY", description = "解析导入数据预览")
    public Result<Map<String, Object>> parse(
            @RequestBody Map<String, String> request) {
        try {
            String content = request.get("content");
            String format = request.getOrDefault("format", "json");
            return Result.success(dataImportService.parseImportData(content, format));
        } catch (Exception e) {
            return Result.error(e.getMessage());
        }
    }

    /**
     * 执行数据导入
     */
    @PostMapping("/execute")
    @OperationLog(module = "数据管理", type = "CREATE", description = "'导入数据到索引: ' + #indexName")
    public Result<EsDataTaskDTO> execute(
            @RequestParam Long serverId,
            @RequestParam String indexName,
            @RequestBody Map<String, Object> request) {
        try {
            return Result.success(dataTaskService.submitImport(serverId, indexName, request));
        } catch (Exception e) {
            return Result.error(e.getMessage());
        }
    }
}
