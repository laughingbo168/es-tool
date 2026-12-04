package com.laughing.es.tool.domain.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import lombok.Builder;

import java.time.LocalDateTime;

/**
 * ES服务器配置实体
 */
@Data
@Entity
@Table(name = "es_server")
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EsServer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * 服务器名称
     */
    @Column(nullable = false, length = 100)
    private String name;

    /**
     * 节点地址，多个用逗号分隔
     */
    @Column(name = "host_list", nullable = false, length = 500)
    private String hostList;

    /**
     * 集群名称
     */
    @Column(name = "cluster_name", length = 200)
    private String clusterName;

    /**
     * 协议: http / https
     */
    @Column(length = 10)
    @Builder.Default
    private String scheme = "http";

    /**
     * ES版本
     */
    @Column(length = 20)
    private String version;

    /**
     * 引擎类型: elasticsearch / opensearch
     * 用于区分ES和OpenSearch集群
     */
    @Column(name = "engine_type", length = 20)
    @Builder.Default
    private String engineType = "elasticsearch";

    /**
     * 认证用户名
     */
    @Column(length = 100)
    private String username;

    /**
     * 认证密码(加密存储)
     */
    @Column(length = 500)
    private String password;

    /**
     * 描述
     */
    @Column(length = 500)
    private String description;

    /**
     * 状态: online / offline
     */
    @Column(length = 20)
    @Builder.Default
    private String status = "offline";

    @Column(name = "last_check_time")
    private LocalDateTime lastCheckTime;

    @Column(name = "last_error", length = 1000)
    private String lastError;

    @Column(name = "create_time", updatable = false)
    private LocalDateTime createTime;

    @Column(name = "update_time")
    private LocalDateTime updateTime;

    @PrePersist
    protected void onCreate() {
        createTime = LocalDateTime.now();
        updateTime = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updateTime = LocalDateTime.now();
    }
}
