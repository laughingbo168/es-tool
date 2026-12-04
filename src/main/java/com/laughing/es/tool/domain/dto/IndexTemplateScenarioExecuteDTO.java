package com.laughing.es.tool.domain.dto;

import lombok.Data;

@Data
public class IndexTemplateScenarioExecuteDTO {
    private Long serverId;
    private String indexPrefix;
    /** yyyyMMdd */
    private String startDate;
    /** yyyyMMdd */
    private String endDate;
}
