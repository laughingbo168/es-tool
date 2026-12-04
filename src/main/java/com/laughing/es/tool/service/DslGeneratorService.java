package com.laughing.es.tool.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.laughing.es.tool.domain.entity.EsServer;
import com.laughing.es.tool.adapter.UnifiedSearchAdapter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.*;

/**
 * DSL 生成服务
 * 支持从 Mapping 或数据记录生成查询/聚合 DSL 语句
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class DslGeneratorService {

    private final EsServerService esServerService;
    private final UnifiedSearchAdapter searchAdapter;
    private final ObjectMapper objectMapper = new ObjectMapper();

    // 字段类型到可用操作的映射
    private static final Map<String, List<String>> TYPE_OPERATORS = new HashMap<>();
    // 聚合操作列表
    private static final List<String> AGGREGATION_OPERATORS = Arrays.asList(
            "avg", "sum", "min", "max", "value_count", "cardinality",
            "stats", "extended_stats", "percentiles",
            "terms", "date_histogram", "range"
    );

    static {
        // text 类型
        TYPE_OPERATORS.put("text", Arrays.asList("match", "match_phrase", "multi_match", "exists"));
        // keyword 类型
        TYPE_OPERATORS.put("keyword", Arrays.asList("term", "terms", "wildcard", "regexp", "exists"));
        // 数值类型
        TYPE_OPERATORS.put("long", Arrays.asList("term", "terms", "range", "exists"));
        TYPE_OPERATORS.put("integer", Arrays.asList("term", "terms", "range", "exists"));
        TYPE_OPERATORS.put("short", Arrays.asList("term", "terms", "range", "exists"));
        TYPE_OPERATORS.put("byte", Arrays.asList("term", "terms", "range", "exists"));
        TYPE_OPERATORS.put("double", Arrays.asList("term", "terms", "range", "exists"));
        TYPE_OPERATORS.put("float", Arrays.asList("term", "terms", "range", "exists"));
        TYPE_OPERATORS.put("half_float", Arrays.asList("term", "terms", "range", "exists"));
        TYPE_OPERATORS.put("scaled_float", Arrays.asList("term", "terms", "range", "exists"));
        // 日期类型
        TYPE_OPERATORS.put("date", Arrays.asList("term", "range", "exists", "date_histogram"));
        TYPE_OPERATORS.put("date_nanos", Arrays.asList("term", "range", "exists", "date_histogram"));
        // 布尔类型
        TYPE_OPERATORS.put("boolean", Arrays.asList("term", "terms", "exists"));
        // IP类型
        TYPE_OPERATORS.put("ip", Arrays.asList("term", "terms", "range", "exists"));
        // geo_point 类型
        TYPE_OPERATORS.put("geo_point", Arrays.asList("exists", "geo_distance"));
        // nested/object 类型
        TYPE_OPERATORS.put("nested", Arrays.asList("nested", "exists"));
        TYPE_OPERATORS.put("object", Arrays.asList("exists"));
    }

    /**
     * 获取索引的字段列表（从 Mapping 提取）
     */
    public List<Map<String, Object>> getIndexFields(Long serverId, String indexName) {
        log.info("获取索引字段: serverId={}, indexName={}", serverId, indexName);
        EsServer server = esServerService.findById(serverId)
                .orElseThrow(() -> new RuntimeException("服务器不存在: " + serverId));

        try {
            Map<String, Object> indexDetail = searchAdapter.getIndexDetail(server, indexName);
            log.info("索引详情获取成功: {}", indexDetail.keySet());
            List<Map<String, Object>> fields = new ArrayList<>();
            Object mappingsObj = indexDetail.get("mappings");
            log.info("mappings 类型: {}, 内容: {}", mappingsObj.getClass().getName(), mappingsObj);

            JsonNode mappings = objectMapper.valueToTree(mappingsObj);
            log.info("mappings 转换为 JsonNode 成功, has properties: {}", mappings.has("properties"));

            if (mappings.has("properties")) {
                extractFields(mappings.get("properties"), "", fields);
            }

            log.info("提取到 {} 个字段", fields.size());
            return fields;
        } catch (Exception e) {
            log.error("获取索引字段失败: {}", e.getMessage(), e);
            throw new RuntimeException("获取索引字段失败: " + e.getMessage());
        }
    }

    /**
     * 递归提取字段
     */
    private void extractFields(JsonNode properties, String parentPath, List<Map<String, Object>> fields) {
        if (properties == null) return;

        Iterator<Map.Entry<String, JsonNode>> it = properties.fields();
        while (it.hasNext()) {
            Map.Entry<String, JsonNode> entry = it.next();
            String fieldName = entry.getKey();
            JsonNode fieldNode = entry.getValue();
            String fullPath = parentPath.isEmpty() ? fieldName : parentPath + "." + fieldName;

            if (fieldNode.has("type")) {
                String type = fieldNode.get("type").asText();
                Map<String, Object> fieldInfo = new LinkedHashMap<>();
                fieldInfo.put("name", fullPath);
                fieldInfo.put("path", fieldName);
                fieldInfo.put("type", type);
                fieldInfo.put("operators", getOperatorsForType(type));

                // 检查是否有 keyword 子字段（text 类型通常有）
                if (type.equals("text") && fieldNode.has("fields")) {
                    JsonNode fieldsNode = fieldNode.get("fields");
                    if (fieldsNode.has("keyword")) {
                        fieldInfo.put("hasKeyword", true);
                        // 添加 keyword 子字段
                        Map<String, Object> keywordField = new LinkedHashMap<>();
                        keywordField.put("name", fullPath + ".keyword");
                        keywordField.put("path", fieldName + ".keyword");
                        keywordField.put("type", "keyword");
                        keywordField.put("operators", getOperatorsForType("keyword"));
                        fields.add(keywordField);
                    }
                }

                fields.add(fieldInfo);

                // 递归处理嵌套类型
                if ((type.equals("nested") || type.equals("object")) && fieldNode.has("properties")) {
                    extractFields(fieldNode.get("properties"), fullPath, fields);
                }
            }
        }
    }

    /**
     * 获取字段类型的可用操作
     */
    public List<String> getOperatorsForType(String type) {
        List<String> operators = new ArrayList<>(TYPE_OPERATORS.getOrDefault(type.toLowerCase(), Arrays.asList("exists")));

        // 如果是数值或日期类型，添加聚合操作
        if (isNumericType(type) || type.equals("date")) {
            operators.addAll(Arrays.asList(
                    "avg", "sum", "min", "max", "value_count", "cardinality",
                    "stats", "terms", "date_histogram", "range"
            ));
        } else if (type.equals("keyword")) {
            // keyword 类型也支持聚合
            operators.addAll(Arrays.asList("terms", "cardinality", "value_count"));
        }

        return operators;
    }

    /**
     * 判断是否为数值类型
     */
    private boolean isNumericType(String type) {
        return Arrays.asList("long", "integer", "short", "byte", "double", "float", "half_float", "scaled_float")
                .contains(type.toLowerCase());
    }

    /**
     * 生成 DSL 语句
     */
    public Map<String, Object> generateDsl(Map<String, Object> request) {
        Map<String, Object> dsl = new LinkedHashMap<>();

        // 处理 size
        Integer size = (Integer) request.getOrDefault("size", 10);
        dsl.put("size", size);

        // 处理 query
        List<Map<String, Object>> queryClauses = (List<Map<String, Object>>) request.get("queries");
        if (queryClauses != null && !queryClauses.isEmpty()) {
            Map<String, Object> query = buildQuery(queryClauses);
            if (query != null && !query.isEmpty()) {
                dsl.put("query", query);
            }
        }

        // 处理 aggregations
        List<Map<String, Object>> aggregations = (List<Map<String, Object>>) request.get("aggregations");
        if (aggregations != null && !aggregations.isEmpty()) {
            // 如果有聚合，设置 size=0（不返回文档，只返回聚合结果）
            if (size > 0 && !aggregations.isEmpty()) {
                // 用户可能想同时看文档和聚合结果，保留 size 设置
            }
            Map<String, Object> aggs = buildAggregations(aggregations);
            if (aggs != null && !aggs.isEmpty()) {
                dsl.put("aggs", aggs);
            }
        }

        return dsl;
    }

    /**
     * 构建查询条件
     */
    private Map<String, Object> buildQuery(List<Map<String, Object>> queryClauses) {
        if (queryClauses == null || queryClauses.isEmpty()) {
            return null;
        }

        // 单个查询条件
        if (queryClauses.size() == 1) {
            return buildSingleQuery(queryClauses.get(0));
        }

        // 多个查询条件用 bool 包装
        ObjectNode boolQuery = objectMapper.createObjectNode();
        List<String> mustClauses = new ArrayList<>();
        List<String> shouldClauses = new ArrayList<>();
        List<String> mustNotClauses = new ArrayList<>();
        List<String> filterClauses = new ArrayList<>();

        for (Map<String, Object> clause : queryClauses) {
            String boolType = (String) clause.getOrDefault("boolType", "must");
            Map<String, Object> singleQuery = buildSingleQuery(clause);

            if (singleQuery == null) continue;

            try {
                String queryJson = objectMapper.writeValueAsString(singleQuery);
                switch (boolType) {
                    case "must": mustClauses.add(queryJson); break;
                    case "should": shouldClauses.add(queryJson); break;
                    case "must_not": mustNotClauses.add(queryJson); break;
                    case "filter": filterClauses.add(queryJson); break;
                    default: mustClauses.add(queryJson);
                }
            } catch (Exception e) {
                log.error("查询构建失败: {}", e.getMessage());
            }
        }

        // 只有在有实际条件时才添加到 bool
        if (!mustClauses.isEmpty() || !shouldClauses.isEmpty() ||
                !mustNotClauses.isEmpty() || !filterClauses.isEmpty()) {

            if (!mustClauses.isEmpty()) {
                try {
                    ArrayNode mustArray = objectMapper.readValue(
                            "[" + String.join(",", mustClauses) + "]",
                            ArrayNode.class);
                    boolQuery.set("must", mustArray);
                } catch (Exception e) { /* ignore */ }
            }
            if (!shouldClauses.isEmpty()) {
                try {
                    ArrayNode shouldArray = objectMapper.readValue(
                            "[" + String.join(",", shouldClauses) + "]",
                            ArrayNode.class);
                    boolQuery.set("should", shouldArray);
                } catch (Exception e) { /* ignore */ }
            }
            if (!mustNotClauses.isEmpty()) {
                try {
                    ArrayNode mustNotArray = objectMapper.readValue(
                            "[" + String.join(",", mustNotClauses) + "]",
                            ArrayNode.class);
                    boolQuery.set("must_not", mustNotArray);
                } catch (Exception e) { /* ignore */ }
            }
            if (!filterClauses.isEmpty()) {
                try {
                    ArrayNode filterArray = objectMapper.readValue(
                            "[" + String.join(",", filterClauses) + "]",
                            ArrayNode.class);
                    boolQuery.set("filter", filterArray);
                } catch (Exception e) { /* ignore */ }
            }

            return objectMapper.convertValue(boolQuery, Map.class);
        }

        return null;
    }

    /**
     * 构建单个查询条件
     */
    private Map<String, Object> buildSingleQuery(Map<String, Object> clause) {
        String operator = (String) clause.get("operator");
        String field = (String) clause.get("field");
        Map<String, Object> params = (Map<String, Object>) clause.get("params");

        if (field == null || operator == null) {
            return null;
        }

        switch (operator) {
            case "match":
                return buildMatchQuery(field, params);
            case "match_phrase":
                return buildMatchPhraseQuery(field, params);
            case "term":
                return buildTermQuery(field, params);
            case "terms":
                return buildTermsQuery(field, params);
            case "range":
                return buildRangeQuery(field, params);
            case "exists":
                return buildExistsQuery(field);
            case "wildcard":
                return buildWildcardQuery(field, params);
            case "regexp":
                return buildRegexpQuery(field, params);
            case "nested":
                return buildNestedQuery(field, params);
            default:
                return null;
        }
    }

    private Map<String, Object> buildMatchQuery(String field, Map<String, Object> params) {
        Map<String, Object> query = new LinkedHashMap<>();
        String value = params != null ? (String) params.getOrDefault("query", "") : "";
        query.put("match", Map.of(field, Map.of("query", value)));
        return query;
    }

    private Map<String, Object> buildMatchPhraseQuery(String field, Map<String, Object> params) {
        Map<String, Object> query = new LinkedHashMap<>();
        String value = params != null ? (String) params.getOrDefault("query", "") : "";
        query.put("match_phrase", Map.of(field, value));
        return query;
    }

    private Map<String, Object> buildTermQuery(String field, Map<String, Object> params) {
        Map<String, Object> query = new LinkedHashMap<>();
        Object value = params != null ? params.getOrDefault("value", "") : "";
        query.put("term", Map.of(field, value));
        return query;
    }

    private Map<String, Object> buildTermsQuery(String field, Map<String, Object> params) {
        Map<String, Object> query = new LinkedHashMap<>();
        Object value = params != null ? params.get("values") : null;
        if (value instanceof List) {
            query.put("terms", Map.of(field, value));
        } else {
            query.put("terms", Map.of(field, Arrays.asList(value)));
        }
        return query;
    }

    private Map<String, Object> buildRangeQuery(String field, Map<String, Object> params) {
        Map<String, Object> query = new LinkedHashMap<>();
        Map<String, Object> rangeParams = new LinkedHashMap<>();
        if (params != null) {
            if (params.containsKey("gte")) rangeParams.put("gte", params.get("gte"));
            if (params.containsKey("gt")) rangeParams.put("gt", params.get("gt"));
            if (params.containsKey("lte")) rangeParams.put("lte", params.get("lte"));
            if (params.containsKey("lt")) rangeParams.put("lt", params.get("lt"));
        }
        query.put("range", Map.of(field, rangeParams));
        return query;
    }

    private Map<String, Object> buildExistsQuery(String field) {
        Map<String, Object> query = new LinkedHashMap<>();
        query.put("exists", Map.of("field", field));
        return query;
    }

    private Map<String, Object> buildWildcardQuery(String field, Map<String, Object> params) {
        Map<String, Object> query = new LinkedHashMap<>();
        String value = params != null ? (String) params.getOrDefault("value", "*") : "*";
        query.put("wildcard", Map.of(field, value));
        return query;
    }

    private Map<String, Object> buildRegexpQuery(String field, Map<String, Object> params) {
        Map<String, Object> query = new LinkedHashMap<>();
        String value = params != null ? (String) params.getOrDefault("value", ".*") : ".*";
        query.put("regexp", Map.of(field, value));
        return query;
    }

    private Map<String, Object> buildNestedQuery(String field, Map<String, Object> params) {
        Map<String, Object> query = new LinkedHashMap<>();
        Map<String, Object> nestedParams = new LinkedHashMap<>();
        nestedParams.put("path", field);
        // 如果有内部查询，使用它
        if (params != null && params.containsKey("query")) {
            nestedParams.put("query", params.get("query"));
        }
        query.put("nested", nestedParams);
        return query;
    }

    /**
     * 构建聚合
     */
    private Map<String, Object> buildAggregations(List<Map<String, Object>> aggregations) {
        Map<String, Object> aggs = new LinkedHashMap<>();

        // 用于跟踪聚合名称，避免重复
        Map<String, Integer> nameCounters = new HashMap<>();

        for (Map<String, Object> agg : aggregations) {
            String name = generateAggName(agg, nameCounters);
            String type = (String) agg.get("type");
            String field = (String) agg.get("field");
            Map<String, Object> params = (Map<String, Object>) agg.get("params");

            Map<String, Object> aggDef = new LinkedHashMap<>();

            switch (type) {
                case "avg":
                case "sum":
                case "min":
                case "max":
                case "value_count":
                case "cardinality":
                    aggDef.put(type, Map.of("field", field));
                    break;

                case "stats":
                case "extended_stats":
                    aggDef.put(type, Map.of("field", field));
                    break;

                case "percentiles":
                    Map<String, Object> percParams = new LinkedHashMap<>();
                    percParams.put("field", field);
                    if (params != null && params.containsKey("percents")) {
                        percParams.put("percents", params.get("percents"));
                    } else {
                        percParams.put("percents", Arrays.asList(1, 5, 25, 50, 75, 95, 99));
                    }
                    aggDef.put(type, percParams);
                    break;

                case "terms":
                    Map<String, Object> termsParams = new LinkedHashMap<>();
                    termsParams.put("field", field);
                    if (params != null) {
                        if (params.containsKey("size")) {
                            termsParams.put("size", params.get("size"));
                        } else {
                            termsParams.put("size", 10);
                        }
                    } else {
                        termsParams.put("size", 10);
                    }
                    aggDef.put(type, termsParams);
                    break;

                case "date_histogram":
                    Map<String, Object> histogramParams = new LinkedHashMap<>();
                    histogramParams.put("field", field);
                    String interval = params != null ? (String) params.getOrDefault("interval", "day") : "day";
                    histogramParams.put("calendar_interval", interval);
                    aggDef.put(type, histogramParams);
                    break;

                case "range":
                    Map<String, Object> rangeParams = new LinkedHashMap<>();
                    rangeParams.put("field", field);
                    if (params != null && params.containsKey("ranges")) {
                        rangeParams.put("ranges", params.get("ranges"));
                    }
                    aggDef.put(type, rangeParams);
                    break;

                default:
                    aggDef.put(type, Map.of("field", field));
            }

            // 检查是否有子聚合
            List<Map<String, Object>> subAggs = (List<Map<String, Object>>) agg.get("subAggregations");
            if (subAggs != null && !subAggs.isEmpty()) {
                Map<String, Object> subAggsMap = buildAggregations(subAggs);
                aggDef.put("aggs", subAggsMap);
            }

            aggs.put(name, aggDef);
        }

        return aggs;
    }

    /**
     * 生成聚合名称（类型_字段名）
     */
    private String generateAggName(Map<String, Object> agg, Map<String, Integer> counters) {
        // 如果用户指定了名称且未重复，使用用户指定的
        String customName = (String) agg.get("name");
        if (customName != null && !customName.isEmpty()) {
            int count = counters.getOrDefault(customName, 0);
            if (count == 0) {
                counters.put(customName, 1);
                return customName;
            }
        }

        // 自动生成名称
        String type = (String) agg.get("type");
        String field = (String) agg.get("field");
        String fieldName = field != null ? field.replace(".", "_") : "field";

        String baseName = type + "_" + fieldName;
        int count = counters.getOrDefault(baseName, 0);
        counters.put(baseName, count + 1);

        return count == 0 ? baseName : baseName + "_" + (count + 1);
    }

    /**
     * 获取支持的操作类型
     */
    public Map<String, Object> getOperatorTypes() {
        Map<String, Object> operators = new LinkedHashMap<>();

        // 查询操作
        Map<String, Object> queryOps = new LinkedHashMap<>();
        queryOps.put("match", Map.of("name", "全文匹配", "applicableTypes", Arrays.asList("text"), "description", "对text字段进行分词匹配"));
        queryOps.put("match_phrase", Map.of("name", "短语匹配", "applicableTypes", Arrays.asList("text"), "description", "精确匹配短语"));
        queryOps.put("term", Map.of("name", "精确匹配", "applicableTypes", Arrays.asList("keyword", "long", "integer", "boolean", "date"), "description", "精确值查询"));
        queryOps.put("terms", Map.of("name", "多值匹配", "applicableTypes", Arrays.asList("keyword", "long", "integer"), "description", "匹配多个值"));
        queryOps.put("range", Map.of("name", "范围查询", "applicableTypes", Arrays.asList("long", "integer", "double", "float", "date"), "description", "范围条件查询"));
        queryOps.put("exists", Map.of("name", "存在查询", "applicableTypes", Arrays.asList("text", "keyword", "long", "integer", "double", "float", "date", "boolean"), "description", "字段是否存在"));
        queryOps.put("wildcard", Map.of("name", "通配符", "applicableTypes", Arrays.asList("keyword"), "description", "通配符匹配"));
        queryOps.put("regexp", Map.of("name", "正则匹配", "applicableTypes", Arrays.asList("keyword"), "description", "正则表达式匹配"));

        // 聚合操作
        Map<String, Object> aggOps = new LinkedHashMap<>();
        aggOps.put("avg", Map.of("name", "平均值", "applicableTypes", Arrays.asList("long", "integer", "double", "float"), "description", "计算平均值"));
        aggOps.put("sum", Map.of("name", "求和", "applicableTypes", Arrays.asList("long", "integer", "double", "float"), "description", "计算总和"));
        aggOps.put("min", Map.of("name", "最小值", "applicableTypes", Arrays.asList("long", "integer", "double", "float", "date"), "description", "获取最小值"));
        aggOps.put("max", Map.of("name", "最大值", "applicableTypes", Arrays.asList("long", "integer", "double", "float", "date"), "description", "获取最大值"));
        aggOps.put("value_count", Map.of("name", "计数", "applicableTypes", Arrays.asList("text", "keyword", "long", "integer", "double", "float", "date"), "description", "文档中该字段的值数量"));
        aggOps.put("cardinality", Map.of("name", "去重计数", "applicableTypes", Arrays.asList("text", "keyword", "long", "integer", "date"), "description", "去重后的唯一值数量"));
        aggOps.put("stats", Map.of("name", "统计信息", "applicableTypes", Arrays.asList("long", "integer", "double", "float"), "description", "返回 count, min, max, avg, sum"));
        aggOps.put("terms", Map.of("name", "词频分桶", "applicableTypes", Arrays.asList("keyword", "long", "integer"), "description", "按字段值分桶统计"));
        aggOps.put("date_histogram", Map.of("name", "时间分桶", "applicableTypes", Arrays.asList("date"), "description", "按时间间隔分桶"));

        operators.put("query", queryOps);
        operators.put("aggregation", aggOps);

        return operators;
    }
}