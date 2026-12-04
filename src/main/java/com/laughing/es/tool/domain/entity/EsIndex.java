package com.laughing.es.tool.domain.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

/**
 * ES索引实体
 */
@Data
@Entity
@Table(name = "es_index_info")
public class EsIndex {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long serverId;

    private String name;

    private String status;

    private Long docCount;

    private String size;

    private Integer shards;

    private Integer replicas;

    private String alias;

    private LocalDateTime createTime;

    private LocalDateTime updateTime;
}