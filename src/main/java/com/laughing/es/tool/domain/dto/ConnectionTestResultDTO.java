package com.laughing.es.tool.domain.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Data
@NoArgsConstructor
public class ConnectionTestResultDTO {
    private boolean success;
    private String message;
    private String clusterName;
    private String version;
    private List<NodeResult> nodes = new ArrayList<>();

    public ConnectionTestResultDTO(boolean success, String message) {
        this.success = success;
        this.message = message;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class NodeResult {
        private String endpoint;
        private boolean success;
        private long responseTimeMs;
        private String clusterName;
        private String version;
        private String errorMessage;
    }
}
