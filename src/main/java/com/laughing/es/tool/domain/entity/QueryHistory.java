package com.laughing.es.tool.domain.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import lombok.Builder;

import java.time.LocalDateTime;

/**
 * 查询历史记录实体
 */
@Data
@Entity
@Table(name = "query_history", indexes = {
    @Index(name = "idx_server_id", columnList = "server_id"),
    @Index(name = "idx_create_time", columnList = "create_time")
})
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class QueryHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * 服务器ID
     */
    @Column(name = "server_id", nullable = false)
    private Long serverId;

    /**
     * 服务器名称(冗余便于展示)
     */
    @Column(name = "server_name", length = 100)
    private String serverName;

    /**
     * 索引名称
     */
    @Column(name = "index_name", length = 200)
    private String indexName;

    /**
     * DSL查询语句
     */
    @Column(columnDefinition = "TEXT")
    private String dsl;

    /**
     * 执行耗时(ms)
     */
    private Integer duration;

    /**
     * 命中数
     */
    private Long totalHits;

    /**
     * 操作人
     */
    @Column(name = "create_user", length = 50)
    private String createUser;

    @Column(name = "create_time", updatable = false)
    private LocalDateTime createTime;

    @PrePersist
    protected void onCreate() {
        createTime = LocalDateTime.now();
    }
}