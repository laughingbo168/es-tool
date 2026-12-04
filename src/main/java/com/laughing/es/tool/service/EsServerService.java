package com.laughing.es.tool.service;

import com.laughing.es.tool.adapter.UnifiedSearchAdapter;
import com.laughing.es.tool.domain.dto.ConnectionTestResultDTO;
import com.laughing.es.tool.domain.entity.EsServer;
import com.laughing.es.tool.repository.EsServerRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.time.LocalDateTime;

/**
 * ES服务器服务
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class EsServerService {

    private final EsServerRepository esServerRepository;
    private final UnifiedSearchAdapter searchAdapter;

    /**
     * 获取所有服务器
     */
    public List<EsServer> findAll() {
        return esServerRepository.findAll();
    }

    /**
     * 根据ID获取服务器
     */
    public Optional<EsServer> findById(Long id) {
        return esServerRepository.findById(id);
    }

    /**
     * 创建服务器
     */
    @Transactional
    public EsServer create(EsServer server) {
        server.setStatus("offline");
        return esServerRepository.save(server);
    }

    /**
     * 更新服务器
     */
    @Transactional
    public EsServer update(Long id, EsServer server) {
        EsServer existing = esServerRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("服务器不存在: " + id));
        existing.setName(server.getName());
        existing.setHostList(server.getHostList());
        existing.setClusterName(server.getClusterName());
        existing.setScheme(server.getScheme());
        existing.setVersion(server.getVersion());
        existing.setUsername(server.getUsername());
        existing.setPassword(server.getPassword());
        existing.setDescription(server.getDescription());
        return esServerRepository.save(existing);
    }

    /**
     * 删除服务器
     */
    @Transactional
    public void delete(Long id) {
        esServerRepository.deleteById(id);
    }

    /**
     * 测试连接
     */
    @Transactional
    public ConnectionTestResultDTO testConnection(Long id) {
        EsServer server = esServerRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("服务器不存在: " + id));
        ConnectionTestResultDTO result = searchAdapter.testConnections(server);
        server.setStatus(result.isSuccess() ? "online" : "offline");
        server.setLastCheckTime(LocalDateTime.now());
        server.setLastError(result.isSuccess() ? null : result.getMessage());
        if (result.getClusterName() != null) {
            server.setClusterName(result.getClusterName());
        }
        if (result.getVersion() != null) {
            server.setVersion(result.getVersion());
        }
        esServerRepository.save(server);
        return result;
    }

    /**
     * 根据名称模糊查询
     */
    public List<EsServer> searchByName(String name) {
        return esServerRepository.findByNameContainingIgnoreCase(name);
    }
}
