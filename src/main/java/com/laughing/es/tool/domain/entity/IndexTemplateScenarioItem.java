package com.laughing.es.tool.domain.entity;

import jakarta.persistence.*;
import lombok.Data;

/** 场景内模板引用及执行顺序。 */
@Data
@Entity
@Table(name = "index_template_scenario_item", uniqueConstraints = @UniqueConstraint(name = "uk_scenario_template", columnNames = {"scenario_id", "template_id"}))
public class IndexTemplateScenarioItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "scenario_id", nullable = false)
    private Long scenarioId;

    @Column(name = "template_id", nullable = false)
    private Long templateId;

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder;
}
