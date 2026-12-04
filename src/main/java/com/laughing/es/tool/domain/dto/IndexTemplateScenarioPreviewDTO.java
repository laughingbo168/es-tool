package com.laughing.es.tool.domain.dto;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
public class IndexTemplateScenarioPreviewDTO {
    private List<TemplatePreview> templates = new ArrayList<>();
    private int totalIndices;
    private int totalAliases;

    @Data
    public static class TemplatePreview {
        private Long templateId;
        private String templateName;
        private String indexType;
        private IndexCreatePreviewDTO preview;
    }
}
