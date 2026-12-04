package com.laughing.es.tool.repository;

import com.laughing.es.tool.domain.entity.IndexTemplate;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * 索引模板Repository
 */
@Repository
public interface IndexTemplateRepository extends JpaRepository<IndexTemplate, Long> {

    /**
     * 根据名称模糊查询
     */
    List<IndexTemplate> findByNameContaining(String name);

    /**
     * 检查名称是否存在
     */
    boolean existsByName(String name);

    List<IndexTemplate> findByGroupId(Long groupId);

    List<IndexTemplate> findByNameContainingAndGroupId(String name, Long groupId);

    List<IndexTemplate> findByGroupIdIsNull();

    List<IndexTemplate> findByNameContainingAndGroupIdIsNull(String name);

    @Modifying
    @Query("update IndexTemplate template set template.groupId = null where template.groupId = :groupId")
    void clearGroupIdByGroupId(@Param("groupId") Long groupId);
}
