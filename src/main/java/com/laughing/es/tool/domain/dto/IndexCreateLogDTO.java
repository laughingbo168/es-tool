package com.laughing.es.tool.domain.dto;

import lombok.Data;

/**
 * 索引创建日志DTO
 */
@Data
public class IndexCreateLogDTO {

    private Long id;

    /**
     * 服务器ID
     */
    private Long serverId;

    /**
     * 服务器名称
     */
    private String serverName;

    /**
     * 模板ID
     */
    private Long templateId;

    /**
     * 模板名称
     */
    private String templateName;

    private String batchId;
    private Long scenarioId;
    private String scenarioName;
    private String scenarioSnapshot;

    /**
     * 索引类型：array/one/num
     */
    private String indexType;

    /**
     * 索引名称（包含前缀）
     */
    private String indexName;

    /**
     * 创建的索引列表
     */
    private String indices;

    /**
     * 创建的别名列表
     */
    private String aliases;

    /** 操作执行明细 JSON，仅由详情视图按需展示。 */
    private String operationDetails;

    /**
     * 状态：success/failed
     */
    private String status;

    private Integer totalOperations;

    private Integer completedOperations;

    private String currentOperation;

    private String rollbackStatus;

    private Integer rollbackTotalOperations;

    private Integer rollbackCompletedOperations;

    private String rollbackErrorMessage;

    /**
     * 错误信息
     */
    private String errorMessage;

    /**
     * 操作人
     */
    private String createUser;

    private String createTime;
}
