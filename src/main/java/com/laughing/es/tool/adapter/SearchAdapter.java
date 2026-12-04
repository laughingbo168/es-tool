package com.laughing.es.tool.adapter;

import com.laughing.es.tool.domain.entity.EsServer;

import java.util.List;
import java.util.Map;

/**
 * 搜索引擎适配器接口
 * 统一抽象ES 7.x、ES 8.x、OpenSearch 2.x的查询操作
 */
public interface SearchAdapter {

    /**
     * 获取搜索引擎类型
     */
    EngineType getType();

    /**
     * 测试连接
     */
    boolean testConnection(EsServer server);

    /**
     * 执行DSL查询
     */
    Map<String, Object> search(EsServer server, String index, String dsl);

    /**
     * 获取索引列表
     */
    List<Map<String, Object>> getIndices(EsServer server);

    /**
     * 获取索引详情
     */
    Map<String, Object> getIndexDetail(EsServer server, String indexName);

    /**
     * 获取索引的别名列表
     */
    List<String> getIndexAliases(EsServer server, String indexName);

    /**
     * 获取集群健康状态
     */
    Map<String, Object> getClusterHealth(EsServer server);

    /**
     * 获取节点列表
     */
    List<Map<String, Object>> getNodes(EsServer server);

    /**
     * 获取集群统计信息
     */
    Map<String, Object> getClusterStats(EsServer server);

    /**
     * 索引是否存在
     */
    boolean indexExists(EsServer server, String indexName);

    /**
     * 创建索引
     */
    boolean createIndex(EsServer server, String indexName, String mappings);

    /**
     * 删除索引
     */
    boolean deleteIndex(EsServer server, String indexName);

    /**
     * 创建别名
     */
    boolean createAlias(EsServer server, String indexName, String alias);

    /**
     * 删除别名
     */
    boolean deleteAlias(EsServer server, String indexName, String alias);

    /**
     * 批量写入文档
     */
    Map<String, Object> bulkIndex(EsServer server, String index, String bulkBody);

    /**
     * 检测服务器版本并返回对应适配器类型
     */
    static EngineType detectEngineType(String version) {
        if (version == null || version.isEmpty()) {
            return EngineType.UNKNOWN;
        }
        if (version.startsWith("1.") || version.startsWith("2.") ||
            version.startsWith("5.") || version.startsWith("6.")) {
            return EngineType.ES7; // 兼容旧版本
        }
        if (version.startsWith("7.")) {
            return EngineType.ES7;
        }
        if (version.startsWith("8.")) {
            return EngineType.ES8;
        }
        if (version.toLowerCase().contains("opensearch")) {
            return EngineType.OPENSEARCH;
        }
        // 默认为 ES7
        return EngineType.ES7;
    }

    enum EngineType {
        ES7("Elasticsearch 7.x"),
        ES8("Elasticsearch 8.x"),
        OPENSEARCH("OpenSearch 2.x"),
        UNKNOWN("未知引擎");

        private final String displayName;

        EngineType(String displayName) {
            this.displayName = displayName;
        }

        public String getDisplayName() {
            return displayName;
        }
    }
}