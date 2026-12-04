package com.laughing.es.tool.repository;

import com.laughing.es.tool.domain.entity.QueryTemplate;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * 查询模板Repository
 */
@Repository
public interface QueryTemplateRepository extends JpaRepository<QueryTemplate, Long> {

    /**
     * 根据分类查询
     */
    List<QueryTemplate> findByCategory(String category);

    /**
     * 根据分类查询并排序
     */
    List<QueryTemplate> findByCategoryOrderByCreateTimeDesc(String category);
}