package com.laughing.es.tool.service;

import com.laughing.es.tool.domain.entity.EsIndex;
import com.laughing.es.tool.repository.EsIndexRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * ES索引服务
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class EsIndexService {

    private final EsIndexRepository esIndexRepository;

    /**
     * 获取服务器的所有索引（从本地表）
     */
    public List<EsIndex> findByServerId(Long serverId) {
        return esIndexRepository.findByServerId(serverId);
    }

    /**
     * 根据服务器ID和索引名称模糊查询
     */
    public List<EsIndex> searchByName(Long serverId, String name) {
        if (name == null || name.isBlank()) {
            return esIndexRepository.findByServerId(serverId);
        }
        return esIndexRepository.findByServerIdAndNameContainingIgnoreCase(serverId, name);
    }

    /**
     * 刷新索引信息：先从ES获取最新数据，更新本地表
     */
    @Transactional
    public List<EsIndex> refreshIndices(Long serverId, List<Map<String, Object>> esIndices) {
        // 删除旧数据
        esIndexRepository.deleteByServerId(serverId);

        // 批量保存新数据
        LocalDateTime now = LocalDateTime.now();
        List<EsIndex> indices = esIndices.stream().map(data -> {
            EsIndex index = new EsIndex();
            index.setServerId(serverId);
            index.setName((String) data.get("name"));
            index.setStatus((String) data.get("status"));
            index.setDocCount(toLong(data.get("docCount")));
            index.setSize((String) data.get("size"));
            index.setShards(toInteger(data.get("shards")));
            index.setReplicas(toInteger(data.get("replicas")));
            index.setAlias((String) data.get("alias"));
            index.setCreateTime(toLocalDateTime(data.get("createTime")));
            index.setUpdateTime(now);
            return index;
        }).toList();

        return esIndexRepository.saveAll(indices);
    }

    private Long toLong(Object val) {
        if (val == null) return null;
        if (val instanceof Long) return (Long) val;
        if (val instanceof Number) return ((Number) val).longValue();
        try {
            return Long.parseLong(val.toString());
        } catch (Exception e) {
            return null;
        }
    }

    private Integer toInteger(Object val) {
        if (val == null) return null;
        if (val instanceof Integer) return (Integer) val;
        if (val instanceof Number) return ((Number) val).intValue();
        try {
            return Integer.parseInt(val.toString());
        } catch (Exception e) {
            return null;
        }
    }

    private LocalDateTime toLocalDateTime(Object val) {
        if (val == null) return null;
        if (val instanceof LocalDateTime) return (LocalDateTime) val;
        try {
            return LocalDateTime.parse(val.toString());
        } catch (Exception e) {
            return null;
        }
    }
}