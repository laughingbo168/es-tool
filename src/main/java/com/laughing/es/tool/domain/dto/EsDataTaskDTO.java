package com.laughing.es.tool.domain.dto;

import lombok.Builder;
import lombok.Data;

/** 面向任务中心的安全任务视图，不返回请求原文。 */
@Data
@Builder
public class EsDataTaskDTO {
    private Long id;
    private String type;
    private String status;
    private Long serverId;
    private String indexName;
    private String format;
    private Integer progressPercent;
    private Long totalCount;
    private Long successCount;
    private Long failedCount;
    private String errorMessage;
    private String resultFileName;
    private boolean downloadable;
    private String createTime;
    private String startTime;
    private String finishTime;
}
