package com.laughing.es.tool.domain.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/** 多个既有索引模板的可执行组合。 */
@Data
@Entity
@Table(name = "index_template_scenario", uniqueConstraints = @UniqueConstraint(name = "uk_scenario_code", columnNames = "code"))
public class IndexTemplateScenario {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, length = 100)
    private String code;

    @Column(length = 500)
    private String description;

    /** enabled / disabled */
    @Column(nullable = false, length = 20)
    private String status = "enabled";

    @Column(name = "create_time", updatable = false)
    private LocalDateTime createTime;

    @Column(name = "update_time")
    private LocalDateTime updateTime;

    @PrePersist
    void onCreate() { createTime = updateTime = LocalDateTime.now(); }

    @PreUpdate
    void onUpdate() { updateTime = LocalDateTime.now(); }
}
