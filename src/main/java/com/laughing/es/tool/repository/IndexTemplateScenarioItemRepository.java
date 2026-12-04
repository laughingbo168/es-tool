package com.laughing.es.tool.repository;

import com.laughing.es.tool.domain.entity.IndexTemplateScenarioItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface IndexTemplateScenarioItemRepository extends JpaRepository<IndexTemplateScenarioItem, Long> {
    List<IndexTemplateScenarioItem> findByScenarioIdOrderBySortOrderAsc(Long scenarioId);
    void deleteByScenarioId(Long scenarioId);
}
