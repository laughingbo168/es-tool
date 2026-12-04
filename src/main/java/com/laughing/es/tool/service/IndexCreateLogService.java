package com.laughing.es.tool.service;

import com.laughing.es.tool.domain.dto.IndexCreateLogDTO;
import com.laughing.es.tool.domain.entity.IndexCreateLog;
import com.laughing.es.tool.repository.IndexCreateLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;

/**
 * 索引创建日志Service
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class IndexCreateLogService {

    private final IndexCreateLogRepository indexCreateLogRepository;
    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    /**
     * 保存创建日志
     */
    public void save(IndexCreateLog log) {
        indexCreateLogRepository.save(log);
    }

    /**
     * 分页查询
     */
    public Page<IndexCreateLogDTO> list(int page, int size) {
        return list(page, size, null, null);
    }

    /** 场景或批次筛选始终保持创建时间倒序。 */
    public Page<IndexCreateLogDTO> list(int page, int size, Long scenarioId, String batchId) {
        PageRequest pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createTime"));
        Page<IndexCreateLog> pageResult;
        if (batchId != null && !batchId.isBlank()) {
            pageResult = indexCreateLogRepository.findByBatchIdOrderByCreateTimeDesc(batchId, pageable);
        } else if (scenarioId != null) {
            pageResult = indexCreateLogRepository.findByScenarioIdOrderByCreateTimeDesc(scenarioId, pageable);
        } else {
            pageResult = indexCreateLogRepository.findAll(pageable);
        }
        return pageResult.map(this::toDTO);
    }

    /**
     * 查询最近日志
     */
    public List<IndexCreateLogDTO> listRecent(int limit) {
        int safeLimit = Math.min(Math.max(limit, 1), 10);
        List<IndexCreateLog> logs = indexCreateLogRepository.findAll(
                PageRequest.of(0, safeLimit, Sort.by(Sort.Direction.DESC, "createTime"))).getContent();
        return logs.stream().map(this::toDTO).collect(Collectors.toList());
    }

    /** 查询单条日志，供创建页执行期间轮询进度。 */
    public IndexCreateLogDTO get(Long id) {
        return indexCreateLogRepository.findById(id)
                .map(this::toDTO)
                .orElseThrow(() -> new IllegalArgumentException("创建日志不存在: " + id));
    }

    /**
     * 转换为DTO
     */
    private IndexCreateLogDTO toDTO(IndexCreateLog entity) {
        IndexCreateLogDTO dto = new IndexCreateLogDTO();
        dto.setId(entity.getId());
        dto.setServerId(entity.getServerId());
        dto.setServerName(entity.getServerName());
        dto.setTemplateId(entity.getTemplateId());
        dto.setTemplateName(entity.getTemplateName());
        dto.setBatchId(entity.getBatchId());
        dto.setScenarioId(entity.getScenarioId());
        dto.setScenarioName(entity.getScenarioName());
        dto.setScenarioSnapshot(entity.getScenarioSnapshot());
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
        dto.setCreateTime(entity.getCreateTime() != null ? entity.getCreateTime().format(FMT) : null);
        return dto;
    }
}
