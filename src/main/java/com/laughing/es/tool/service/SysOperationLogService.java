package com.laughing.es.tool.service;

import com.laughing.es.tool.domain.entity.SysOperationLog;
import com.laughing.es.tool.repository.SysOperationLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

/**
 * 操作日志服务
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SysOperationLogService {

    private final SysOperationLogRepository operationLogRepository;

    /**
     * 保存操作日志
     */
    @Transactional
    public void saveLog(SysOperationLog operationLog) {
        try {
            operationLogRepository.save(operationLog);
        } catch (Exception e) {
            log.error("保存操作日志失败", e);
        }
    }

    /**
     * 分页查询操作日志
     */
    public Page<SysOperationLog> findAll(Pageable pageable) {
        return operationLogRepository.findAll(pageable);
    }

    /**
     * 根据用户名分页查询
     */
    public Page<SysOperationLog> findByUsername(String username, Pageable pageable) {
        return operationLogRepository.findByUsername(username, pageable);
    }

    /**
     * 根据模块分页查询
     */
    public Page<SysOperationLog> findByModule(String module, Pageable pageable) {
        return operationLogRepository.findByModule(module, pageable);
    }

    /**
     * 根据操作类型分页查询
     */
    public Page<SysOperationLog> findByOperationType(String operationType, Pageable pageable) {
        return operationLogRepository.findByOperationType(operationType, pageable);
    }

    /**
     * 删除日志
     */
    @Transactional
    public void deleteById(Long id) {
        operationLogRepository.deleteById(id);
    }

    /**
     * 清空所有日志
     */
    @Transactional
    public void deleteAll() {
        operationLogRepository.deleteAll();
    }

    /**
     * 批量删除N天前的日志
     * @param days 天数
     * @return 删除的记录数
     */
    @Transactional
    public int deleteLogsBeforeDays(int days) {
        LocalDateTime beforeDate = LocalDateTime.now().minusDays(days);
        log.info("开始删除 {} 天前的操作日志，截止日期: {}", days, beforeDate);
        int deletedCount = operationLogRepository.deleteByCreateTimeBefore(beforeDate);
        log.info("成功删除 {} 条操作日志", deletedCount);
        return deletedCount;
    }
}
