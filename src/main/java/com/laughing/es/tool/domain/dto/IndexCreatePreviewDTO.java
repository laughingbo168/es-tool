package com.laughing.es.tool.domain.dto;

import lombok.Data;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * 索引创建预览响应DTO
 */
@Data
public class IndexCreatePreviewDTO {

    /**
     * 生成的索引列表
     */
    private List<IndexPreview> indices;

    /**
     * 生成的别名列表
     */
    private List<AliasPreview> aliases;

    /**
     * 摘要信息
     */
    private Summary summary;

    public IndexCreatePreviewDTO() {
    }

    public IndexCreatePreviewDTO(List<IndexPreview> indices, List<AliasPreview> aliases, Summary summary) {
        this.indices = indices;
        this.aliases = aliases;
        this.summary = summary;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class IndexPreview {
        /**
         * 索引名称
         */
        private String name;

        /**
         * 索引类型：date/other/num
         */
        private String type;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class AliasPreview {
        /**
         * 索引名称
         */
        private String index;

        /**
         * 别名
         */
        private String alias;

        /**
         * 别名类型：read/write
         */
        private String type;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class Summary {
        /**
         * 总索引数
         */
        private int totalIndices;

        /**
         * 总别名数
         */
        private int totalAliases;

        /**
         * 索引名称
         */
        private String indexName;

        /**
         * 索引类型
         */
        private String indexType;

        /**
         * 描述
         */
        private String description;
    }
}