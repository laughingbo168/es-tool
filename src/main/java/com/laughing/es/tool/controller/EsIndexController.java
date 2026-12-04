package com.laughing.es.tool.controller;

import com.laughing.es.tool.annotation.OperationLog;
import com.laughing.es.tool.domain.dto.Result;
import com.laughing.es.tool.domain.entity.EsIndex;
import com.laughing.es.tool.service.EsIndexService;
import com.laughing.es.tool.service.EsQueryService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * ES索引控制器
 */
@RestController
@RequestMapping("/estool/indices")
@RequiredArgsConstructor
public class EsIndexController {

    private final EsIndexService esIndexService;
    private final EsQueryService esQueryService;

    /**
     * 获取索引列表（优先从本地表查询）
     */
    @GetMapping
    @OperationLog(module = "索引管理", type = "QUERY", description = "'查询索引列表: serverId=' + #serverId")
    public Result<List<EsIndex>> list(
            @RequestParam Long serverId,
            @RequestParam(required = false) String name) {
        List<EsIndex> indices = esIndexService.searchByName(serverId, name);
        if (indices.isEmpty()) {
            // 本地没有数据，尝试从ES获取
            return Result.success(indices);
        }
        return Result.success(indices);
    }

    /**
     * 刷新索引信息（从ES获取并更新本地表）
     */
    @PostMapping("/refresh")
    @OperationLog(module = "索引管理", type = "QUERY", description = "'刷新索引信息: serverId=' + #serverId")
    public Result<List<EsIndex>> refresh(@RequestParam Long serverId) {
        List<Map<String, Object>> esIndices = esQueryService.getIndices(serverId);
        List<EsIndex> indices = esIndexService.refreshIndices(serverId, esIndices);
        return Result.success(indices);
    }

    /**
     * 加载索引（从ES获取并保存到本地表）
     */
    @PostMapping("/load")
    @OperationLog(module = "索引管理", type = "QUERY", description = "'加载索引: serverId=' + #serverId")
    public Result<List<EsIndex>> load(@RequestParam Long serverId) {
        List<Map<String, Object>> esIndices = esQueryService.getIndices(serverId);
        List<EsIndex> indices = esIndexService.refreshIndices(serverId, esIndices);
        return Result.success(indices);
    }
}