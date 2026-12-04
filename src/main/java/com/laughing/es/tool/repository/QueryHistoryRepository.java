package com.laughing.es.tool.repository;

import com.laughing.es.tool.domain.entity.QueryHistory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 查询历史Repository
 */
@Repository
public interface QueryHistoryRepository extends JpaRepository<QueryHistory, Long> {

    /**
     * 根据服务器ID查询
     */
    Page<QueryHistory> findByServerIdOrderByCreateTimeDesc(Long serverId, Pageable pageable);

    /**
     * 根据服务器ID和时间范围查询
     */
    Page<QueryHistory> findByServerIdAndCreateTimeBetweenOrderByCreateTimeDesc(
            Long serverId, LocalDateTime start, LocalDateTime end, Pageable pageable);

    /**
     * 根据时间范围查询
     */
    Page<QueryHistory> findByCreateTimeBetweenOrderByCreateTimeDesc(
            LocalDateTime start, LocalDateTime end, Pageable pageable);

    /**
     * 查询最近的N条记录
     */
    List<QueryHistory> findTop10ByOrderByCreateTimeDesc();

    /**
     * 删除指定时间之前的记录
     */
    void deleteByCreateTimeBefore(LocalDateTime before);
}