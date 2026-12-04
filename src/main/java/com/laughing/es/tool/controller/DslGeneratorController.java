package com.laughing.es.tool.controller;

import com.laughing.es.tool.annotation.OperationLog;
import com.laughing.es.tool.domain.dto.Result;
import com.laughing.es.tool.service.DslGeneratorService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * DSL 生成接口
 */
@RestController
@RequestMapping("/estool/dsl")
@RequiredArgsConstructor
public class DslGeneratorController {

    private final DslGeneratorService dslGeneratorService;

    /**
     * 获取索引的字段列表（从 Mapping 提取）
     */
    @GetMapping("/fields/{serverId}/{indexName}")
    @OperationLog(module = "DSL工具", type = "QUERY", description = "'获取索引字段: ' + #indexName")
    public Result<List<Map<String, Object>>> getIndexFields(
            @PathVariable Long serverId,
            @PathVariable String indexName) {
        try {
            return Result.success(dslGeneratorService.getIndexFields(serverId, indexName));
        } catch (Exception e) {
            return Result.error(e.getMessage());
        }
    }

    /**
     * 获取支持的操作类型
     */
    @GetMapping("/operators")
    @OperationLog(module = "DSL工具", type = "QUERY", description = "获取DSL操作类型")
    public Result<Map<String, Object>> getOperatorTypes() {
        return Result.success(dslGeneratorService.getOperatorTypes());
    }

    /**
     * 生成 DSL 语句
     */
    @PostMapping("/generate")
    @OperationLog(module = "DSL工具", type = "QUERY", description = "生成DSL语句")
    public Result<Map<String, Object>> generateDsl(@RequestBody Map<String, Object> request) {
        try {
            return Result.success(dslGeneratorService.generateDsl(request));
        } catch (Exception e) {
            return Result.error(e.getMessage());
        }
    }
}