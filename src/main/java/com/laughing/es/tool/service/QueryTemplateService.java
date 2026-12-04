package com.laughing.es.tool.service;

import com.laughing.es.tool.domain.entity.QueryTemplate;
import com.laughing.es.tool.repository.QueryTemplateRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

/**
 * 查询模板服务
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class QueryTemplateService {

    private final QueryTemplateRepository queryTemplateRepository;

    /**
     * 获取所有模板
     */
    public List<QueryTemplate> findAll() {
        return queryTemplateRepository.findAll();
    }

    /**
     * 根据分类获取模板
     */
    public List<QueryTemplate> findByCategory(String category) {
        return queryTemplateRepository.findByCategoryOrderByCreateTimeDesc(category);
    }

    /**
     * 根据ID获取
     */
    public Optional<QueryTemplate> findById(Long id) {
        return queryTemplateRepository.findById(id);
    }

    /**
     * 创建模板
     */
    @Transactional
    public QueryTemplate create(QueryTemplate template) {
        return queryTemplateRepository.save(template);
    }

    /**
     * 更新模板
     */
    @Transactional
    public QueryTemplate update(Long id, QueryTemplate template) {
        QueryTemplate existing = queryTemplateRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("模板不存在: " + id));
        existing.setName(template.getName());
        existing.setDescription(template.getDescription());
        existing.setDsl(template.getDsl());
        existing.setCategory(template.getCategory());
        existing.setTags(template.getTags());
        return queryTemplateRepository.save(existing);
    }

    /**
     * 删除模板
     */
    @Transactional
    public void delete(Long id) {
        queryTemplateRepository.deleteById(id);
    }

    /**
     * 初始化默认模板
     */
    @Transactional
    public void initDefaultTemplates() {
        if (queryTemplateRepository.count() > 0) {
            return;
        }

        // 常用查询模板
        queryTemplateRepository.save(QueryTemplate.builder()
                .name("全量查询").description("查询索引所有文档").category("common")
                .dsl("{\"query\":{\"match_all\":{}},\"size\":100}")
                .tags("基础").build());

        queryTemplateRepository.save(QueryTemplate.builder()
                .name("分页查询").description("分页获取文档列表").category("common")
                .dsl("{\"query\":{\"match_all\":{}},\"from\":0,\"size\":20,\"sort\":[{\"@timestamp\":\"desc\"}]}")
                .tags("分页").build());

        queryTemplateRepository.save(QueryTemplate.builder()
                .name("按ID查询").description("根据文档ID获取").category("common")
                .dsl("{\"query\":{\"ids\":{\"values\":[\"doc_id_1\",\"doc_id_2\"]}}}")
                .tags("ID查询").build());

        queryTemplateRepository.save(QueryTemplate.builder()
                .name("去重查询").description("对字段值去重统计").category("common")
                .dsl("{\"aggs\":{\"unique_status\":{\"cardinality\":{\"field\":\"status\"}}},\"size\":0}")
                .tags("聚合").build());

        // 日志分析模板
        queryTemplateRepository.save(QueryTemplate.builder()
                .name("错误日志统计").description("统计错误级别日志").category("logs")
                .dsl("{\"query\":{\"term\":{\"level\":\"ERROR\"}},\"aggs\":{\"by_hour\":{\"date_histogram\":{\"field\":\"@timestamp\",\"calendar_interval\":\"hour\"}}},\"size\":0}")
                .tags("聚合").build());

        queryTemplateRepository.save(QueryTemplate.builder()
                .name("最近N分钟日志").description("查询最近N分钟的日志").category("logs")
                .dsl("{\"query\":{\"range\":{\"@timestamp\":{\"gte\":\"now-15m\",\"lte\":\"now\"}}},\"sort\":[{\"@timestamp\":\"desc\"}]}")
                .tags("时间").build());

        queryTemplateRepository.save(QueryTemplate.builder()
                .name("日志关键词搜索").description("全文搜索日志内容").category("logs")
                .dsl("{\"query\":{\"multi_match\":{\"query\":\"error timeout\",\"fields\":[\"message\",\"stack_trace\"],\"type\":\"best_fields\"}},\"highlight\":{\"fields\":{\"message\":{}}}}")
                .tags("搜索").build());

        queryTemplateRepository.save(QueryTemplate.builder()
                .name("按IP统计访问").description("统计各IP访问量").category("logs")
                .dsl("{\"aggs\":{\"by_ip\":{\"terms\":{\"field\":\"client_ip\",\"size\":20}}},\"size\":0}")
                .tags("聚合").build());

        // 监控指标模板
        queryTemplateRepository.save(QueryTemplate.builder()
                .name("CPU峰值统计").description("按小时统计CPU使用率峰值").category("monitor")
                .dsl("{\"query\":{\"term\":{\"metric_type\":\"cpu\"}},\"aggs\":{\"max_cpu\":{\"avg\":{\"field\":\"value\"}},\"by_hour\":{\"date_histogram\":{\"field\":\"timestamp\",\"calendar_interval\":\"hour\"}}},\"size\":0}")
                .tags("指标").build());

        queryTemplateRepository.save(QueryTemplate.builder()
                .name("内存趋势").description("查看内存使用趋势").category("monitor")
                .dsl("{\"query\":{\"bool\":{\"must\":[{\"term\":{\"metric_type\":\"memory\"}},{\"range\":{\"timestamp\":{\"gte\":\"now-7d\"}}}]}},\"aggs\":{\"by_day\":{\"date_histogram\":{\"field\":\"timestamp\",\"calendar_interval\":\"day\"},\"aggs\":{\"avg_mem\":{\"avg\":{\"field\":\"value\"}}}}}}")
                .tags("趋势").build());

        queryTemplateRepository.save(QueryTemplate.builder()
                .name("异常阈值告警").description("查询超过阈值的数据").category("monitor")
                .dsl("{\"query\":{\"bool\":{\"must\":[{\"term\":{\"metric_type\":\"latency\"}},{\"range\":{\"value\":{\"gt\":1000}}}]}}}")
                .tags("告警").build());

        queryTemplateRepository.save(QueryTemplate.builder()
                .name("服务健康度").description("统计各服务健康状态").category("monitor")
                .dsl("{\"aggs\":{\"services\":{\"terms\":{\"field\":\"service_name\"},\"aggs\":{\"status_dist\":{\"terms\":{\"field\":\"status\"},\"size\":3}}}},\"size\":0}")
                .tags("健康").build());

        // 用户行为模板
        queryTemplateRepository.save(QueryTemplate.builder()
                .name("用户活跃度").description("统计用户活跃天数").category("user")
                .dsl("{\"query\":{\"bool\":{\"must\":[{\"term\":{\"event_type\":\"login\"}},{\"range\":{\"timestamp\":{\"gte\":\"now-30d\"}}}]}},\"aggs\":{\"users\":{\"terms\":{\"field\":\"user_id\",\"size\":100},\"aggs\":{\"active_days\":{\"cardinality\":{\"field\":\"date\"}}}}}}")
                .tags("活跃").build());

        queryTemplateRepository.save(QueryTemplate.builder()
                .name("热门页面").description("统计访问量最高的页面").category("user")
                .dsl("{\"query\":{\"term\":{\"event_type\":\"pageview\"}},\"aggs\":{\"pages\":{\"terms\":{\"field\":\"page_url\",\"size\":20}}},\"size\":0}")
                .tags("统计").build());

        queryTemplateRepository.save(QueryTemplate.builder()
                .name("用户路径").description("分析用户行为路径").category("user")
                .dsl("{\"query\":{\"term\":{\"event_type\":\"action\"}},\"sort\":[{\"timestamp\":\"asc\"}],\"collapse\":{\"field\":\"session_id\",\"inner_hits\":{\"name\":\"actions\",\"size\":10}}}}")
                .tags("路径").build());

        queryTemplateRepository.save(QueryTemplate.builder()
                .name("留存分析").description("计算用户留存率").category("user")
                .dsl("{\"query\":{\"bool\":{\"must\":[{\"term\":{\"event_type\":\"signup\"}},{\"range\":{\"timestamp\":{\"gte\":\"now-30d\"}}}]}},\"aggs\":{\"daily_signups\":{\"date_histogram\":{\"field\":\"timestamp\",\"calendar_interval\":\"day\"}}},\"size\":0}")
                .tags("留存").build());
    }
}