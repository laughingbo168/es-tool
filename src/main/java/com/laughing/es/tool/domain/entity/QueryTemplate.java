package com.laughing.es.tool.domain.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import lombok.Builder;

import java.time.LocalDateTime;

/**
 * 查询模板实体
 */
@Data
@Entity
@Table(name = "query_template")
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class QueryTemplate {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * 模板名称
     */
    @Column(nullable = false, length = 100)
    private String name;

    /**
     * 模板描述
     */
    @Column(length = 500)
    private String description;

    /**
     * DSL模板内容
     */
    @Column(columnDefinition = "TEXT", nullable = false)
    private String dsl;

    /**
     * 分类: common/logs/monitor/user
     */
    @Column(length = 20)
    private String category;

    /**
     * 标签，逗号分隔
     */
    @Column(length = 200)
    private String tags;

    @Column(name = "create_time", updatable = false)
    private LocalDateTime createTime;

    @PrePersist
    protected void onCreate() {
        createTime = LocalDateTime.now();
    }
}