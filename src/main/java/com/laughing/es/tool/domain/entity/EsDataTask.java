package com.laughing.es.tool.domain.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/** 持久化的数据导入、导出后台任务。 */
@Data
@Entity
@Table(name = "es_data_task", indexes = {
        @Index(name = "idx_data_task_create_time", columnList = "create_time"),
        @Index(name = "idx_data_task_status", columnList = "status"),
        @Index(name = "idx_data_task_server_id", columnList = "server_id")
})
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EsDataTask {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 16)
    private String type;

    @Column(nullable = false, length = 20)
    private String status;

    @Column(name = "server_id", nullable = false)
    private Long serverId;

    @Column(name = "index_name", nullable = false, length = 255)
    private String indexName;

    @Column(length = 16)
    private String format;

    @Column(name = "request_dsl", columnDefinition = "TEXT")
    private String requestDsl;

    @Column(name = "request_content", columnDefinition = "CLOB")
    private String requestContent;

    @Column(name = "request_options", columnDefinition = "TEXT")
    private String requestOptions;

    @Column(name = "progress_percent")
    private Integer progressPercent;

    @Column(name = "total_count")
    private Long totalCount;

    @Column(name = "success_count")
    private Long successCount;

    @Column(name = "failed_count")
    private Long failedCount;

    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;

    @Column(name = "result_file", length = 500)
    private String resultFile;

    @Column(name = "result_file_name", length = 255)
    private String resultFileName;

    @Column(name = "create_time", updatable = false)
    private LocalDateTime createTime;

    @Column(name = "start_time")
    private LocalDateTime startTime;

    @Column(name = "finish_time")
    private LocalDateTime finishTime;

    @PrePersist
    void onCreate() {
        createTime = LocalDateTime.now();
        if (progressPercent == null) progressPercent = 0;
        if (status == null) status = "pending";
    }
}
