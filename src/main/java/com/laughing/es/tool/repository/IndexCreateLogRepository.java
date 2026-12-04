package com.laughing.es.tool.repository;

import com.laughing.es.tool.domain.entity.IndexCreateLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * 索引创建日志Repository
 */
@Repository
public interface IndexCreateLogRepository extends JpaRepository<IndexCreateLog, Long> {

    /**
     * 根据服务器ID查询
     */
    Page<IndexCreateLog> findByServerIdOrderByCreateTimeDesc(Long serverId, Pageable pageable);

    /**
     * 查询最近创建日志
     */
    List<IndexCreateLog> findTop10ByOrderByCreateTimeDesc();

    /**
     * 根据状态查询
     */
    List<IndexCreateLog> findByStatusOrderByCreateTimeDesc(String status);

    Page<IndexCreateLog> findByScenarioIdOrderByCreateTimeDesc(Long scenarioId, Pageable pageable);

    Page<IndexCreateLog> findByBatchIdOrderByCreateTimeDesc(String batchId, Pageable pageable);
}
