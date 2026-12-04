package com.laughing.es.tool.adapter;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.laughing.es.tool.domain.dto.ConnectionTestResultDTO;
import com.laughing.es.tool.domain.entity.EsServer;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.*;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.HttpStatusCodeException;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.*;

/**
 * 统一搜索引擎适配器
 * 通过HTTP REST API适配ES 7.x、ES 8.x、OpenSearch 2.x
 * 无需区分具体版本，使用统一的REST API接口
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class UnifiedSearchAdapter implements SearchAdapter {

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    /** 单次 ES 写操作的可审计结果，不包含认证信息。 */
    public record OperationResult(boolean success, String endpoint, Integer httpStatus, String errorMessage) {}

    @Override
    public EngineType getType() {
        return EngineType.UNKNOWN; // 统一适配器支持所有类型
    }

    @Override
    public boolean testConnection(EsServer server) {
        return testConnections(server).isSuccess();
    }

    /** 对配置的每个节点进行真实健康探测。 */
    public ConnectionTestResultDTO testConnections(EsServer server) {
        ConnectionTestResultDTO result = new ConnectionTestResultDTO();
        String firstError = null;
        for (String endpoint : parseEndpoints(server)) {
            long startedAt = System.currentTimeMillis();
            try {
                HttpEntity<String> entity = new HttpEntity<>(createHeaders(server));
                var response = restTemplate.exchange(URI.create(buildUrl(endpoint, "/_cluster/health")), HttpMethod.GET, entity, String.class);
                JsonNode body = objectMapper.readTree(response.getBody());
                String clusterName = getTextValue(body, "cluster_name");
                String version = getTextValue(body.path("version"), "number");
                result.getNodes().add(new ConnectionTestResultDTO.NodeResult(endpoint, true,
                        System.currentTimeMillis() - startedAt, clusterName, version, null));
                result.setSuccess(true);
                if (result.getClusterName() == null || result.getClusterName().isBlank()) result.setClusterName(clusterName);
                if (result.getVersion() == null || result.getVersion().isBlank()) result.setVersion(version);
            } catch (Exception e) {
                String error = e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage();
                result.getNodes().add(new ConnectionTestResultDTO.NodeResult(endpoint, false,
                        System.currentTimeMillis() - startedAt, null, null, error));
                if (firstError == null) firstError = error;
            }
        }
        result.setMessage(result.isSuccess() ? "连接成功" : (firstError == null ? "连接失败" : firstError));
        return result;
    }

    @Override
    public Map<String, Object> search(EsServer server, String index, String dsl) {
        try {
            String url = buildUrl(server, "/" + index + "/_search");
            HttpEntity<String> entity = new HttpEntity<>(dsl, createHeaders(server));
            var response = exchange(server, "/" + index + "/_search", HttpMethod.POST, entity, String.class);
            return objectMapper.readValue(response.getBody(), Map.class);
        } catch (Exception e) {
            log.error("查询失败: {}", e.getMessage(), e);
            throw new RuntimeException("查询执行失败: " + e.getMessage());
        }
    }

    @Override
    public List<Map<String, Object>> getIndices(EsServer server) {
        try {
            // 统一使用 _cat/indices API，所有版本兼容
            String url = buildUrl(server, "/_cat/indices?format=json&h=index,health,status,docs.count,store.size,pri,rep,aliases,creation.date.string");
            HttpEntity<String> entity = new HttpEntity<>(createHeaders(server));
            var response = exchange(server, "/_cat/indices?format=json&h=index,health,status,docs.count,store.size,pri,rep,aliases,creation.date.string", HttpMethod.GET, entity, String.class);
            JsonNode nodes = objectMapper.readTree(response.getBody());
            List<Map<String, Object>> indices = new ArrayList<>();

            for (JsonNode node : nodes) {
                Map<String, Object> index = new LinkedHashMap<>();
                index.put("name", getTextValue(node, "index"));
                index.put("status", getTextValue(node, "health"));
                index.put("docCount", getLongValue(node, "docs.count"));
                index.put("size", getTextValue(node, "store.size"));
                index.put("shards", getIntValue(node, "pri"));
                index.put("replicas", getIntValue(node, "rep"));
                index.put("alias", getTextValue(node, "aliases"));
                index.put("createTime", getTextValue(node, "creation.date.string"));
                index.put("indexStatus", getTextValue(node, "status"));
                indices.add(index);
            }
            return indices;
        } catch (Exception e) {
            log.error("获取索引列表失败: {}", e.getMessage());
            return Collections.emptyList();
        }
    }

    @Override
    public Map<String, Object> getIndexDetail(EsServer server, String indexName) {
        try {
            String url = buildUrl(server, "/" + indexName);
            log.info("请求ES索引详情: {}", url);
            HttpEntity<String> entity = new HttpEntity<>(createHeaders(server));
            var response = exchange(server, "/" + indexName, HttpMethod.GET, entity, String.class);
            JsonNode rootNode = objectMapper.readTree(response.getBody());
            log.info("ES响应内容: {}", response.getBody());

            // ES返回结构可能是 {indexName: {mappings: {...}}} 或直接 {mappings: {...}}
            JsonNode indexNode = rootNode.has(indexName) ? rootNode.get(indexName) : rootNode;

            Map<String, Object> detail = new LinkedHashMap<>();
            detail.put("name", indexName);
            detail.put("status", indexNode.path("status").asText("open"));
            detail.put("shards", indexNode.path("settings").path("index").path("number_of_shards").asText("1"));
            detail.put("replicas", indexNode.path("settings").path("index").path("number_of_replicas").asText("0"));

            // 获取文档数
            try {
                String countUrl = buildUrl(server, "/" + indexName + "/_count");
                var countResponse = exchange(server, "/" + indexName + "/_count", HttpMethod.GET, entity, String.class);
                JsonNode countNode = objectMapper.readTree(countResponse.getBody());
                detail.put("docCount", countNode.path("count").asLong(0));
            } catch (Exception ex) {
                detail.put("docCount", 0L);
            }

            // 获取Mappings - 从索引节点获取
            detail.put("mappings", indexNode.path("mappings"));

            return detail;
        } catch (Exception e) {
            log.error("获取索引详情失败: {}", e.getMessage());
            Map<String, Object> mockDetail = new LinkedHashMap<>();
            mockDetail.put("name", indexName);
            mockDetail.put("status", "unknown");
            return mockDetail;
        }
    }

    @Override
    public List<String> getIndexAliases(EsServer server, String indexName) {
        try {
            String url = buildUrl(server, "/" + indexName);
            HttpEntity<String> entity = new HttpEntity<>(createHeaders(server));
            var response = exchange(server, "/" + indexName, HttpMethod.GET, entity, String.class);
            JsonNode rootNode = objectMapper.readTree(response.getBody());

            // 获取索引节点（可能是 {indexName: {...}} 或直接 {...}）
            JsonNode indexNode = rootNode.has(indexName) ? rootNode.get(indexName) : rootNode;
            JsonNode aliasesNode = indexNode.path("aliases");

            List<String> aliases = new ArrayList<>();
            aliasesNode.fieldNames().forEachRemaining(aliases::add);
            return aliases;
        } catch (Exception e) {
            log.error("获取索引别名失败: index={}, error={}", indexName, e.getMessage());
            return Collections.emptyList();
        }
    }

    @Override
    public Map<String, Object> getClusterHealth(EsServer server) {
        try {
            String url = buildUrl(server, "/_cluster/health");
            HttpEntity<String> entity = new HttpEntity<>(createHeaders(server));
            var response = exchange(server, "/_cluster/health", HttpMethod.GET, entity, String.class);
            JsonNode node = objectMapper.readTree(response.getBody());

            Map<String, Object> health = new LinkedHashMap<>();
            health.put("status", node.path("status").asText("green"));
            health.put("numberOfNodes", node.path("number_of_nodes").asInt(1));
            health.put("activePrimaryShards", node.path("active_primary_shards").asInt(0));
            health.put("activeShards", node.path("active_shards").asInt(0));
            health.put("relocatingShards", node.path("relocating_shards").asInt(0));
            health.put("initializingShards", node.path("initializing_shards").asInt(0));
            health.put("unassignedShards", node.path("unassigned_shards").asInt(0));
            health.put("delayedUnassignedShards", node.path("delayed_unassigned_shards").asInt(0));
            health.put("taskMaxWaiting", node.path("tasks_max_waiting_in_queue_millis").asLong(0));

            // 尝试获取集群名称和版本
            health.put("clusterName", node.path("cluster_name").asText("unknown"));
            health.put("numberOfDataNodes", node.path("number_of_data_nodes").asInt(1));

            return health;
        } catch (Exception e) {
            log.error("获取集群健康状态失败: {}", e.getMessage());
            Map<String, Object> failedHealth = new LinkedHashMap<>();
            failedHealth.put("status", "red");
            failedHealth.put("numberOfNodes", 0);
            failedHealth.put("error", e.getMessage());
            return failedHealth;
        }
    }

    @Override
    public List<Map<String, Object>> getNodes(EsServer server) {
        try {
            // 使用 _cat/nodes API，统一兼容
            String url = buildUrl(server, "/_cat/nodes?format=json&h=node.role,name,ip,heap.percent,ram.percent,disk.avail,load,segments.memory,fielddata.memory");
            HttpEntity<String> entity = new HttpEntity<>(createHeaders(server));
            var response = exchange(server, "/_cat/nodes?format=json&h=node.role,name,ip,heap.percent,ram.percent,disk.avail,load,segments.memory,fielddata.memory", HttpMethod.GET, entity, String.class);
            JsonNode nodes = objectMapper.readTree(response.getBody());
            List<Map<String, Object>> result = new ArrayList<>();

            for (JsonNode node : nodes) {
                Map<String, Object> nodeInfo = new LinkedHashMap<>();
                nodeInfo.put("name", getTextValue(node, "name"));
                nodeInfo.put("ip", getTextValue(node, "ip"));
                nodeInfo.put("role", getTextValue(node, "node.role"));
                nodeInfo.put("heapPercent", getTextValue(node, "heap.percent"));
                nodeInfo.put("ramPercent", getTextValue(node, "ram.percent"));
                nodeInfo.put("diskAvail", getTextValue(node, "disk.avail"));
                nodeInfo.put("load", getTextValue(node, "load"));
                nodeInfo.put("segmentsMemory", getTextValue(node, "segments.memory"));
                nodeInfo.put("fielddataMemory", getTextValue(node, "fielddata.memory"));
                result.add(nodeInfo);
            }
            return result;
        } catch (Exception e) {
            log.error("获取节点列表失败: {}", e.getMessage());
            return Collections.emptyList();
        }
    }

    @Override
    public Map<String, Object> getClusterStats(EsServer server) {
        try {
            String url = buildUrl(server, "/_cluster/stats");
            HttpEntity<String> entity = new HttpEntity<>(createHeaders(server));
            var response = exchange(server, "/_cluster/stats", HttpMethod.GET, entity, String.class);
            return objectMapper.readValue(response.getBody(), Map.class);
        } catch (Exception e) {
            log.error("获取集群统计失败: {}", e.getMessage());
            return Collections.emptyMap();
        }
    }

    @Override
    public boolean indexExists(EsServer server, String indexName) {
        try {
            String url = buildUrl(server, "/" + indexName);
            HttpEntity<String> entity = new HttpEntity<>(createHeaders(server));
            var response = exchange(server, "/" + indexName, HttpMethod.HEAD, entity, String.class);
            return response.getStatusCode().is2xxSuccessful();
        } catch (Exception e) {
            return false;
        }
    }

    @Override
    public boolean createIndex(EsServer server, String indexName, String mappings) {
        return createIndexDetailed(server, indexName, mappings).success();
    }

    public OperationResult createIndexDetailed(EsServer server, String indexName, String mappings) {
        return executeDetailed(server, "/" + indexName, HttpMethod.PUT, mappings);
    }

    @Override
    public boolean deleteIndex(EsServer server, String indexName) {
        return deleteIndexDetailed(server, indexName).success();
    }

    public OperationResult deleteIndexDetailed(EsServer server, String indexName) {
        return executeDetailed(server, "/" + indexName, HttpMethod.DELETE, null);
    }

    @Override
    public boolean createAlias(EsServer server, String indexName, String alias) {
        return createAliasDetailed(server, indexName, alias).success();
    }

    public OperationResult createAliasDetailed(EsServer server, String indexName, String alias) {
        return executeDetailed(server, "/_aliases", HttpMethod.POST, aliasBody("add", indexName, alias));
    }

    @Override
    public boolean deleteAlias(EsServer server, String indexName, String alias) {
        return deleteAliasDetailed(server, indexName, alias).success();
    }

    public OperationResult deleteAliasDetailed(EsServer server, String indexName, String alias) {
        return executeDetailed(server, "/_aliases", HttpMethod.POST, aliasBody("remove", indexName, alias));
    }

    private String aliasBody(String action, String indexName, String alias) {
        return String.format("{\"actions\":[{\"%s\":{\"index\":\"%s\",\"alias\":\"%s\"}}]}", action, indexName, alias);
    }

    private OperationResult executeDetailed(EsServer server, String path, HttpMethod method, String body) {
        String lastError = null;
        String lastEndpoint = null;
        for (String endpoint : parseEndpoints(server)) {
            lastEndpoint = endpoint;
            try {
                HttpEntity<String> entity = body == null
                        ? new HttpEntity<>(createHeaders(server)) : new HttpEntity<>(body, createHeaders(server));
                ResponseEntity<String> response = restTemplate.exchange(URI.create(buildUrl(endpoint, path)), method, entity, String.class);
                return new OperationResult(response.getStatusCode().is2xxSuccessful(), endpoint, response.getStatusCode().value(), null);
            } catch (HttpStatusCodeException e) {
                return new OperationResult(false, endpoint, e.getStatusCode().value(), sanitizeError(e.getResponseBodyAsString()));
            } catch (ResourceAccessException e) {
                lastError = sanitizeError(e.getMessage());
            } catch (Exception e) {
                return new OperationResult(false, endpoint, null, sanitizeError(e.getMessage()));
            }
        }
        return new OperationResult(false, lastEndpoint, null, lastError == null ? "没有可用的 ES 节点" : lastError);
    }

    private String sanitizeError(String error) {
        if (error == null || error.isBlank()) return "未返回具体错误信息";
        String sanitized = error.replaceAll("(?i)(password|authorization)\\s*[:=]\\s*[^,\\s]+", "$1=***")
                .replaceAll("[\\r\\n]+", " ");
        return sanitized.substring(0, Math.min(sanitized.length(), 2000));
    }

    public boolean openIndex(EsServer server, String indexName) {
        return executeIndexOperation(server, indexName, "/_open", null);
    }

    public boolean closeIndex(EsServer server, String indexName) {
        return executeIndexOperation(server, indexName, "/_close", null);
    }

    public boolean updateIndexSettings(EsServer server, String indexName, Map<String, Object> settings) {
        try {
            String body = objectMapper.writeValueAsString(Map.of("index", settings));
            HttpEntity<String> entity = new HttpEntity<>(body, createHeaders(server));
            var response = exchange(server, "/" + indexName + "/_settings", HttpMethod.PUT, entity, String.class);
            return response.getStatusCode().is2xxSuccessful();
        } catch (Exception e) {
            log.error("更新索引设置失败: index={}, error={}", indexName, e.getMessage());
            return false;
        }
    }

    private boolean executeIndexOperation(EsServer server, String indexName, String operation, String body) {
        try {
            HttpEntity<String> entity = body == null
                    ? new HttpEntity<>(createHeaders(server))
                    : new HttpEntity<>(body, createHeaders(server));
            var response = exchange(server, "/" + indexName + operation, HttpMethod.POST, entity, String.class);
            return response.getStatusCode().is2xxSuccessful();
        } catch (Exception e) {
            log.error("执行索引操作失败: index={}, operation={}, error={}", indexName, operation, e.getMessage());
            return false;
        }
    }

    @Override
    public Map<String, Object> bulkIndex(EsServer server, String index, String bulkBody) {
        try {
            String url = buildUrl(server, "/_bulk");
            HttpEntity<String> entity = new HttpEntity<>(bulkBody, createHeaders(server));
            var response = exchange(server, "/_bulk", HttpMethod.POST, entity, String.class);
            return objectMapper.readValue(response.getBody(), Map.class);
        } catch (Exception e) {
            log.error("批量写入失败: {}", e.getMessage());
            throw new RuntimeException("批量写入失败: " + e.getMessage());
        }
    }

    /**
     * 滚动查询获取大量数据（用于导出）
     */
    public List<Map<String, Object>> scrollSearch(EsServer server, String index, String dsl, int maxCount) {
        List<Map<String, Object>> allData = new ArrayList<>();
        try {
            // 先执行搜索获取 scroll_id
            String searchUrl = buildUrl(server, "/" + index + "/_search?scroll=1m");
            HttpEntity<String> entity = new HttpEntity<>(dsl, createHeaders(server));
            var response = restTemplate.exchange(URI.create(searchUrl), HttpMethod.POST, entity, String.class);
            JsonNode result = objectMapper.readTree(response.getBody());

            String scrollId = result.path("_scroll_id").asText();
            JsonNode hits = result.path("hits").path("hits");

            for (JsonNode hit : hits) {
                if (allData.size() >= maxCount) break;
                Map<String, Object> doc = new LinkedHashMap<>();
                doc.put("_id", hit.path("_id").asText());
                doc.putAll(objectMapper.convertValue(hit.path("_source"), Map.class));
                allData.add(doc);
            }

            // 滚动获取更多数据
            while (hits.size() > 0 && allData.size() < maxCount) {
                String scrollUrl = buildUrl(server, "/_search/scroll");
                String scrollBody = "{\"scroll\":\"1m\",\"scroll_id\":\"" + scrollId + "\"}";
                entity = new HttpEntity<>(scrollBody, createHeaders(server));
                response = restTemplate.exchange(URI.create(scrollUrl), HttpMethod.POST, entity, String.class);
                result = objectMapper.readTree(response.getBody());
                scrollId = result.path("_scroll_id").asText();
                hits = result.path("hits").path("hits");

                for (JsonNode hit : hits) {
                    if (allData.size() >= maxCount) break;
                    Map<String, Object> doc = new LinkedHashMap<>();
                    doc.put("_id", hit.path("_id").asText());
                    doc.putAll(objectMapper.convertValue(hit.path("_source"), Map.class));
                    allData.add(doc);
                }
            }

            // 清理 scroll context
            try {
                String clearUrl = buildUrl(server, "/_search/scroll/" + scrollId);
                restTemplate.delete(clearUrl);
            } catch (Exception e) {
                // 忽略清理错误
            }

        } catch (Exception e) {
            log.error("滚动查询失败: {}", e.getMessage());
        }
        return allData;
    }

    /**
     * 构建URL
     */
    private String buildUrl(EsServer server, String path) {
        return buildUrl(parseEndpoints(server).get(0), path);
    }

    private <T> ResponseEntity<T> exchange(EsServer server, String path, HttpMethod method,
                                           HttpEntity<?> entity, Class<T> responseType) {
        ResourceAccessException lastTransportError = null;
        for (String endpoint : parseEndpoints(server)) {
            try {
                return restTemplate.exchange(URI.create(buildUrl(endpoint, path)), method, entity, responseType);
            } catch (ResourceAccessException e) {
                lastTransportError = e;
                log.warn("ES节点不可达，尝试下一个节点: endpoint={}, error={}", endpoint, e.getMessage());
            }
        }
        throw lastTransportError == null
                ? new ResourceAccessException("没有可用的ES节点")
                : lastTransportError;
    }

    private List<String> parseEndpoints(EsServer server) {
        if (server.getHostList() == null || server.getHostList().isBlank()) {
            throw new IllegalArgumentException("ES服务器地址不能为空");
        }
        String defaultScheme = server.getScheme() == null || server.getScheme().isBlank() ? "http" : server.getScheme();
        return Arrays.stream(server.getHostList().split(","))
                .map(String::trim)
                .filter(endpoint -> !endpoint.isEmpty())
                .map(endpoint -> endpoint.contains("://") ? endpoint : defaultScheme + "://" + endpoint)
                .toList();
    }

    private String buildUrl(String endpoint, String path) {
        if (!endpoint.contains("://")) {
            throw new IllegalArgumentException("ES服务器地址缺少协议: " + endpoint);
        }

        URI endpointUri = URI.create(endpoint);
        if (endpointUri.getScheme() == null || endpointUri.getRawAuthority() == null) {
            throw new IllegalArgumentException("ES服务器地址无效: " + endpoint);
        }

        String basePath = endpointUri.getRawPath();
        if (basePath == null || "/".equals(basePath)) {
            basePath = "";
        } else {
            basePath = basePath.replaceFirst("/+$", "");
        }
        String normalizedPath = path.startsWith("/") ? path : "/" + path;
        return endpointUri.getScheme() + "://" + endpointUri.getRawAuthority() + basePath + normalizedPath;
    }

    /**
     * 创建HTTP Headers
     */
    private HttpHeaders createHeaders(EsServer server) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("Accept", "application/json");

        // ES 8.x 需要额外配置
        if (server.getVersion() != null && server.getVersion().startsWith("8.")) {
            headers.set("Content-Type", "application/vnd.elasticsearch+json");
        }

        // OpenSearch 兼容
        if (server.getVersion() != null && server.getVersion().toLowerCase().contains("opensearch")) {
            headers.set("Content-Type", "application/json");
            headers.set("Accept", "application/json");
        }

        if (server.getUsername() != null && server.getPassword() != null) {
            String auth = Base64.getEncoder().encodeToString(
                (server.getUsername() + ":" + server.getPassword()).getBytes(StandardCharsets.UTF_8));
            headers.set("Authorization", "Basic " + auth);
        }
        return headers;
    }

    /**
     * 安全获取文本值
     */
    private String getTextValue(JsonNode node, String field) {
        return node.has(field) && !node.get(field).isNull() ? node.get(field).asText() : "";
    }

    /**
     * 安全获取整数值
     */
    private int getIntValue(JsonNode node, String field) {
        if (!node.has(field) || node.get(field).isNull()) return 0;
        try {
            return node.get(field).asInt();
        } catch (Exception e) {
            return 0;
        }
    }

    /**
     * 安全获取长整型值
     */
    private long getLongValue(JsonNode node, String field) {
        if (!node.has(field) || node.get(field).isNull()) return 0L;
        try {
            return node.get(field).asLong();
        } catch (Exception e) {
            return 0L;
        }
    }
}
