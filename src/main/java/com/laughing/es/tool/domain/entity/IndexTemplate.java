package com.laughing.es.tool.domain.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

/**
 * 索引模板实体
 */
@Data
@Entity
@Table(name = "index_template")
public class IndexTemplate {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    private String description;

    /** 所属模板组；为空表示未分组 */
    @Column(name = "group_id")
    private Long groupId;

    /**
     * 索引名称
     */
    private String indexName;

    /**
     * 索引类型：array/one/num/month
     */
    private String indexType;

    /**
     * 日期间隔（天）
     */
    private Integer dateInterval;

    /**
     * 切片起始
     */
    private Integer sliceStart;

    /**
     * 切片结束
     */
    private Integer sliceEnd;

    /**
     * 读别名前缀
     */
    private String prefixForRead;

    /**
     * 写别名前缀
     */
    private String prefixForWrite;

    /**
     * 创建别名模式：read, write
     * 可多选，用逗号分隔
     */
    private String aliasMode;

    /**
     * 完整的 mapping JSON（包含 settings 和 mappings）
     */
    @Column(columnDefinition = "TEXT")
    private String mappingJson;

    private LocalDateTime createTime;

    private LocalDateTime updateTime;
}
