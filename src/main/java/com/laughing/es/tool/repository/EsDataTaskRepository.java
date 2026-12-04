package com.laughing.es.tool.repository;

import com.laughing.es.tool.domain.entity.EsDataTask;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EsDataTaskRepository extends JpaRepository<EsDataTask, Long> {
    Page<EsDataTask> findAllByOrderByCreateTimeDesc(Pageable pageable);
}
