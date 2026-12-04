package com.laughing.es.tool.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.laughing.es.tool.domain.dto.EsDataTaskDTO;
import com.laughing.es.tool.domain.entity.EsDataTask;
import com.laughing.es.tool.repository.EsDataTaskRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.Executor;

/** 数据任务的提交、执行和状态管理。 */
@Slf4j
@Service
@RequiredArgsConstructor
public class EsDataTaskService {
    private static final String IMPORT = "import";
    private static final String EXPORT = "export";
    private static final String PENDING = "pending";
    private static final String RUNNING = "running";
    private static final String SUCCESS = "success";
    private static final String FAILED = "failed";
    private static final String CANCELLED = "cancelled";
    private static final DateTimeFormatter TIME_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private final EsDataTaskRepository taskRepository;
    private final DataImportService dataImportService;
    private final DataExportService dataExportService;
    private final ObjectMapper objectMapper;
    private final Executor esDataTaskExecutor;

    public EsDataTaskDTO submitImport(Long serverId, String indexName, Map<String, Object> request) {
        String content = String.valueOf(request.getOrDefault("content", ""));
        if (content.isBlank()) throw new IllegalArgumentException("导入内容不能为空");
        EsDataTask task = EsDataTask.builder()
                .type(IMPORT).status(PENDING).serverId(serverId).indexName(indexName)
                .format(String.valueOf(request.getOrDefault("format", "json")).toLowerCase())
                .requestContent(content).requestOptions(writeJson(request)).build();
        return submit(task);
    }

    public EsDataTaskDTO submitExport(Long serverId, String indexName, String dsl, int maxCount, String format) {
        if (!Set.of("json", "csv", "sql").contains(format.toLowerCase())) {
            throw new IllegalArgumentException("不支持的导出格式: " + format);
        }
        Map<String, Object> options = new LinkedHashMap<>();
        options.put("maxCount", Math.min(Math.max(maxCount, 1), 100000));
        EsDataTask task = EsDataTask.builder()
                .type(EXPORT).status(PENDING).serverId(serverId).indexName(indexName)
                .format(format.toLowerCase()).requestDsl(normalizeDsl(dsl))
                .requestOptions(writeJson(options)).build();
        return submit(task);
    }

    public Page<EsDataTaskDTO> list(int page, int size) {
        return taskRepository.findAllByOrderByCreateTimeDesc(PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100)))
                .map(this::toDto);
    }

    public EsDataTaskDTO get(Long id) {
        return toDto(findTask(id));
    }

    public EsDataTaskDTO cancel(Long id) {
        EsDataTask task = findTask(id);
        if (!Set.of(PENDING, RUNNING).contains(task.getStatus())) {
            throw new IllegalStateException("只有等待或执行中的任务可以取消");
        }
        task.setStatus(CANCELLED);
        task.setFinishTime(LocalDateTime.now());
        task.setErrorMessage("任务已取消");
        return toDto(taskRepository.save(task));
    }

    public EsDataTaskDTO retry(Long id) {
        EsDataTask original = findTask(id);
        if (!Set.of(FAILED, CANCELLED).contains(original.getStatus())) {
            throw new IllegalStateException("只有失败或已取消的任务可以重试");
        }
        EsDataTask task = EsDataTask.builder()
                .type(original.getType()).status(PENDING).serverId(original.getServerId())
                .indexName(original.getIndexName()).format(original.getFormat())
                .requestDsl(original.getRequestDsl()).requestContent(original.getRequestContent())
                .requestOptions(original.getRequestOptions()).build();
        return submit(task);
    }

    public Resource getResultFile(Long id) {
        EsDataTask task = findTask(id);
        if (!SUCCESS.equals(task.getStatus()) || task.getResultFile() == null) {
            throw new IllegalStateException("任务结果尚不可下载");
        }
        Path path = Path.of(task.getResultFile()).toAbsolutePath().normalize();
        if (!path.startsWith(resultDirectory()) || !Files.isRegularFile(path)) {
            throw new IllegalStateException("任务结果文件不存在或已过期");
        }
        return new FileSystemResource(path);
    }

    public String getResultFileName(Long id) {
        return findTask(id).getResultFileName();
    }

    private EsDataTaskDTO submit(EsDataTask task) {
        EsDataTask saved = taskRepository.save(task);
        esDataTaskExecutor.execute(() -> runTask(saved.getId()));
        return toDto(saved);
    }

    private void runTask(Long id) {
        EsDataTask task = taskRepository.findById(id).orElse(null);
        if (task == null || CANCELLED.equals(task.getStatus())) return;
        task.setStatus(RUNNING);
        task.setStartTime(LocalDateTime.now());
        task.setProgressPercent(5);
        taskRepository.save(task);
        try {
            if (IMPORT.equals(task.getType())) runImport(task);
            else if (EXPORT.equals(task.getType())) runExport(task);
            else throw new IllegalArgumentException("未知任务类型: " + task.getType());
        } catch (Exception e) {
            log.error("数据任务执行失败: id={}", id, e);
            finishFailed(id, e.getMessage());
        }
    }

    private void runImport(EsDataTask task) throws IOException {
        Map<String, Object> options = readJson(task.getRequestOptions());
        if (isCancelled(task.getId())) return;
        Map<String, Object> result = dataImportService.importData(task.getServerId(), task.getIndexName(),
                task.getRequestContent(), task.getFormat(), String.valueOf(options.getOrDefault("idField", "")),
                Boolean.parseBoolean(String.valueOf(options.getOrDefault("createIndex", false))),
                Boolean.parseBoolean(String.valueOf(options.getOrDefault("overwrite", true))));
        if (!Boolean.TRUE.equals(result.get("success"))) {
            throw new IllegalStateException(String.valueOf(result.getOrDefault("error", "导入失败")));
        }
        finishSuccess(task.getId(), longValue(result.get("total")), longValue(result.get("imported")), longValue(result.get("failed")), null, null);
    }

    private void runExport(EsDataTask task) throws IOException {
        Map<String, Object> options = readJson(task.getRequestOptions());
        int maxCount = ((Number) options.getOrDefault("maxCount", 10000)).intValue();
        if (isCancelled(task.getId())) return;
        Map<String, Object> result = dataExportService.exportAsJson(task.getServerId(), task.getIndexName(), task.getRequestDsl(), maxCount);
        if (isCancelled(task.getId())) return;
        @SuppressWarnings("unchecked") List<Map<String, Object>> data = (List<Map<String, Object>>) result.getOrDefault("data", List.of());
        String content = switch (task.getFormat()) {
            case "csv" -> csv(data);
            case "sql" -> sql(task.getIndexName(), data);
            default -> objectMapper.writerWithDefaultPrettyPrinter().writeValueAsString(data);
        };
        String suffix = task.getFormat();
        String fileName = task.getIndexName() + "_" + task.getId() + "." + suffix;
        Path output = resultDirectory().resolve("task-" + task.getId() + "." + suffix);
        Files.createDirectories(output.getParent());
        Files.writeString(output, content, StandardCharsets.UTF_8);
        finishSuccess(task.getId(), (long) data.size(), (long) data.size(), 0L, output.toString(), fileName);
    }

    private void finishSuccess(Long id, Long total, Long success, Long failed, String resultFile, String resultFileName) {
        EsDataTask task = findTask(id);
        if (CANCELLED.equals(task.getStatus())) return;
        task.setStatus(SUCCESS); task.setProgressPercent(100); task.setTotalCount(total);
        task.setSuccessCount(success); task.setFailedCount(failed); task.setResultFile(resultFile);
        task.setResultFileName(resultFileName); task.setFinishTime(LocalDateTime.now());
        taskRepository.save(task);
    }

    private void finishFailed(Long id, String error) {
        EsDataTask task = findTask(id);
        if (CANCELLED.equals(task.getStatus())) return;
        task.setStatus(FAILED); task.setErrorMessage(error); task.setFinishTime(LocalDateTime.now());
        taskRepository.save(task);
    }

    private boolean isCancelled(Long id) {
        return CANCELLED.equals(findTask(id).getStatus());
    }

    private EsDataTask findTask(Long id) {
        return taskRepository.findById(id).orElseThrow(() -> new NoSuchElementException("任务不存在: " + id));
    }

    private Map<String, Object> readJson(String value) throws IOException {
        return objectMapper.readValue(value == null ? "{}" : value, new TypeReference<>() {});
    }

    private String writeJson(Object value) {
        try { return objectMapper.writeValueAsString(value); }
        catch (Exception e) { throw new IllegalArgumentException("任务参数序列化失败", e); }
    }

    private Path resultDirectory() { return Path.of("data", "es-task-results").toAbsolutePath().normalize(); }
    private String normalizeDsl(String dsl) { return dsl == null || dsl.isBlank() ? "{\"query\":{\"match_all\":{}}}" : dsl; }
    private Long longValue(Object value) { return value instanceof Number number ? number.longValue() : 0L; }

    private String csv(List<Map<String, Object>> data) {
        if (data.isEmpty()) return "";
        List<String> headers = new ArrayList<>(data.get(0).keySet());
        StringBuilder builder = new StringBuilder(String.join(",", headers)).append('\n');
        for (Map<String, Object> row : data) {
            for (int i = 0; i < headers.size(); i++) {
                if (i > 0) builder.append(',');
                builder.append('"').append(String.valueOf(row.getOrDefault(headers.get(i), "")).replace("\"", "\"\"")).append('"');
            }
            builder.append('\n');
        }
        return builder.toString();
    }

    private String sql(String indexName, List<Map<String, Object>> data) {
        StringBuilder builder = new StringBuilder();
        for (Map<String, Object> row : data) {
            builder.append("INSERT INTO ").append(indexName).append(" (")
                    .append(String.join(", ", row.keySet())).append(") VALUES (");
            builder.append(row.values().stream().map(value -> "'" + String.valueOf(value).replace("'", "''") + "'")
                    .reduce((left, right) -> left + ", " + right).orElse(""));
            builder.append(");\n");
        }
        return builder.toString();
    }

    private EsDataTaskDTO toDto(EsDataTask task) {
        return EsDataTaskDTO.builder().id(task.getId()).type(task.getType()).status(task.getStatus())
                .serverId(task.getServerId()).indexName(task.getIndexName()).format(task.getFormat())
                .progressPercent(task.getProgressPercent()).totalCount(task.getTotalCount()).successCount(task.getSuccessCount())
                .failedCount(task.getFailedCount()).errorMessage(task.getErrorMessage()).resultFileName(task.getResultFileName())
                .downloadable(SUCCESS.equals(task.getStatus()) && task.getResultFile() != null)
                .createTime(formatTime(task.getCreateTime())).startTime(formatTime(task.getStartTime())).finishTime(formatTime(task.getFinishTime())).build();
    }

    private String formatTime(LocalDateTime value) { return value == null ? null : TIME_FORMAT.format(value); }
}
