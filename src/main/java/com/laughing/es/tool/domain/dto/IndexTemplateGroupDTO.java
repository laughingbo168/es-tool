package com.laughing.es.tool.domain.dto;

import lombok.Data;

/** 索引模板分组 DTO。 */
@Data
public class IndexTemplateGroupDTO {
    private Long id;
    private String name;
    private String description;
    private Integer sortOrder;
    private String status;
    private String createTime;
    private String updateTime;
}
