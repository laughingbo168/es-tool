package com.laughing.es.tool.repository;

import com.laughing.es.tool.domain.entity.EsServer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * ES服务器Repository
 */
@Repository
public interface EsServerRepository extends JpaRepository<EsServer, Long> {

    /**
     * 根据名称模糊查询
     */
    List<EsServer> findByNameContainingIgnoreCase(String name);

    /**
     * 根据状态查询
     */
    List<EsServer> findByStatus(String status);
}