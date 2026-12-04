package com.laughing.es.tool.domain.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import lombok.Builder;

import java.time.LocalDateTime;

/**
 * 索引创建日志实体
 */
@Data
@Entity
@Table(name = "index_create_log", indexes = {
    @Index(name = "idx_log_create_time", columnList = "create_time"),
    @Index(name = "idx_log_server_id", columnList = "server_id")
})
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class IndexCreateLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * 服务器ID
     */
    @Column(name = "server_id", nullable = false)
    private Long serverId;

    /**
     * 服务器名称
     */
    @Column(name = "server_name", length = 100)
    private String serverName;

    /**
     * 模板ID
     */
    @Column(name = "template_id")
    private Long templateId;

    /**
     * 模板名称
     */
    @Column(name = "template_name", length = 100)
    private String templateName;

    @Column(name = "batch_id", length = 64)
    private String batchId;

    @Column(name = "scenario_id")
    private Long scenarioId;

    @Column(name = "scenario_name", length = 100)
    private String scenarioName;

    @Column(name = "scenario_snapshot", columnDefinition = "TEXT")
    private String scenarioSnapshot;

    /**
     * 索引类型：array/one/num
     */
    @Column(name = "index_type", length = 20)
    private String indexType;

    /**
     * 索引名称（包含前缀）
     */
    @Column(name = "index_name", length = 200)
    private String indexName;

    /**
     * 创建的索引列表（JSON格式）
     */
    @Column(name = "indices", columnDefinition = "TEXT")
    private String indices;

    /**
     * 创建的别名列表（JSON格式）
     */
    @Column(name = "aliases", columnDefinition = "TEXT")
    private String aliases;

    /** 每项创建和回滚操作的结构化执行明细（JSON）。 */
    @Column(name = "operation_details", columnDefinition = "TEXT")
    private String operationDetails;

    /**
     * 状态：success/failed
     */
    @Column(length = 20)
    private String status;

    /** 总操作数（索引和别名）。 */
    @Column(name = "total_operations")
    private Integer totalOperations;

    /** 已完成操作数。 */
    @Column(name = "completed_operations")
    private Integer completedOperations;

    /** 当前正在执行或最后一次执行的操作。 */
    @Column(name = "current_operation", length = 500)
    private String currentOperation;

    /** 回滚状态：rollback_running/rolled_back/rollback_partial/rollback_failed。 */
    @Column(name = "rollback_status", length = 32)
    private String rollbackStatus;

    @Column(name = "rollback_total_operations")
    private Integer rollbackTotalOperations;

    @Column(name = "rollback_completed_operations")
    private Integer rollbackCompletedOperations;

    @Column(name = "rollback_error_message", columnDefinition = "TEXT")
    private String rollbackErrorMessage;

    /**
     * 错误信息
     */
    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;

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
