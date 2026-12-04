package com.laughing.es.tool.repository;

import com.laughing.es.tool.domain.entity.EsIndex;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * ES索引仓储
 */
@Repository
public interface EsIndexRepository extends JpaRepository<EsIndex, Long> {

    /**
     * 根据服务器ID查询索引列表
     */
    List<EsIndex> findByServerId(Long serverId);

    /**
     * 根据服务器ID和索引名称模糊查询
     */
    List<EsIndex> findByServerIdAndNameContainingIgnoreCase(Long serverId, String name);

    /**
     * 删除服务器下的所有索引
     */
    void deleteByServerId(Long serverId);

    /**
     * 根据服务器ID和索引名称删除
     */
    void deleteByServerIdAndName(Long serverId, String name);
}