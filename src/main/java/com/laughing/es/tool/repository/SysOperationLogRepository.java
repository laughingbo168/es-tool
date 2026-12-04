package com.laughing.es.tool.repository;

import com.laughing.es.tool.domain.entity.SysOperationLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

/**
 * 操作日志Repository
 */
@Repository
public interface SysOperationLogRepository extends JpaRepository<SysOperationLog, Long>, JpaSpecificationExecutor<SysOperationLog> {

    /**
     * 根据用户名分页查询
     */
    Page<SysOperationLog> findByUsername(String username, Pageable pageable);

    /**
     * 根据模块分页查询
     */
    Page<SysOperationLog> findByModule(String module, Pageable pageable);

    /**
     * 根据操作类型分页查询
     */
    Page<SysOperationLog> findByOperationType(String operationType, Pageable pageable);

    /**
     * 删除指定日期之前的日志
     */
    @Modifying
    @Transactional
    @Query("DELETE FROM SysOperationLog o WHERE o.createTime < :beforeDate")
    int deleteByCreateTimeBefore(LocalDateTime beforeDate);
}
