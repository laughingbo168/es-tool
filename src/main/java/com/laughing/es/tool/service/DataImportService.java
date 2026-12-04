package com.laughing.es.tool.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.laughing.es.tool.adapter.UnifiedSearchAdapter;
import com.laughing.es.tool.domain.entity.EsServer;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.*;

/**
 * 数据导入服务
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class DataImportService {

    private final EsServerService esServerService;
    private final UnifiedSearchAdapter searchAdapter;
    private final ObjectMapper objectMapper = new ObjectMapper();

    /**
     * 解析导入数据
     */
    @SuppressWarnings("unchecked")
    public Map<String, Object> parseImportData(String content, String format) {
        Map<String, Object> result = new HashMap<>();

        try {
            List<Map<String, Object>> data;

            switch (format.toLowerCase()) {
                case "json":
                    data = parseJson(content);
                    break;
                case "csv":
                    data = parseCsv(content);
                    break;
                case "sql":
                    data = parseSql(content);
                    break;
                default:
                    throw new RuntimeException("不支持的格式: " + format);
            }

            result.put("success", true);
            result.put("data", data);
            result.put("total", data.size());
            return result;

        } catch (Exception e) {
            log.error("解析导入数据失败: {}", e.getMessage());
            result.put("success", false);
            result.put("error", e.getMessage());
            return result;
        }
    }

    /**
     * 批量导入数据到ES
     */
    public Map<String, Object> importData(Long serverId, String indexName, String content, String format,
                                          String idField, boolean createIndex, boolean overwrite) {
        Map<String, Object> result = new HashMap<>();

        try {
            EsServer server = esServerService.findById(serverId)
                    .orElseThrow(() -> new RuntimeException("服务器不存在: " + serverId));

            // 解析数据
            Map<String, Object> parsed = parseImportData(content, format);
            if (!(boolean) parsed.getOrDefault("success", false)) {
                throw new RuntimeException("解析失败: " + parsed.get("error"));
            }

            List<Map<String, Object>> dataList = (List<Map<String, Object>>) parsed.get("data");
            if (dataList.isEmpty()) {
                throw new RuntimeException("没有可导入的数据");
            }

            // 如果需要创建索引
            if (createIndex && !searchAdapter.indexExists(server, indexName)) {
                Map<String, Object> firstDoc = dataList.get(0);
                StringBuilder mappings = new StringBuilder("{");
                mappings.append("\"mappings\":{");
                mappings.append("\"properties\":{");
                boolean first = true;
                for (String key : firstDoc.keySet()) {
                    if (first) first = false;
                    else mappings.append(",");
                    mappings.append("\"").append(key).append("\":{");
                    Object value = firstDoc.get(key);
                    if (value instanceof Number) {
                        mappings.append("\"type\":\"");
                        mappings.append(value instanceof Double || value instanceof Float ? "double" : "long");
                        mappings.append("\"");
                    } else {
                        mappings.append("\"type\":\"keyword\"");
                    }
                    mappings.append("}");
                }
                mappings.append("}}");
                searchAdapter.createIndex(server, indexName, mappings.toString());
            }

            // 批量写入
            int batchSize = 1000;
            int successCount = 0;
            int failCount = 0;

            for (int i = 0; i < dataList.size(); i += batchSize) {
                StringBuilder bulkBody = new StringBuilder();
                int end = Math.min(i + batchSize, dataList.size());

                for (int j = i; j < end; j++) {
                    Map<String, Object> doc = dataList.get(j);
                    String docId;

                    if (idField != null && !idField.isEmpty() && doc.containsKey(idField)) {
                        docId = String.valueOf(doc.get(idField));
                    } else {
                        docId = UUID.randomUUID().toString();
                    }

                    String action = overwrite ? "index" : "create";
                    bulkBody.append("{\"")
                            .append(action)
                            .append("\":{\"_index\":\"")
                            .append(indexName)
                            .append("\",\"_id\":\"")
                            .append(docId)
                            .append("\"}}\n");
                    bulkBody.append(objectMapper.writeValueAsString(doc)).append("\n");
                }

                Map<String, Object> bulkResult = searchAdapter.bulkIndex(server, indexName, bulkBody.toString());

                if (bulkResult.containsKey("items")) {
                    for (Object item : (List<?>) bulkResult.get("items")) {
                        if (item instanceof Map) {
                            Map<?, ?> itemMap = (Map<?, ?>) item;
                            if (itemMap.values().stream().anyMatch(v ->
                                    v instanceof Map && ((Map<?, ?>) v).get("error") != null)) {
                                failCount++;
                            } else {
                                successCount++;
                            }
                        }
                    }
                }
            }

            result.put("success", true);
            result.put("imported", successCount);
            result.put("failed", failCount);
            result.put("total", dataList.size());

        } catch (Exception e) {
            log.error("导入数据失败: {}", e.getMessage());
            result.put("success", false);
            result.put("error", e.getMessage());
        }

        return result;
    }

    /**
     * 解析JSON格式
     */
    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> parseJson(String content) throws Exception {
        if (content.trim().startsWith("[")) {
            return objectMapper.readValue(content, List.class);
        } else {
            List<Map<String, Object>> list = new ArrayList<>();
            list.add(objectMapper.readValue(content, Map.class));
            return list;
        }
    }

    /**
     * 解析CSV格式
     */
    private List<Map<String, Object>> parseCsv(String content) {
        List<Map<String, Object>> result = new ArrayList<>();
        String[] lines = content.split("\n");

        if (lines.length < 2) return result;

        String[] headers = lines[0].split(",");
        for (int i = 1; i < lines.length; i++) {
            String[] values = lines[i].split(",");
            Map<String, Object> row = new LinkedHashMap<>();
            for (int j = 0; j < headers.length && j < values.length; j++) {
                row.put(headers[j].trim(), values[j].trim().replace("^\"|\"$", ""));
            }
            result.add(row);
        }
        return result;
    }

    /**
     * 解析SQL INSERT语句
     */
    private List<Map<String, Object>> parseSql(String content) {
        List<Map<String, Object>> result = new ArrayList<>();
        // 简单的SQL解析，提取INSERT语句中的值
        java.util.regex.Pattern pattern = java.util.regex.Pattern.compile(
                "INSERT\\s+INTO\\s+\\w+\\s*\\(([^)]+)\\)\\s*VALUES\\s*\\(([^)]+)\\)",
                java.util.regex.Pattern.CASE_INSENSITIVE);

        java.util.regex.Matcher matcher = pattern.matcher(content);
        while (matcher.find()) {
            String[] columns = matcher.group(1).split(",");
            String[] values = matcher.group(2).split(",");
            Map<String, Object> row = new LinkedHashMap<>();
            for (int i = 0; i < columns.length && i < values.length; i++) {
                String value = values[i].trim().replace("^'|'$", "");
                try {
                    if (value.matches("-?\\d+")) {
                        row.put(columns[i].trim(), Long.parseLong(value));
                    } else if (value.matches("-?\\d+\\.\\d+")) {
                        row.put(columns[i].trim(), Double.parseDouble(value));
                    } else {
                        row.put(columns[i].trim(), value);
                    }
                } catch (Exception e) {
                    row.put(columns[i].trim(), value);
                }
            }
            result.add(row);
        }
        return result;
    }
}