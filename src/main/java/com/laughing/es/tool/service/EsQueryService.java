package com.laughing.es.tool.service;

import com.laughing.es.tool.adapter.SearchAdapter;
import com.laughing.es.tool.adapter.UnifiedSearchAdapter;
import com.laughing.es.tool.domain.entity.EsServer;
import com.laughing.es.tool.repository.EsIndexRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * ES查询服务 - 使用统一适配器支持多版本
 * 通过HTTP REST API适配ES 7.x、ES 8.x、OpenSearch 2.x
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class EsQueryService {

    private final EsServerService esServerService;
    private final EsIndexRepository esIndexRepository;
    private final UnifiedSearchAdapter searchAdapter;

    /**
     * 测试连接
     */
    public boolean testConnection(Long serverId) {
        EsServer server = esServerService.findById(serverId).orElse(null);
        if (server == null) return false;
        return searchAdapter.testConnection(server);
    }

    /**
     * 执行DSL查询
     */
    public Map<String, Object> executeQuery(Long serverId, String index, String dsl) {
        EsServer server = esServerService.findById(serverId)
                .orElseThrow(() -> new RuntimeException("服务器不存在: " + serverId));
        return searchAdapter.search(server, index, dsl);
    }

    /**
     * 获取索引列表
     */
    public List<Map<String, Object>> getIndices(Long serverId) {
        EsServer server = esServerService.findById(serverId)
                .orElseThrow(() -> new RuntimeException("服务器不存在: " + serverId));
        return searchAdapter.getIndices(server);
    }

    /**
     * 获取索引详情
     */
    public Map<String, Object> getIndexDetail(Long serverId, String indexName) {
        EsServer server = esServerService.findById(serverId)
                .orElseThrow(() -> new RuntimeException("服务器不存在: " + serverId));
        return searchAdapter.getIndexDetail(server, indexName);
    }

    /**
     * 获取索引的别名列表
     */
    public List<String> getIndexAliases(Long serverId, String indexName) {
        EsServer server = esServerService.findById(serverId)
                .orElseThrow(() -> new RuntimeException("服务器不存在: " + serverId));
        return searchAdapter.getIndexAliases(server, indexName);
    }

    public boolean operateIndex(Long serverId, String indexName, String operation, Integer replicas, Boolean readOnly) {
        EsServer server = esServerService.findById(serverId)
                .orElseThrow(() -> new RuntimeException("服务器不存在: " + serverId));
        return switch (operation) {
            case "open" -> searchAdapter.openIndex(server, indexName);
            case "close" -> searchAdapter.closeIndex(server, indexName);
            case "settings" -> {
                Map<String, Object> settings = new HashMap<>();
                if (replicas != null) settings.put("number_of_replicas", replicas);
                if (readOnly != null) settings.put("blocks.read_only_allow_delete", readOnly);
                if (settings.isEmpty()) throw new IllegalArgumentException("至少指定一个索引设置");
                yield searchAdapter.updateIndexSettings(server, indexName, settings);
            }
            default -> throw new IllegalArgumentException("不支持的索引操作: " + operation);
        };
    }

    public boolean addAlias(Long serverId, String indexName, String alias) {
        EsServer server = esServerService.findById(serverId)
                .orElseThrow(() -> new RuntimeException("服务器不存在: " + serverId));
        return searchAdapter.createAlias(server, indexName, alias);
    }

    public boolean removeAlias(Long serverId, String indexName, String alias) {
        EsServer server = esServerService.findById(serverId)
                .orElseThrow(() -> new RuntimeException("服务器不存在: " + serverId));
        return searchAdapter.deleteAlias(server, indexName, alias);
    }

    /**
     * 获取集群健康状态
     */
    public Map<String, Object> getClusterHealth(Long serverId) {
        EsServer server = esServerService.findById(serverId)
                .orElseThrow(() -> new RuntimeException("服务器不存在: " + serverId));
        return searchAdapter.getClusterHealth(server);
    }

    /**
     * 获取节点列表
     */
    public List<Map<String, Object>> getNodes(Long serverId) {
        EsServer server = esServerService.findById(serverId)
                .orElseThrow(() -> new RuntimeException("服务器不存在: " + serverId));
        return searchAdapter.getNodes(server);
    }

    /**
     * 获取集群统计
     */
    public Map<String, Object> getClusterStats(Long serverId) {
        EsServer server = esServerService.findById(serverId)
                .orElseThrow(() -> new RuntimeException("服务器不存在: " + serverId));
        return searchAdapter.getClusterStats(server);
    }

    /**
     * 索引是否存在
     */
    public boolean indexExists(Long serverId, String indexName) {
        EsServer server = esServerService.findById(serverId)
                .orElseThrow(() -> new RuntimeException("服务器不存在: " + serverId));
        return searchAdapter.indexExists(server, indexName);
    }

    /**
     * 创建索引
     */
    public boolean createIndex(Long serverId, String indexName, String mappings) {
        EsServer server = esServerService.findById(serverId)
                .orElseThrow(() -> new RuntimeException("服务器不存在: " + serverId));
        return searchAdapter.createIndex(server, indexName, mappings);
    }

    /**
     * 删除索引
     */
    public boolean deleteIndex(Long serverId, String indexName) {
        EsServer server = esServerService.findById(serverId)
                .orElseThrow(() -> new RuntimeException("服务器不存在: " + serverId));
        return searchAdapter.deleteIndex(server, indexName);
    }

    /**
     * 删除索引（同时删除关联的别名和本地记录）
     */
    @Transactional
    public boolean deleteIndexWithAliases(Long serverId, String indexName) {
        EsServer server = esServerService.findById(serverId)
                .orElseThrow(() -> new RuntimeException("服务器不存在: " + serverId));

        // 先获取索引的别名
        List<String> aliases = searchAdapter.getIndexAliases(server, indexName);

        // 删除所有别名
        for (String alias : aliases) {
            try {
                searchAdapter.deleteAlias(server, indexName, alias);
            } catch (Exception e) {
                log.warn("删除别名失败: index={}, alias={}, error={}", indexName, alias, e.getMessage());
            }
        }

        // 删除ES索引
        boolean success = searchAdapter.deleteIndex(server, indexName);

        // 删除本地库记录
        if (success) {
            try {
                esIndexRepository.deleteByServerIdAndName(serverId, indexName);
            } catch (Exception e) {
                log.warn("删除本地索引记录失败: serverId={}, index={}, error={}", serverId, indexName, e.getMessage());
            }
        }

        return success;
    }

    /**
     * 批量删除索引（同时删除关联的别名和本地记录）
     */
    @Transactional
    public Map<String, Object> batchDeleteIndicesWithAliases(Long serverId, List<String> indexNames) {
        EsServer server = esServerService.findById(serverId)
                .orElseThrow(() -> new RuntimeException("服务器不存在: " + serverId));

        int successCount = 0;
        int failCount = 0;
        List<String> failedIndices = new ArrayList<>();

        for (String indexName : indexNames) {
            boolean success = deleteIndexWithAliases(serverId, indexName);
            if (success) {
                successCount++;
            } else {
                failCount++;
                failedIndices.add(indexName);
            }
        }

        Map<String, Object> result = new HashMap<>();
        result.put("successCount", successCount);
        result.put("failCount", failCount);
        result.put("failedIndices", failedIndices);
        return result;
    }

    /**
     * 批量写入文档
     */
    public Map<String, Object> bulkIndex(Long serverId, String index, String bulkBody) {
        EsServer server = esServerService.findById(serverId)
                .orElseThrow(() -> new RuntimeException("服务器不存在: " + serverId));
        return searchAdapter.bulkIndex(server, index, bulkBody);
    }

    /**
     * 根据服务器配置获取引擎类型描述
     */
    public String getEngineTypeDescription(Long serverId) {
        EsServer server = esServerService.findById(serverId).orElse(null);
        if (server == null || server.getVersion() == null) {
            return "未知引擎";
        }
        return SearchAdapter.detectEngineType(server.getVersion()).getDisplayName();
    }
}
