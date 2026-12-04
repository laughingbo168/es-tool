package com.laughing.es.tool.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.laughing.es.tool.domain.entity.EsServer;
import com.laughing.es.tool.adapter.UnifiedSearchAdapter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.*;

/**
 * 数据导出服务
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class DataExportService {

    private final EsServerService esServerService;
    private final UnifiedSearchAdapter searchAdapter;
    private final ObjectMapper objectMapper = new ObjectMapper();

    /**
     * 导出数据（JSON格式）
     */
    public Map<String, Object> exportAsJson(Long serverId, String indexName, String dsl, int maxCount) {
        EsServer server = esServerService.findById(serverId)
                .orElseThrow(() -> new RuntimeException("服务器不存在: " + serverId));

        List<Map<String, Object>> data = searchAdapter.scrollSearch(server, indexName, dsl, maxCount);

        Map<String, Object> result = new HashMap<>();
        result.put("data", data);
        result.put("total", data.size());
        result.put("indexName", indexName);
        return result;
    }

    /**
     * 导出数据（CSV格式）
     */
    public Map<String, Object> exportAsCsv(Long serverId, String indexName, String dsl, int maxCount) {
        Map<String, Object> jsonResult = exportAsJson(serverId, indexName, dsl, maxCount);
        List<Map<String, Object>> data = (List<Map<String, Object>>) jsonResult.get("data");

        // 生成CSV
        StringBuilder csv = new StringBuilder();
        if (!data.isEmpty()) {
            // 表头
            List<String> headers = new ArrayList<>(data.get(0).keySet());
            csv.append(String.join(",", headers)).append("\n");

            // 数据行
            for (Map<String, Object> row : data) {
                List<String> values = new ArrayList<>();
                for (String header : headers) {
                    Object value = row.get(header);
                    String strValue = value != null ? value.toString().replace(",", ";").replace("\n", " ") : "";
                    values.add("\"" + strValue + "\"");
                }
                csv.append(String.join(",", values)).append("\n");
            }
        }

        Map<String, Object> result = new HashMap<>();
        result.put("csv", csv.toString());
        result.put("total", data.size());
        result.put("indexName", indexName);
        return result;
    }

    /**
     * 预览导出数据
     */
    public Map<String, Object> previewExport(Long serverId, String indexName, String dsl, int maxCount) {
        Map<String, Object> jsonResult = exportAsJson(serverId, indexName, dsl, Math.min(maxCount, 100));
        List<Map<String, Object>> data = (List<Map<String, Object>>) jsonResult.get("data");

        Map<String, Object> result = new HashMap<>();
        result.put("data", data);
        result.put("total", jsonResult.get("total"));
        result.put("indexName", indexName);
        return result;
    }
}