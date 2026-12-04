package com.laughing.es.tool.repository;

import com.laughing.es.tool.domain.entity.IndexTemplateGroup;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface IndexTemplateGroupRepository extends JpaRepository<IndexTemplateGroup, Long> {
    boolean existsByName(String name);
    boolean existsByNameAndIdNot(String name, Long id);
    List<IndexTemplateGroup> findAllByOrderBySortOrderAscIdAsc();
}
