package com.laughing.es.tool.repository;

import com.laughing.es.tool.domain.entity.IndexTemplateScenario;
import org.springframework.data.jpa.repository.JpaRepository;

public interface IndexTemplateScenarioRepository extends JpaRepository<IndexTemplateScenario, Long> {
    boolean existsByCode(String code);
    boolean existsByCodeAndIdNot(String code, Long id);
}
