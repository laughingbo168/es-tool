package com.laughing.es.tool.domain.dto;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

/** 批量导入索引模板请求。 */
@Data
public class IndexTemplateBatchCreateDTO {
    private Long groupId;
    private String indexType;
    private Integer dateInterval;
    private String aliasMode;
    private List<Item> items = new ArrayList<>();

    @Data
    public static class Item {
        private String fileName;
        private String name;
        private String indexName;
        private String mappingJson;
    }
}
