package com.laughing.es.tool.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.laughing.es.tool.domain.dto.IndexCreateDTO;
import com.laughing.es.tool.domain.dto.IndexCreateLogDTO;
import com.laughing.es.tool.domain.dto.IndexCreatePreviewDTO;
import com.laughing.es.tool.domain.entity.EsServer;
import com.laughing.es.tool.domain.entity.IndexCreateLog;
import com.laughing.es.tool.adapter.UnifiedSearchAdapter;
import com.laughing.es.tool.repository.EsServerRepository;
import com.laughing.es.tool.repository.IndexCreateLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Qualifier;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.Executor;

/**
 * 索引创建Service
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class IndexCreateService {

    private final EsServerRepository esServerRepository;
    private final IndexCreateLogRepository indexCreateLogRepository;
    private final UnifiedSearchAdapter searchAdapter;
    private final ObjectMapper objectMapper;
    @Qualifier("esDataTaskExecutor")
    private final Executor esDataTaskExecutor;

    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("yyyyMMdd");
    private static final DateTimeFormatter MONTH_FORMATTER = DateTimeFormatter.ofPattern("yyyyMM");

    /**
     * 创建单个索引
     */
    public boolean createIndex(Long serverId, String indexName, String mappingsJson) {
        EsServer server = esServerRepository.findById(serverId)
                .orElseThrow(() -> new RuntimeException("服务器不存在"));
        return searchAdapter.createIndex(server, indexName, mappingsJson);
    }

    /**
     * 执行索引创建
     */
    public IndexCreateLogDTO execute(IndexCreateDTO dto, String mappingJson, String templateName) {
        return execute(dto, mappingJson, templateName, null, null, null, null);
    }

    /** 场景执行复用单模板异步任务，以 batchId 关联每一条模板日志。 */
    public IndexCreateLogDTO execute(IndexCreateDTO dto, String mappingJson, String templateName,
                                     String batchId, Long scenarioId, String scenarioName, String scenarioSnapshot) {
        EsServer server = esServerRepository.findById(dto.getServerId())
                .orElseThrow(() -> new RuntimeException("服务器不存在"));

        // 生成预览获取索引和别名列表
        IndexCreatePreviewDTO preview = generateIndexPreview(dto);

        IndexCreateLog indexLog = IndexCreateLog.builder()
                .serverId(server.getId())
                .serverName(server.getName())
                .templateId(dto.getTemplateId())
                .templateName(templateName)
                .batchId(batchId)
                .scenarioId(scenarioId)
                .scenarioName(scenarioName)
                .scenarioSnapshot(scenarioSnapshot)
                .indexType(dto.getIndexType())
                .indexName(dto.getIndexPrefix() + dto.getIndexName())
                .indices("[]")
                .aliases("[]")
                .operationDetails("[]")
                .status("pending")
                .totalOperations(preview.getIndices().size() + preview.getAliases().size())
                .completedOperations(0)
                .currentOperation("等待执行")
                .build();

        indexLog = indexCreateLogRepository.saveAndFlush(indexLog);
        Long logId = indexLog.getId();
        esDataTaskExecutor.execute(() -> executeAsync(logId, server, preview, mappingJson));
        return toLogDTO(indexLog);
    }

    /** 请求停止：后台线程会在当前 ES 操作结束后停止后续创建。 */
    public IndexCreateLogDTO cancel(Long logId) {
        IndexCreateLog indexLog = findLog(logId);
        if (!Set.of("pending", "running").contains(indexLog.getStatus())) {
            throw new IllegalStateException("只有等待或执行中的创建任务可以终止");
        }
        indexLog.setStatus("cancelling");
        indexLog.setCurrentOperation("正在终止，等待当前操作结束");
        return toLogDTO(indexCreateLogRepository.saveAndFlush(indexLog));
    }

    /** 对当前日志确实创建成功的资源发起逆序补偿。 */
    public IndexCreateLogDTO rollback(Long logId) {
        IndexCreateLog indexLog = findLog(logId);
        if (Set.of("pending", "running", "cancelling").contains(indexLog.getStatus())) {
            throw new IllegalStateException("创建任务尚未结束，不能回滚");
        }
        if (Set.of("rollback_running", "rolled_back").contains(indexLog.getRollbackStatus())) {
            throw new IllegalStateException("rollback_running".equals(indexLog.getRollbackStatus())
                    ? "回滚任务正在执行" : "该创建任务已回滚成功，不能再次回滚");
        }
        int aliases = readAliasBindings(indexLog).size();
        if (!"[]".equals(indexLog.getAliases()) && aliases == 0) {
            throw new IllegalStateException("历史日志未保存别名与索引的对应关系，无法安全回滚");
        }
        int indices = readStringList(indexLog.getIndices()).size();
        indexLog.setRollbackStatus("rollback_running");
        indexLog.setRollbackTotalOperations(aliases + indices);
        indexLog.setRollbackCompletedOperations(0);
        indexLog.setRollbackErrorMessage(null);
        indexLog.setCurrentOperation("开始回滚");
        indexCreateLogRepository.saveAndFlush(indexLog);
        esDataTaskExecutor.execute(() -> rollbackAsync(logId));
        return toLogDTO(indexLog);
    }

    private void executeAsync(Long logId, EsServer server, IndexCreatePreviewDTO preview, String mappingJson) {
        IndexCreateLog indexLog = indexCreateLogRepository.findById(logId)
                .orElseThrow(() -> new RuntimeException("创建日志不存在: " + logId));
        indexLog.setStatus("running");
        indexLog.setCurrentOperation("开始创建索引");
        indexCreateLogRepository.saveAndFlush(indexLog);

        List<String> createdIndices = new ArrayList<>();
        List<Map<String, String>> createdAliases = new ArrayList<>();
        List<Map<String, Object>> operationDetails = new ArrayList<>();
        StringBuilder errorMsg = new StringBuilder();
        int completed = 0;

        try {
            // 创建索引
            for (IndexCreatePreviewDTO.IndexPreview indexPreview : preview.getIndices()) {
                if (finishCancelledIfRequested(indexLog, completed, createdIndices, createdAliases, errorMsg)) return;
                updateProgress(indexLog, completed, "创建索引: " + indexPreview.getName(), createdIndices, createdAliases, errorMsg);
                UnifiedSearchAdapter.OperationResult result = searchAdapter.createIndexDetailed(server, indexPreview.getName(), mappingJson);
                boolean success = result.success();
                completed++;
                if (success) {
                    createdIndices.add(indexPreview.getName());
                    log.info("索引创建成功: {}", indexPreview.getName());
                } else {
                    errorMsg.append("索引创建失败: ").append(indexPreview.getName()).append("，原因: ").append(result.errorMessage()).append("; ");
                }
                recordOperation(indexLog, operationDetails, "创建", "创建索引", indexPreview.getName(), result);
                if (finishCancelledIfRequested(indexLog, completed, createdIndices, createdAliases, errorMsg)) return;
                updateProgress(indexLog, completed, success ? "索引创建成功: " + indexPreview.getName() : "索引创建失败: " + indexPreview.getName(), createdIndices, createdAliases, errorMsg);
            }

            // 创建别名
            for (IndexCreatePreviewDTO.AliasPreview aliasPreview : preview.getAliases()) {
                if (finishCancelledIfRequested(indexLog, completed, createdIndices, createdAliases, errorMsg)) return;
                if (!createdIndices.contains(aliasPreview.getIndex())) {
                    errorMsg.append("跳过别名（索引未创建）: ").append(aliasPreview.getAlias()).append("; ");
                    recordSkippedOperation(indexLog, operationDetails, "创建", "创建别名", aliasPreview.getAlias(), "目标索引未创建: " + aliasPreview.getIndex());
                    completed++;
                    updateProgress(indexLog, completed, "跳过别名: " + aliasPreview.getAlias(), createdIndices, createdAliases, errorMsg);
                    continue;
                }
                updateProgress(indexLog, completed, "创建别名: " + aliasPreview.getAlias(), createdIndices, createdAliases, errorMsg);
                UnifiedSearchAdapter.OperationResult result = searchAdapter.createAliasDetailed(server, aliasPreview.getIndex(), aliasPreview.getAlias());
                boolean success = result.success();
                completed++;
                if (success) {
                    createdAliases.add(Map.of("index", aliasPreview.getIndex(), "alias", aliasPreview.getAlias()));
                    log.info("别名创建成功: {} -> {}", aliasPreview.getIndex(), aliasPreview.getAlias());
                } else {
                    errorMsg.append("别名创建失败: ").append(aliasPreview.getAlias()).append("，原因: ").append(result.errorMessage()).append("; ");
                }
                recordOperation(indexLog, operationDetails, "创建", "创建别名", aliasPreview.getAlias() + " -> " + aliasPreview.getIndex(), result);
                if (finishCancelledIfRequested(indexLog, completed, createdIndices, createdAliases, errorMsg)) return;
                updateProgress(indexLog, completed, success ? "别名创建成功: " + aliasPreview.getAlias() : "别名创建失败: " + aliasPreview.getAlias(), createdIndices, createdAliases, errorMsg);
            }

            if (finishCancelledIfRequested(indexLog, completed, createdIndices, createdAliases, errorMsg)) return;
            // 判断状态
            if (createdIndices.isEmpty()) {
                indexLog.setStatus("failed");
                indexLog.setErrorMessage(errorMsg.toString());
            } else if (errorMsg.length() > 0) {
                indexLog.setStatus("partial");
                indexLog.setErrorMessage(errorMsg.toString());
            } else {
                indexLog.setStatus("success");
                indexLog.setErrorMessage(null);
            }

            indexLog.setIndices(objectMapper.writeValueAsString(createdIndices));
            indexLog.setAliases(objectMapper.writeValueAsString(createdAliases));
            indexLog.setOperationDetails(writeJson(operationDetails));
            indexLog.setCompletedOperations(completed);
            indexLog.setCurrentOperation("执行完成");

        } catch (Exception e) {
            log.error("执行索引创建异常", e);
            indexLog.setStatus("failed");
            indexLog.setErrorMessage(e.getMessage());
            indexLog.setCompletedOperations(completed);
            indexLog.setCurrentOperation("执行异常");
        }

        indexCreateLogRepository.saveAndFlush(indexLog);
    }

    private boolean finishCancelledIfRequested(IndexCreateLog indexLog, int completed, List<String> indices,
                                                List<Map<String, String>> aliases, StringBuilder errorMsg) {
        String status = findLog(indexLog.getId()).getStatus();
        if (!"cancelling".equals(status)) return false;
        indexLog.setStatus("cancelled");
        indexLog.setCompletedOperations(completed);
        indexLog.setCurrentOperation("任务已终止");
        indexLog.setIndices(writeJson(indices));
        indexLog.setAliases(writeJson(aliases));
        indexLog.setErrorMessage(errorMsg.length() == 0 ? "任务已终止" : errorMsg + "任务已终止");
        indexCreateLogRepository.saveAndFlush(indexLog);
        return true;
    }

    private void updateProgress(IndexCreateLog indexLog, int completed, String operation, List<String> indices,
                                List<Map<String, String>> aliases, StringBuilder errorMsg) {
        try {
            if ("cancelling".equals(findLog(indexLog.getId()).getStatus())) return;
            indexLog.setCompletedOperations(completed);
            indexLog.setCurrentOperation(operation);
            indexLog.setIndices(objectMapper.writeValueAsString(indices));
            indexLog.setAliases(objectMapper.writeValueAsString(aliases));
            indexLog.setErrorMessage(errorMsg.length() == 0 ? null : errorMsg.toString());
            indexCreateLogRepository.saveAndFlush(indexLog);
        } catch (Exception e) {
            log.warn("更新创建进度失败: logId={}", indexLog.getId(), e);
        }
    }

    private void recordOperation(IndexCreateLog indexLog, List<Map<String, Object>> details, String phase,
                                 String operation, String target, UnifiedSearchAdapter.OperationResult result) {
        Map<String, Object> detail = new LinkedHashMap<>();
        detail.put("time", java.time.LocalDateTime.now().toString());
        detail.put("phase", phase);
        detail.put("operation", operation);
        detail.put("target", target);
        detail.put("success", result.success());
        detail.put("endpoint", result.endpoint());
        detail.put("httpStatus", result.httpStatus());
        detail.put("errorMessage", result.errorMessage());
        details.add(detail);
        indexLog.setOperationDetails(writeJson(details));
    }

    private void recordSkippedOperation(IndexCreateLog indexLog, List<Map<String, Object>> details, String phase,
                                        String operation, String target, String reason) {
        Map<String, Object> detail = new LinkedHashMap<>();
        detail.put("time", java.time.LocalDateTime.now().toString());
        detail.put("phase", phase);
        detail.put("operation", operation);
        detail.put("target", target);
        detail.put("success", false);
        detail.put("skipped", true);
        detail.put("errorMessage", reason);
        details.add(detail);
        indexLog.setOperationDetails(writeJson(details));
    }

    private void rollbackAsync(Long logId) {
        IndexCreateLog indexLog = findLog(logId);
        EsServer server = esServerRepository.findById(indexLog.getServerId())
                .orElseThrow(() -> new RuntimeException("服务器不存在: " + indexLog.getServerId()));
        List<Map<String, String>> aliases = readAliasBindings(indexLog);
        List<String> indices = readStringList(indexLog.getIndices());
        List<Map<String, Object>> operationDetails = readOperationDetails(indexLog.getOperationDetails());
        List<String> errors = new ArrayList<>();
        int completed = 0;
        try {
            Collections.reverse(aliases);
            for (Map<String, String> alias : aliases) {
                String aliasName = alias.get("alias");
                String indexName = alias.get("index");
                indexLog.setCurrentOperation("删除别名: " + aliasName);
                saveRollbackProgress(indexLog, completed, errors);
                UnifiedSearchAdapter.OperationResult result = searchAdapter.deleteAliasDetailed(server, indexName, aliasName);
                if (!result.success()) {
                    errors.add("删除别名失败: " + aliasName + "，原因: " + result.errorMessage());
                }
                recordOperation(indexLog, operationDetails, "回滚", "删除别名", aliasName + " -> " + indexName, result);
                completed++;
                saveRollbackProgress(indexLog, completed, errors);
            }
            Collections.reverse(indices);
            for (String indexName : indices) {
                indexLog.setCurrentOperation("删除索引: " + indexName);
                saveRollbackProgress(indexLog, completed, errors);
                UnifiedSearchAdapter.OperationResult result = searchAdapter.deleteIndexDetailed(server, indexName);
                if (!result.success()) {
                    errors.add("删除索引失败: " + indexName + "，原因: " + result.errorMessage());
                }
                recordOperation(indexLog, operationDetails, "回滚", "删除索引", indexName, result);
                completed++;
                saveRollbackProgress(indexLog, completed, errors);
            }
            indexLog.setRollbackCompletedOperations(completed);
            indexLog.setRollbackStatus(errors.isEmpty() ? "rolled_back" : "rollback_partial");
            indexLog.setRollbackErrorMessage(errors.isEmpty() ? null : String.join("; ", errors));
            indexLog.setCurrentOperation(errors.isEmpty() ? "回滚完成" : "回滚完成，但存在失败项");
        } catch (Exception e) {
            log.error("执行索引创建回滚异常: logId={}", logId, e);
            indexLog.setRollbackStatus("rollback_failed");
            indexLog.setRollbackCompletedOperations(completed);
            indexLog.setRollbackErrorMessage(e.getMessage());
            indexLog.setCurrentOperation("回滚异常");
        }
        indexCreateLogRepository.saveAndFlush(indexLog);
    }

    private void saveRollbackProgress(IndexCreateLog indexLog, int completed, List<String> errors) {
        indexLog.setRollbackCompletedOperations(completed);
        indexLog.setRollbackErrorMessage(errors.isEmpty() ? null : String.join("; ", errors));
        indexCreateLogRepository.saveAndFlush(indexLog);
    }

    private IndexCreateLog findLog(Long logId) {
        return indexCreateLogRepository.findById(logId)
                .orElseThrow(() -> new IllegalArgumentException("创建日志不存在: " + logId));
    }

    private List<String> readStringList(String json) {
        try {
            return new ArrayList<>(objectMapper.readValue(json == null ? "[]" : json,
                    objectMapper.getTypeFactory().constructCollectionType(List.class, String.class)));
        } catch (Exception e) {
            return new ArrayList<>();
        }
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, String>> readAliasBindings(IndexCreateLog indexLog) {
        try {
            List<?> values = objectMapper.readValue(indexLog.getAliases() == null ? "[]" : indexLog.getAliases(), List.class);
            List<Map<String, String>> bindings = new ArrayList<>();
            for (Object value : values) {
                if (value instanceof Map<?, ?> map && map.get("index") != null && map.get("alias") != null) {
                    bindings.add(Map.of("index", String.valueOf(map.get("index")), "alias", String.valueOf(map.get("alias"))));
                }
            }
            return bindings;
        } catch (Exception e) {
            return new ArrayList<>();
        }
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> readOperationDetails(String json) {
        try {
            List<?> values = objectMapper.readValue(json == null ? "[]" : json, List.class);
            List<Map<String, Object>> details = new ArrayList<>();
            for (Object value : values) {
                if (value instanceof Map<?, ?> map) details.add(new LinkedHashMap<>((Map<String, Object>) map));
            }
            return details;
        } catch (Exception e) {
            return new ArrayList<>();
        }
    }

    private String writeJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("创建日志序列化失败", e);
        }
    }

    /**
     * 转换为DTO
     */
    private IndexCreateLogDTO toLogDTO(IndexCreateLog entity) {
        IndexCreateLogDTO dto = new IndexCreateLogDTO();
        dto.setId(entity.getId());
        dto.setServerId(entity.getServerId());
        dto.setServerName(entity.getServerName());
        dto.setTemplateId(entity.getTemplateId());
        dto.setTemplateName(entity.getTemplateName());
        dto.setIndexType(entity.getIndexType());
        dto.setIndexName(entity.getIndexName());
        dto.setIndices(entity.getIndices());
        dto.setAliases(entity.getAliases());
        dto.setOperationDetails(entity.getOperationDetails());
        dto.setStatus(entity.getStatus());
        dto.setTotalOperations(entity.getTotalOperations());
        dto.setCompletedOperations(entity.getCompletedOperations());
        dto.setCurrentOperation(entity.getCurrentOperation());
        dto.setRollbackStatus(entity.getRollbackStatus());
        dto.setRollbackTotalOperations(entity.getRollbackTotalOperations());
        dto.setRollbackCompletedOperations(entity.getRollbackCompletedOperations());
        dto.setRollbackErrorMessage(entity.getRollbackErrorMessage());
        dto.setErrorMessage(entity.getErrorMessage());
        dto.setCreateUser(entity.getCreateUser());
        dto.setCreateTime(entity.getCreateTime() != null ? entity.getCreateTime().toString() : null);
        return dto;
    }

    /**
     * 从Mapping JSON解析字段（用于前端展示）
     */
    public List<FieldInfo> parseFieldsFromMapping(Map<String, Object> mappingJson) {
        Map<String, Object> mappings = (Map<String, Object>) mappingJson.get("mappings");
        if (mappings == null) return Collections.emptyList();

        Map<String, Object> properties = (Map<String, Object>) mappings.get("properties");
        if (properties == null) return Collections.emptyList();

        List<FieldInfo> fields = new ArrayList<>();
        properties.forEach((name, def) -> {
            Map<String, Object> fieldDef = (Map<String, Object>) def;
            FieldInfo field = new FieldInfo();
            field.setName(name);
            field.setType((String) fieldDef.get("type"));
            fields.add(field);
        });
        return fields;
    }

    /**
     * 从Mapping JSON提取settings
     */
    @SuppressWarnings("unchecked")
    public Map<String, Object> extractSettings(Map<String, Object> mappingJson) {
        Map<String, Object> settings = (Map<String, Object>) mappingJson.get("settings");
        return settings != null ? settings : Collections.emptyMap();
    }

    /**
     * 生成索引创建预览（数组索引模式）
     * 根据日期范围生成索引列表和别名列表
     */
    public IndexCreatePreviewDTO generateIndexPreview(IndexCreateDTO dto) {
        List<IndexCreatePreviewDTO.IndexPreview> indices = new ArrayList<>();
        List<IndexCreatePreviewDTO.AliasPreview> aliases = new ArrayList<>();

        String indexPrefix = dto.getIndexPrefix() != null ? dto.getIndexPrefix() : "";
        String indexName = indexPrefix + dto.getIndexName();
        String prefixForRead = dto.getPrefixForRead();
        String prefixForWrite = dto.getPrefixForWrite();

        // 默认读写别名前缀使用索引名称
        if (prefixForRead == null || prefixForRead.isEmpty()) {
            prefixForRead = indexName + "-r-";
        }
        if (prefixForWrite == null || prefixForWrite.isEmpty()) {
            prefixForWrite = indexName + "-w-";
        }

        String indexType = dto.getIndexType();
        int dateInterval = dto.getDateInterval() != null ? dto.getDateInterval() : 30;

        if ("one".equals(indexType)) {
            // 单索引模式
            indices.add(new IndexCreatePreviewDTO.IndexPreview(indexName, "single"));

        } else if ("num".equals(indexType)) {
            // 切片索引模式
            int sliceStart = dto.getSliceStart() != null ? dto.getSliceStart() : 0;
            int sliceEnd = dto.getSliceEnd() != null ? dto.getSliceEnd() : 9;

            // 解析别名模式
            String aliasMode = dto.getAliasMode();
            boolean createReadAlias = aliasMode == null || aliasMode.contains("read");
            boolean createWriteAlias = aliasMode == null || aliasMode.contains("write");

            String readAlias = indexName + "r";
            String writeAliasPrefix = indexName + "w-";

            for (int i = sliceStart; i <= sliceEnd; i++) {
                String indexNameWithSlice = indexName + "-" + i;
                indices.add(new IndexCreatePreviewDTO.IndexPreview(indexNameWithSlice, "num"));

                // 每个分片都有独立的写别名
                if (createWriteAlias) {
                    aliases.add(new IndexCreatePreviewDTO.AliasPreview(indexNameWithSlice, writeAliasPrefix + i, "write"));
                }
            }
            // 所有分片共用读别名
            if (createReadAlias) {
                aliases.add(new IndexCreatePreviewDTO.AliasPreview(indexName + "-" + sliceStart, readAlias, "read"));
            }

        } else if ("month".equals(indexType)) {
            String startDateStr = dto.getStartDate();
            String endDateStr = dto.getEndDate();
            if (startDateStr == null || startDateStr.isEmpty()) startDateStr = LocalDate.now().format(DATE_FORMATTER);
            if (endDateStr == null || endDateStr.isEmpty()) endDateStr = startDateStr;
            LocalDate current = LocalDate.parse(startDateStr, DATE_FORMATTER).withDayOfMonth(1);
            LocalDate end = LocalDate.parse(endDateStr, DATE_FORMATTER).withDayOfMonth(1);
            String aliasMode = dto.getAliasMode();
            boolean createReadAlias = aliasMode == null || aliasMode.contains("read");
            boolean createWriteAlias = aliasMode == null || aliasMode.contains("write");
            while (!current.isAfter(end)) {
                String month = current.format(MONTH_FORMATTER);
                String fullName = indexName + "-" + month;
                indices.add(new IndexCreatePreviewDTO.IndexPreview(fullName, "month"));
                if (createReadAlias) aliases.add(new IndexCreatePreviewDTO.AliasPreview(fullName, prefixForRead + month, "read"));
                if (createWriteAlias) aliases.add(new IndexCreatePreviewDTO.AliasPreview(fullName, prefixForWrite + month, "write"));
                current = current.plusMonths(1);
            }
        } else {
            // 数组索引模式（默认）
            String startDateStr = dto.getStartDate();
            String endDateStr = dto.getEndDate();

            if (startDateStr == null || startDateStr.isEmpty()) {
                startDateStr = LocalDate.now().format(DATE_FORMATTER);
            }
            if (endDateStr == null || endDateStr.isEmpty()) {
                endDateStr = startDateStr;
            }

            LocalDate startDate = LocalDate.parse(startDateStr, DATE_FORMATTER);
            LocalDate endDate = LocalDate.parse(endDateStr, DATE_FORMATTER);

            // 解析别名模式
            String aliasMode = dto.getAliasMode();
            boolean createReadAlias = aliasMode == null || aliasMode.contains("read");
            boolean createWriteAlias = aliasMode == null || aliasMode.contains("write");

            LocalDate currentDate = startDate;
            while (!currentDate.isAfter(endDate)) {
                String dateStr = currentDate.format(DATE_FORMATTER);
                String indexFullName = indexName + "-" + dateStr;

                indices.add(new IndexCreatePreviewDTO.IndexPreview(indexFullName, "date"));

                // 一个日期索引覆盖整个周期，为周期内每一天创建读写别名。
                // 与 init_elasticsearch_manual.sh 保持一致：所有日别名都指向周期首日索引。
                int aliasDays = Math.max(dateInterval, 1);
                for (int dayOffset = 0; dayOffset < aliasDays; dayOffset++) {
                    String aliasDate = currentDate.plusDays(dayOffset).format(DATE_FORMATTER);
                    if (createReadAlias) {
                        aliases.add(new IndexCreatePreviewDTO.AliasPreview(indexFullName, prefixForRead + aliasDate, "read"));
                    }
                    if (createWriteAlias) {
                        aliases.add(new IndexCreatePreviewDTO.AliasPreview(indexFullName, prefixForWrite + aliasDate, "write"));
                    }
                }

                // 按间隔递增
                if (dateInterval <= 0) {
                    break; // 无限循环保护
                }
                currentDate = currentDate.plusDays(dateInterval);
            }

            // 添加other索引
            indices.add(new IndexCreatePreviewDTO.IndexPreview(indexName + "-other", "other"));
            if (createReadAlias) {
                aliases.add(new IndexCreatePreviewDTO.AliasPreview(indexName + "-other", prefixForRead + "other", "read"));
            }
            if (createWriteAlias) {
                aliases.add(new IndexCreatePreviewDTO.AliasPreview(indexName + "-other", prefixForWrite + "other", "write"));
            }
        }

        // 构建摘要
        IndexCreatePreviewDTO.Summary summary = new IndexCreatePreviewDTO.Summary();
        summary.setTotalIndices(indices.size());
        summary.setTotalAliases(aliases.size());
        summary.setIndexName(indexName);
        summary.setIndexType(indexType);
        summary.setDescription(String.format("将创建 %d 个索引和 %d个别名", indices.size(), aliases.size()));

        return new IndexCreatePreviewDTO(indices, aliases, summary);
    }

    /**
     * 字段信息
     */
    @lombok.Data
    public static class FieldInfo {
        private String name;
        private String type;
    }
}
