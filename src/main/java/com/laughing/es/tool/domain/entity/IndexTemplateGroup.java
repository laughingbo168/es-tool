package com.laughing.es.tool.domain.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/** 索引模板的业务分组，仅用于组织与筛选模板。 */
@Data
@Entity
@Table(name = "index_template_group", uniqueConstraints = @UniqueConstraint(name = "uk_index_template_group_name", columnNames = "name"))
public class IndexTemplateGroup {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(length = 500)
    private String description;

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder = 0;

    @Column(nullable = false, length = 20)
    private String status = "enabled";

    private LocalDateTime createTime;

    private LocalDateTime updateTime;
}
