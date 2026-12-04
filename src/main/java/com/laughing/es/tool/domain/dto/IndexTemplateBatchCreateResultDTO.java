package com.laughing.es.tool.domain.dto;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

/** 批量导入索引模板结果，保留每个文件的独立执行状态。 */
@Data
public class IndexTemplateBatchCreateResultDTO {
    private int successCount;
    private int failedCount;
    private List<ItemResult> items = new ArrayList<>();

    @Data
    public static class ItemResult {
        private String fileName;
        private String name;
        private Long templateId;
        private boolean success;
        private String errorMessage;
    }
}
