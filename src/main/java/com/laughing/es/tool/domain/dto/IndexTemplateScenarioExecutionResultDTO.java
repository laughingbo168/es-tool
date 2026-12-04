package com.laughing.es.tool.domain.dto;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
public class IndexTemplateScenarioExecutionResultDTO {
    private String batchId;
    private List<IndexCreateLogDTO> logs = new ArrayList<>();
}
