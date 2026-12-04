package com.laughing.es.tool.controller;

import com.laughing.es.tool.annotation.OperationLog;
import com.laughing.es.tool.domain.dto.IndexCreateDTO;
import com.laughing.es.tool.domain.dto.IndexCreateLogDTO;
import com.laughing.es.tool.domain.dto.IndexCreatePreviewDTO;
import com.laughing.es.tool.domain.dto.Result;
import com.laughing.es.tool.service.IndexCreateLogService;
import com.laughing.es.tool.service.IndexCreateService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * 索引创建控制器
 */
@RestController
@RequestMapping("/estool/indices/create")
@RequiredArgsConstructor
public class IndexCreateController {

    private final IndexCreateService indexCreateService;
    private final IndexCreateLogService indexCreateLogService;

    /**
     * 解析Mapping JSON
     */
    @PostMapping("/parse")
    @OperationLog(module = "索引管理", type = "QUERY", description = "解析Mapping JSON")
    public Result<ParseMappingResponse> parseMapping(@RequestBody Map<String, Object> mappingJson) {
        var fields = indexCreateService.parseFieldsFromMapping(mappingJson);
        var settings = indexCreateService.extractSettings(mappingJson);
        return Result.success(new ParseMappingResponse(fields, settings));
    }

    /**
     * 预览索引创建
     * 根据模板和日期范围生成将要创建的索引和别名列表
     */
    @PostMapping("/preview")
    @OperationLog(module = "索引管理", type = "QUERY", description = "预览索引创建")
    public Result<IndexCreatePreviewDTO> preview(@RequestBody IndexCreateDTO dto) {
        IndexCreatePreviewDTO preview = indexCreateService.generateIndexPreview(dto);
        return Result.success(preview);
    }

    /**
     * 执行索引创建
     */
    @PostMapping("/execute")
    @OperationLog(module = "索引管理", type = "CREATE", description = "执行索引创建")
    public Result<IndexCreateLogDTO> execute(@RequestBody IndexCreateDTO dto) {
        IndexCreateLogDTO result = indexCreateService.execute(dto, dto.getMappingJson(), dto.getTemplateName());
        return Result.success(result);
    }

    /**
     * 查询创建日志列表
     */
    @GetMapping("/logs")
//    @OperationLog(module = "索引管理", type = "QUERY", description = "查询索引创建日志")
    public Result<Page<IndexCreateLogDTO>> getLogs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) Long scenarioId,
            @RequestParam(required = false) String batchId) {
        Page<IndexCreateLogDTO> logs = indexCreateLogService.list(page, size, scenarioId, batchId);
        return Result.success(logs);
    }

    /** 获取单条创建日志及实时进度。 */
    @GetMapping("/logs/{id}")
    public Result<IndexCreateLogDTO> getLog(@PathVariable Long id) {
        return Result.success(indexCreateLogService.get(id));
    }

    @PostMapping("/logs/{id}/cancel")
    @OperationLog(module = "索引管理", type = "UPDATE", description = "终止索引创建任务")
    public Result<IndexCreateLogDTO> cancel(@PathVariable Long id) {
        return Result.success(indexCreateService.cancel(id));
    }

    @PostMapping("/logs/{id}/rollback")
    @OperationLog(module = "索引管理", type = "DELETE", description = "回滚索引创建任务")
    public Result<IndexCreateLogDTO> rollback(@PathVariable Long id) {
        return Result.success(indexCreateService.rollback(id));
    }

    /**
     * 查询最近创建日志
     */
    @GetMapping("/logs/recent")
    @OperationLog(module = "索引管理", type = "QUERY", description = "查询最近索引创建日志")
    public Result<List<IndexCreateLogDTO>> getRecentLogs(
            @RequestParam(defaultValue = "10") int limit) {
        List<IndexCreateLogDTO> logs = indexCreateLogService.listRecent(limit);
        return Result.success(logs);
    }

    /**
     * 解析响应
     */
    @lombok.Data
    public static class ParseMappingResponse {
        private List<IndexCreateService.FieldInfo> fields;
        private Map<String, Object> settings;

        public ParseMappingResponse(List<IndexCreateService.FieldInfo> fields) {
            this.fields = fields;
            this.settings = null;
        }

        public ParseMappingResponse(List<IndexCreateService.FieldInfo> fields, Map<String, Object> settings) {
            this.fields = fields;
            this.settings = settings;
        }
    }
}
