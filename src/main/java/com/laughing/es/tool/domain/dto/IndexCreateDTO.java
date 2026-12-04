package com.laughing.es.tool.domain.dto;

import lombok.Data;

/**
 * 索引创建请求DTO
 */
@Data
public class IndexCreateDTO {

    /**
     * 模板ID
     */
    private Long templateId;

    /**
     * ES服务器ID
     */
    private Long serverId;

    /**
     * 索引名称
     */
    private String indexName;

    /**
     * 索引类型：array/one/num/month
     */
    private String indexType;

    /**
     * 索引前缀
     */
    private String indexPrefix;

    /**
     * 开始日期（YYYYMMDD格式）
     */
    private String startDate;

    /**
     * 结束日期（YYYYMMDD格式）
     */
    private String endDate;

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
     * Mapping JSON（包含 settings 和 mappings）
     */
    private String mappingJson;

    /**
     * 模板名称（用于日志记录）
     */
    private String templateName;
}
