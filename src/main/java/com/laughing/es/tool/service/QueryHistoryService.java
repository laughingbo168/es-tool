package com.laughing.es.tool.service;

import com.laughing.es.tool.domain.entity.QueryHistory;
import com.laughing.es.tool.repository.QueryHistoryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * 查询历史服务
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class QueryHistoryService {

    private final QueryHistoryRepository queryHistoryRepository;

    /**
     * 保存查询历史
     */
    @Transactional
    public QueryHistory save(QueryHistory history) {
        return queryHistoryRepository.save(history);
    }

    /**
     * 分页查询
     */
    public Page<QueryHistory> findPage(Long serverId, LocalDateTime startTime, LocalDateTime endTime,
                                       int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createTime"));

        if (serverId != null && startTime != null && endTime != null) {
            return queryHistoryRepository.findByServerIdAndCreateTimeBetweenOrderByCreateTimeDesc(
                    serverId, startTime, endTime, pageable);
        } else if (serverId != null) {
            return queryHistoryRepository.findByServerIdOrderByCreateTimeDesc(serverId, pageable);
        } else if (startTime != null && endTime != null) {
            return queryHistoryRepository.findByCreateTimeBetweenOrderByCreateTimeDesc(startTime, endTime, pageable);
        } else {
            return queryHistoryRepository.findAll(PageRequest.of(page, size,Sort.by(Sort.Direction.DESC, "createTime")));
        }
    }

    /**
     * 根据ID获取
     */
    public Optional<QueryHistory> findById(Long id) {
        return queryHistoryRepository.findById(id);
    }

    /**
     * 获取最新记录
     */
    public List<QueryHistory> findRecent() {
        return queryHistoryRepository.findTop10ByOrderByCreateTimeDesc();
    }

    /**
     * 删除记录
     */
    @Transactional
    public void delete(Long id) {
        queryHistoryRepository.deleteById(id);
    }

    /**
     * 删除指定日期之前的所有记录（包含当天）
     */
    @Transactional
    public void deleteBefore(String dateStr) {
        LocalDateTime before = LocalDateTime.parse(dateStr + "T23:59:59");
        queryHistoryRepository.deleteByCreateTimeBefore(before);
    }

    /**
     * 删除N天前的记录
     */
    @Transactional
    public void deleteBeforeDays(int days) {
        LocalDateTime before = LocalDateTime.now().minusDays(days);
        queryHistoryRepository.deleteByCreateTimeBefore(before);
    }
}