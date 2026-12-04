package com.laughing.es.tool.controller;

import com.laughing.es.tool.annotation.OperationLog;
import com.laughing.es.tool.domain.dto.Result;
import com.laughing.es.tool.service.EsQueryService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * ES查询接口
 */
@RestController
@RequestMapping("/estool/es")
@RequiredArgsConstructor
public class EsQueryController {

    private final EsQueryService esQueryService;

    /**
     * 执行DSL查询
     */
    @PostMapping("/{serverId}/query")
    @OperationLog(module = "索引管理", type = "QUERY", description = "'执行DSL查询: serverId=' + #serverId")
    public Result<Map<String, Object>> query(
            @PathVariable Long serverId,
            @RequestBody Map<String, String> request) {
        String index = request.get("index");
        String dsl = request.get("dsl");
        return Result.success(esQueryService.executeQuery(serverId, index, dsl));
    }

    /**
     * 获取索引列表
     */
    @GetMapping("/{serverId}/indices")
    @OperationLog(module = "索引管理", type = "QUERY", description = "'获取索引列表: serverId=' + #serverId")
    public Result<List<Map<String, Object>>> indices(@PathVariable Long serverId) {
        return Result.success(esQueryService.getIndices(serverId));
    }

    /**
     * 获取索引详情
     */
    @GetMapping("/{serverId}/indices/{indexName}")
    @OperationLog(module = "索引管理", type = "QUERY", description = "'获取索引详情: ' + #indexName")
    public Result<Map<String, Object>> indexDetail(
            @PathVariable Long serverId,
            @PathVariable String indexName) {
        return Result.success(esQueryService.getIndexDetail(serverId, indexName));
    }

    /**
     * 获取索引的别名列表
     */
    @GetMapping("/{serverId}/indices/{indexName}/aliases")
    @OperationLog(module = "索引管理", type = "QUERY", description = "'获取索引别名: ' + #indexName")
    public Result<List<String>> indexAliases(
            @PathVariable Long serverId,
            @PathVariable String indexName) {
        return Result.success(esQueryService.getIndexAliases(serverId, indexName));
    }

    @PostMapping("/{serverId}/indices/{indexName}/operations")
    @OperationLog(module = "索引管理", type = "UPDATE", description = "'执行索引操作: ' + #indexName")
    public Result<Boolean> operateIndex(@PathVariable Long serverId, @PathVariable String indexName,
                                        @RequestBody Map<String, Object> request) {
        String operation = (String) request.get("operation");
        Integer replicas = request.get("replicas") instanceof Number number ? number.intValue() : null;
        Boolean readOnly = request.get("readOnly") instanceof Boolean value ? value : null;
        boolean success = esQueryService.operateIndex(serverId, indexName, operation, replicas, readOnly);
        return success ? Result.success(true) : Result.error("索引操作失败");
    }

    @PostMapping("/{serverId}/indices/{indexName}/aliases")
    @OperationLog(module = "索引管理", type = "UPDATE", description = "'新增索引别名: ' + #indexName")
    public Result<Boolean> addAlias(@PathVariable Long serverId, @PathVariable String indexName,
                                    @RequestBody Map<String, String> request) {
        boolean success = esQueryService.addAlias(serverId, indexName, request.get("alias"));
        return success ? Result.success(true) : Result.error("新增别名失败");
    }

    @DeleteMapping("/{serverId}/indices/{indexName}/aliases/{alias}")
    @OperationLog(module = "索引管理", type = "UPDATE", description = "'删除索引别名: ' + #alias")
    public Result<Boolean> removeAlias(@PathVariable Long serverId, @PathVariable String indexName,
                                       @PathVariable String alias) {
        boolean success = esQueryService.removeAlias(serverId, indexName, alias);
        return success ? Result.success(true) : Result.error("删除别名失败");
    }

    /**
     * 获取集群健康状态
     */
    @GetMapping("/{serverId}/cluster/health")
    @OperationLog(module = "集群管理", type = "QUERY", description = "'获取集群健康状态: serverId=' + #serverId")
    public Result<Map<String, Object>> clusterHealth(@PathVariable Long serverId) {
        return Result.success(esQueryService.getClusterHealth(serverId));
    }

    /** 获取目标集群的节点实时信息。 */
    @GetMapping("/{serverId}/cluster/nodes")
    @OperationLog(module = "集群管理", type = "QUERY", description = "'获取集群节点信息: serverId=' + #serverId")
    public Result<List<Map<String, Object>>> clusterNodes(@PathVariable Long serverId) {
        return Result.success(esQueryService.getNodes(serverId));
    }

    /** 获取目标集群的统计信息。 */
    @GetMapping("/{serverId}/cluster/stats")
    @OperationLog(module = "集群管理", type = "QUERY", description = "'获取集群统计信息: serverId=' + #serverId")
    public Result<Map<String, Object>> clusterStats(@PathVariable Long serverId) {
        return Result.success(esQueryService.getClusterStats(serverId));
    }

    /**
     * 删除单个索引（同时删除别名）
     */
    @DeleteMapping("/{serverId}/indices/{indexName}")
    @OperationLog(module = "索引管理", type = "DELETE", description = "'删除索引: ' + #indexName")
    public Result<Boolean> deleteIndex(
            @PathVariable Long serverId,
            @PathVariable String indexName) {
        boolean success = esQueryService.deleteIndexWithAliases(serverId, indexName);
        return Result.success(success);
    }

    /**
     * 批量删除索引（同时删除别名）
     */
    @DeleteMapping("/{serverId}/indices")
    @OperationLog(module = "索引管理", type = "DELETE", description = "'批量删除索引: serverId=' + #serverId")
    public Result<Map<String, Object>> batchDeleteIndices(
            @PathVariable Long serverId,
            @RequestBody Map<String, List<String>> request) {
        List<String> indexNames = request.get("indices");
        Map<String, Object> result = esQueryService.batchDeleteIndicesWithAliases(serverId, indexNames);
        return Result.success(result);
    }
}
