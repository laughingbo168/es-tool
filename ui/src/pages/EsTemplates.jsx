import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Card, Row, Col, Button, message, Badge, Tag, Typography } from 'antd'
import { CopyOutlined } from '@ant-design/icons'
import Editor from '@monaco-editor/react'
import { queryTemplateApi } from '../api'

const { Paragraph } = Typography

const defaultTemplates = {
  common: [
    { id: 1, name: '全量查询', description: '查询索引所有文档', dsl: '{"query":{"match_all":{}},"size":100}', tags: ['基础'] },
    { id: 2, name: '分页查询', description: '分页获取文档列表', dsl: '{"query":{"match_all":{}},"from":0,"size":20,"sort":[{"@timestamp":"desc"}]}', tags: ['分页'] },
    { id: 3, name: '按ID查询', description: '根据文档ID获取', dsl: '{"query":{"ids":{"values":["doc_id_1","doc_id_2"]}}}', tags: ['ID查询'] },
    { id: 4, name: '去重查询', description: '对字段值去重统计', dsl: '{"aggs":{"unique_status":{"cardinality":{"field":"status"}}},"size":0}', tags: ['聚合'] },
  ],
  logs: [
    { id: 5, name: '错误日志统计', description: '统计错误级别日志', dsl: '{"query":{"term":{"level":"ERROR"}},"aggs":{"by_hour":{"date_histogram":{"field":"@timestamp","calendar_interval":"hour"}}},"size":0}', tags: ['聚合'] },
    { id: 6, name: '最近N分钟日志', description: '查询最近N分钟的日志', dsl: '{"query":{"range":{"@timestamp":{"gte":"now-15m","lte":"now"}}},"sort":[{"@timestamp":"desc"}]}', tags: ['时间'] },
    { id: 7, name: '日志关键词搜索', description: '全文搜索日志内容', dsl: '{"query":{"multi_match":{"query":"error timeout","fields":["message","stack_trace"]}}}', tags: ['搜索'] },
    { id: 8, name: '按IP统计访问', description: '统计各IP访问量', dsl: '{"aggs":{"by_ip":{"terms":{"field":"client_ip","size":20}}},"size":0}', tags: ['聚合'] },
  ],
  monitor: [
    { id: 9, name: 'CPU峰值统计', description: '按小时统计CPU使用率峰值', dsl: '{"query":{"term":{"metric_type":"cpu"}},"aggs":{"by_hour":{"date_histogram":{"field":"timestamp","calendar_interval":"hour"}}},"size":0}', tags: ['指标'] },
    { id: 10, name: '内存趋势', description: '查看内存使用趋势', dsl: '{"query":{"range":{"timestamp":{"gte":"now-7d"}}},"aggs":{"by_day":{"date_histogram":{"field":"timestamp","calendar_interval":"day"}}}}', tags: ['趋势'] },
    { id: 11, name: '异常阈值告警', description: '查询超过阈值的数据', dsl: '{"query":{"range":{"value":{"gt":1000}}}}', tags: ['告警'] },
    { id: 12, name: '服务健康度', description: '统计各服务健康状态', dsl: '{"aggs":{"services":{"terms":{"field":"service_name"}}},"size":0}', tags: ['健康'] },
  ],
  user: [
    { id: 13, name: '用户活跃度', description: '统计用户活跃天数', dsl: '{"query":{"term":{"event_type":"login"}},"aggs":{"users":{"terms":{"field":"user_id","size":100}}}}', tags: ['活跃'] },
    { id: 14, name: '热门页面', description: '统计访问量最高的页面', dsl: '{"query":{"term":{"event_type":"pageview"}},"aggs":{"pages":{"terms":{"field":"page_url","size":20}}},"size":0}', tags: ['统计'] },
    { id: 15, name: '用户路径', description: '分析用户行为路径', dsl: '{"query":{"term":{"event_type":"action"}},"sort":[{"timestamp":"asc"}],"collapse":{"field":"session_id"}}', tags: ['路径'] },
    { id: 16, name: '留存分析', description: '计算用户留存率', dsl: '{"query":{"term":{"event_type":"signup"}},"aggs":{"daily_signups":{"date_histogram":{"field":"timestamp","calendar_interval":"day"}}},"size":0}', tags: ['留存'] },
  ],
}

const categories = [
  { key: 'common', label: '常用查询' },
  { key: 'logs', label: '日志分析' },
  { key: 'monitor', label: '监控指标' },
  { key: 'user', label: '用户行为' },
]

export default function EsTemplates() {
  const [selectedCategory, setSelectedCategory] = useState('common')

  // 从后端获取模板
  const { data: templatesData } = useQuery({
    queryKey: ['templates', selectedCategory],
    queryFn: () => queryTemplateApi.listByCategory(selectedCategory),
  })

  // 合并默认模板和后端模板
  const templates = templatesData?.data || defaultTemplates[selectedCategory] || []

  const handleUse = (template) => {
    navigator.clipboard.writeText(template.dsl)
    message.success(`已复制模板 "${template.name}" 到剪贴板`)
  }

  return (
    <div style={{ padding: 0 }}>
      <Row gutter={16}>
        <Col span={4}>
          <Card>
            {categories.map((cat) => (
              <div
                key={cat.key}
                onClick={() => setSelectedCategory(cat.key)}
                style={{
                  padding: '12px 16px',
                  cursor: 'pointer',
                  background: selectedCategory === cat.key ? '#e6f7ff' : 'transparent',
                  borderRadius: 4,
                  marginBottom: 8,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span>{cat.label}</span>
                <Badge
                  count={defaultTemplates[cat.key]?.length || 0}
                  style={{ backgroundColor: '#126bfb' }}
                />
              </div>
            ))}
          </Card>
        </Col>
        <Col span={20}>
          <Card title={`${categories.find((c) => c.key === selectedCategory)?.label} (${templates.length})`}>
            <Row gutter={[16, 16]}>
              {templates.map((template) => (
                <Col span={12} key={template.id || template.name}>
                  <Card type="inner" title={template.name}>
                    <Paragraph type="secondary">{template.description}</Paragraph>
                    <div style={{ marginBottom: 8 }}>
                      {(template.tags || []).map((tag) => (
                        <Tag key={tag} color="blue" style={{ marginRight: 4 }}>
                          {tag}
                        </Tag>
                      ))}
                    </div>
                    <div style={{ height: 100, border: '1px solid #f0f0f0', borderRadius: 4, marginBottom: 8 }}>
                      <Editor
                        height="100%"
                        defaultLanguage="json"
                        value={template.dsl}
                        theme="vs-light"
                        options={{
                          readOnly: true,
                          minimap: { enabled: false },
                          fontSize: 11,
                        }}
                      />
                    </div>
                    <Button
                      type="link"
                      size="small"
                      icon={<CopyOutlined />}
                      onClick={() => handleUse(template)}
                    >
                      使用
                    </Button>
                  </Card>
                </Col>
              ))}
            </Row>
          </Card>
        </Col>
      </Row>
    </div>
  )
}