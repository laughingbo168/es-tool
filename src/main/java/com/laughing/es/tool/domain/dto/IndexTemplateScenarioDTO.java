package com.laughing.es.tool.domain.dto;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
public class IndexTemplateScenarioDTO {
    private Long id;
    private String name;
    private String description;
    private String status;
    /** 有序模板 ID，保存时唯一必填。 */
    private List<Long> templateIds = new ArrayList<>();
    /** 查询时回显的模板摘要。 */
    private List<IndexTemplateDTO> templates = new ArrayList<>();
    private String createTime;
    private String updateTime;
}
