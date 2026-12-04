package com.laughing.es.tool.domain.dto;

import lombok.Data;

/**
 * 索引模板DTO
 */
@Data
public class IndexTemplateDTO {

    private Long id;

    /**
     * 模板名称（显示用）
     */
    private String name;

    /**
     * 描述
     */
    private String description;

    /** 所属模板组；为空表示未分组 */
    private Long groupId;

    /**
     * 索引名称
     */
    private String indexName;

    /**
     * 索引类型：array/one/num/month
     * array: 日期数组索引
     * one: 单索引
     * num: 切片索引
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
    private String mappingJson;

    private String createTime;

    private String updateTime;
}
