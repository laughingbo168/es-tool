import React, { useState } from 'react'
import { Card, Row, Col, Button, message, Typography, Badge } from 'antd'
import { CopyOutlined, SearchOutlined, FilterOutlined, DashboardOutlined, SortAscendingOutlined, MergeOutlined, ThunderboltOutlined, AimOutlined } from '@ant-design/icons'
import Editor from '@monaco-editor/react'

const { Paragraph } = Typography

const dslExamples = {
  // ========== 查询(Query) ==========
  query: [
    {
      title: 'match_all - 匹配所有',
      desc: '返回索引中的所有文档',
      dsl: `{
  "query": {
    "match_all": {}
  }
}`,
      descCn: '最基础的查询，不做任何过滤，返回所有文档',
    },
    {
      title: 'match - 文本匹配',
      desc: '对字段进行全文搜索，会分词',
      dsl: `{
  "query": {
    "match": {
      "title": "elasticsearch tutorial"
    }
  }
}`,
      descCn: '对title字段进行分词匹配，只要包含任意一个词即可',
    },
    {
      title: 'match_phrase - 短语匹配',
      desc: '精确匹配短语顺序',
      dsl: `{
  "query": {
    "match_phrase": {
      "title": "elasticsearch tutorial"
    }
  }
}`,
      descCn: '必须完全匹配短语，词项顺序和位置都相同',
    },
    {
      title: 'multi_match - 多字段匹配',
      desc: '在多个字段中进行全文搜索',
      dsl: `{
  "query": {
    "multi_match": {
      "query": "elasticsearch",
      "fields": ["title", "content", "description"]
    }
  }
}`,
      descCn: '在多个字段中同时搜索，可用^控制权重',
    },
    {
      title: 'term - 精确值查询',
      desc: '用于精确匹配不分词的字段',
      dsl: `{
  "query": {
    "term": {
      "status": "active"
    }
  }
}`,
      descCn: '精确匹配status字段值为"active"的文档',
    },
    {
      title: 'terms - 多值精确匹配',
      desc: '匹配字段值在列表中的文档',
      dsl: `{
  "query": {
    "terms": {
      "status": ["active", "pending", "draft"]
    }
  }
}`,
      descCn: '匹配status字段值为列表中任意一个的文档',
    },
    {
      title: 'range - 范围查询',
      desc: '数值或日期字段的范围查询',
      dsl: `{
  "query": {
    "range": {
      "age": {
        "gte": 18,
        "lte": 65
      },
      "createTime": {
        "gte": "2024-01-01",
        "lte": "now"
      }
    }
  }
}`,
      descCn: '支持 gt/gte/lt/lte，数值和日期都适用',
    },
    {
      title: 'exists - 字段存在',
      desc: '查询指定字段存在的文档',
      dsl: `{
  "query": {
    "exists": {
      "field": "title"
    }
  }
}`,
      descCn: '过滤出title字段存在的文档（不为null且不为空数组）',
    },
    {
      title: 'ids - ID查询',
      desc: '根据文档ID查询',
      dsl: `{
  "query": {
    "ids": {
      "values": ["1", "2", "3"]
    }
  }
}`,
      descCn: '根据文档ID列表查询，支持字符串或数值类型ID',
    },
    {
      title: 'prefix - 前缀匹配',
      desc: '匹配字段值以指定前缀开头的文档',
      dsl: `{
  "query": {
    "prefix": {
      "code": "ABC"
    }
  }
}`,
      descCn: '匹配code字段以"ABC"开头的文档，常用于自动补全',
    },
    {
      title: 'wildcard - 通配符查询',
      desc: '支持通配符的模糊匹配',
      dsl: `{
  "query": {
    "wildcard": {
      "code": "ABC*"
    }
  }
}`,
      descCn: '*匹配任意字符，?匹配单个字符，注意性能问题',
    },
    {
      title: 'regexp - 正则表达式查询',
      desc: '使用正则表达式匹配',
      dsl: `{
  "query": {
    "regexp": {
      "code": "ABC[0-9]+"
    }
  }
}`,
      descCn: '支持正则表达式，性能较差，避免在大数据量场景使用',
    },
  ],

  // ========== Bool组合查询 ==========
  bool: [
    {
      title: 'bool - must多条件AND',
      desc: '所有条件都必须匹配（计分）',
      dsl: `{
  "query": {
    "bool": {
      "must": [
        { "match": { "title": "elasticsearch" } },
        { "term": { "status": "published" } }
      ]
    }
  }
}`,
      descCn: '同时满足多个条件，类似于AND，匹配结果会计算相关性分数',
    },
    {
      title: 'bool - should多条件OR',
      desc: '满足任一条件即可（可设最小匹配数）',
      dsl: `{
  "query": {
    "bool": {
      "should": [
        { "match": { "title": "elasticsearch" } },
        { "match": { "content": "search" } }
      ],
      "minimum_should_match": 1
    }
  }
}`,
      descCn: '类似于OR，minimum_should_match控制至少匹配几个',
    },
    {
      title: 'bool - must_not排除',
      desc: '所有条件都不能匹配',
      dsl: `{
  "query": {
    "bool": {
      "must_not": [
        { "term": { "status": "deleted" } },
        { "term": { "type": "draft" } }
      ]
    }
  }
}`,
      descCn: '排除满足条件的文档，不计分',
    },
    {
      title: 'bool - filter过滤',
      desc: '条件必须匹配但不计分（性能更好）',
      dsl: `{
  "query": {
    "bool": {
      "must": [
        { "match": { "title": "elasticsearch" } }
      ],
      "filter": [
        { "term": { "status": "published" } },
        { "range": { "publishDate": { "gte": "2024-01-01" } } }
      ]
    }
  }
}`,
      descCn: 'filter与must类似，但不计算相关性分数，ES会缓存结果性能更好',
    },
    {
      title: 'bool - 组合使用',
      desc: '综合使用must/should/filter/must_not',
      dsl: `{
  "query": {
    "bool": {
      "must": [
        { "match": { "title": "elasticsearch" } }
      ],
      "should": [
        { "match": { "content": "tutorial" } },
        { "match": { "tags": "beginner" } }
      ],
      "filter": [
        { "term": { "status": "published" } }
      ],
      "must_not": [
        { "term": { "isDeleted": true } }
      ],
      "minimum_should_match": 1
    }
  }
}`,
      descCn: '复杂查询组合，注意各子句的生效条件和性能影响',
    },
  ],

  // ========== 高级查询 ==========
  advanced: [
    {
      title: 'constant_score - 固定分数',
      desc: '所有匹配文档获得相同分数',
      dsl: `{
  "query": {
    "constant_score": {
      "filter": {
        "term": { "status": "active" }
      },
      "boost": 1.5
    }
  }
}`,
      descCn: 'filter查询获得固定分数，常用于性能优化',
    },
    {
      title: 'dis_max - 最佳匹配',
      desc: '返回得分最高的子查询结果',
      dsl: `{
  "query": {
    "dis_max": {
      "queries": [
        { "match": { "title": "elasticsearch" } },
        { "match": { "content": "elasticsearch" } }
      ],
      "tie_breaker": 0.3
    }
  }
}`,
      descCn: '返回得分最高的匹配，tie_breaker控制其他匹配的权重',
    },
    {
      title: 'boosting - 提升/降级',
      desc: '正向提升或负向降级匹配结果',
      dsl: `{
  "query": {
    "boosting": {
      "positive": {
        "match": { "title": "elasticsearch" }
      },
      "negative": {
        "match": { "title": "old" }
      },
      "negative_boost": 0.5
    }
  }
}`,
      descCn: '正向匹配提升分数，负向匹配降低分数',
    },
    {
      title: 'nested - 嵌套对象查询',
      desc: '查询nested类型字段内的数据',
      dsl: `{
  "query": {
    "nested": {
      "path": "comments",
      "query": {
        "bool": {
          "must": [
            { "match": { "comments.author": "john" } },
            { "range": { "comments.likes": { "gte": 10 } } }
          ]
        }
      }
    }
  }
}`,
      descCn: 'nested类型字段的查询，必须用nested包装',
    },
    {
      title: 'function_score - 函数评分',
      desc: '使用函数修改相关性得分',
      dsl: `{
  "query": {
    "function_score": {
      "query": { "match": { "content": "elasticsearch" } },
      "functions": [
        {
          "field_value_factor": {
            "field": "views",
            "factor": 1.2,
            "modifier": "sqrt"
          }
        },
        {
          "filter": { "term": { "featured": true } },
          "weight": 2
        }
      ]
    }
  }
}`,
      descCn: '使用字段值、距离、脚本等函数影响最终得分',
    },
  ],

  // ========== 聚合(Aggregation) ==========
  agg: [
    {
      title: 'terms - 词项聚合',
      desc: '按字段值分组统计',
      dsl: `{
  "aggs": {
    "status_counts": {
      "terms": {
        "field": "status",
        "size": 10
      }
    }
  },
  "size": 0
}`,
      descCn: '统计status字段各值的文档数量，size限制返回前10个',
    },
    {
      title: 'date_histogram - 日期直方图',
      desc: '按时间区间分组聚合',
      dsl: `{
  "aggs": {
    "sales_over_time": {
      "date_histogram": {
        "field": "date",
        "calendar_interval": "month",
        "format": "yyyy-MM"
      }
    }
  }
}`,
      descCn: '按月统计，calendar_interval支持minute/hour/day/week/month/quarter/year',
    },
    {
      title: 'histogram - 数值直方图',
      desc: '按数值区间分组聚合',
      dsl: `{
  "aggs": {
    "prices": {
      "histogram": {
        "field": "price",
        "interval": 50
      }
    }
  }
}`,
      descCn: '按50为区间统计价格分布',
    },
    {
      title: 'avg - 平均值聚合',
      desc: '计算字段平均值',
      dsl: `{
  "aggs": {
    "avg_price": {
      "avg": {
        "field": "price"
      }
    }
  }
}`,
      descCn: '计算price字段的平均值',
    },
    {
      title: 'sum - 求和聚合',
      desc: '计算字段总和',
      dsl: `{
  "aggs": {
    "total_sales": {
      "sum": {
        "field": "sales"
      }
    }
  }
}`,
      descCn: '计算sales字段的总和',
    },
    {
      title: 'min/max - 最小/最大值',
      desc: '获取字段的最小或最大值',
      dsl: `{
  "aggs": {
    "min_price": { "min": { "field": "price" } },
    "max_price": { "max": { "field": "price" } }
  }
}`,
      descCn: '同时获取最小值和最大值',
    },
    {
      title: 'stats - 统计聚合',
      desc: '一次性获取多个统计值',
      dsl: `{
  "aggs": {
    "price_stats": {
      "stats": {
        "field": "price"
      }
    }
  }
}`,
      descCn: '返回count/sum/avg/min/max五个统计值',
    },
    {
      title: 'cardinality - 去重计数',
      desc: '计算字段唯一值数量',
      dsl: `{
  "aggs": {
    "unique_users": {
      "cardinality": {
        "field": "userId"
      }
    }
  }
}`,
      descCn: '统计userId字段的唯一值数量（近似值）',
    },
    {
      title: 'percentiles - 百分位数',
      desc: '计算字段值的百分位数',
      dsl: `{
  "aggs": {
    "load_time_percentiles": {
      "percentiles": {
        "field": "loadTime",
        "percents": [50, 90, 99]
      }
    }
  }
}`,
      descCn: '计算加载时间的50%、90%、99%百分位数',
    },
    {
      title: 'nested - 嵌套聚合',
      desc: '对nested字段进行聚合',
      dsl: `{
  "aggs": {
    "comments": {
      "nested": {
        "path": "comments"
      },
      "aggs": {
        "avg_likes": {
          "avg": { "field": "comments.likes" }
        }
      }
    }
  }
}`,
      descCn: '对nested类型字段进行嵌套聚合查询',
    },
    {
      title: 'filter - 过滤器聚合',
      desc: '按条件分组统计',
      dsl: `{
  "aggs": {
    "filtered": {
      "filter": { "range": { "price": { "gte": 100 } } },
      "aggs": {
        "avg_price": { "avg": { "field": "price" } }
      }
    }
  }
}`,
      descCn: '先过滤再聚合，类似SQL的WHERE + GROUP BY',
    },
    {
      title: '子聚合 - 多层嵌套',
      desc: '在聚合内再嵌套聚合',
      dsl: `{
  "aggs": {
    "by_category": {
      "terms": { "field": "category", "size": 10 },
      "aggs": {
        "avg_price": { "avg": { "field": "price" } },
        "by_status": {
          "terms": { "field": "status", "size": 5 }
        }
      }
    }
  }
}`,
      descCn: '多层嵌套实现复杂分析需求',
    },
  ],

  // ========== 排序(Sort) ==========
  sort: [
    {
      title: '基础排序',
      desc: '按字段升序或降序排序',
      dsl: `{
  "sort": [
    { "createTime": "desc" },
    { "_score": "desc" }
  ]
}`,
      descCn: '先按创建时间降序，再按相关性分数降序',
    },
    {
      title: '多级排序',
      desc: '按多个字段依次排序',
      dsl: `{
  "sort": [
    { "category": "asc" },
    { "price": "asc" },
    { "_score": "desc" }
  ]
}`,
      descCn: '先按分类，再按价格，最后按评分排序',
    },
    {
      title: '字段缺失时排序',
      desc: '处理字段不存在的情况',
      dsl: `{
  "sort": [
    {
      "price": {
        "order": "asc",
        "missing": "_last"
      }
    }
  ]
}`,
      descCn: '缺失字段排到最后(_last)或最前(_first)',
    },
    {
      title: '按嵌套字段排序',
      desc: '对nested类型字段进行排序',
      dsl: `{
  "sort": [
    {
      "comments.likes": {
        "order": "desc",
        "mode": "max",
        "nested": {
          "path": "comments"
        }
      }
    }
  ]
}`,
      descCn: 'mode可选min/max/avg/sum处理嵌套数组',
    },
    {
      title: '使用脚本排序',
      desc: '使用自定义脚本计算排序值',
      dsl: `{
  "sort": {
    "_script": {
      "type": "number",
      "script": {
        "source": "doc['price'].value * doc['discount'].value"
      },
      "order": "desc"
    }
  }
}`,
      descCn: '使用 Painless 脚本自定义排序逻辑',
    },
  ],
}

const categories = [
  { key: 'query', label: '查询(Query)', icon: <SearchOutlined /> },
  { key: 'bool', label: '组合(Bool)', icon: <MergeOutlined /> },
  { key: 'advanced', label: '高级(Advanced)', icon: <ThunderboltOutlined /> },
  { key: 'agg', label: '聚合(Aggregation)', icon: <DashboardOutlined /> },
  { key: 'sort', label: '排序(Sort)', icon: <SortAscendingOutlined /> },
]

export default function EsDslRef() {
  const [selectedCategory, setSelectedCategory] = useState('query')

  const handleCopy = (dsl) => {
    navigator.clipboard.writeText(dsl)
    message.success('已复制到剪贴板')
  }

  const currentExamples = dslExamples[selectedCategory] || []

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
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                {cat.icon}
                <span>{cat.label}</span>
                <Badge
                  count={dslExamples[cat.key]?.length || 0}
                  style={{ marginLeft: 'auto', backgroundColor: '#126bfb' }}
                />
              </div>
            ))}
          </Card>
        </Col>
        <Col span={20}>
          <Card title={`${categories.find((c) => c.key === selectedCategory)?.label} 示例`}>
            {currentExamples.map((example, idx) => (
              <Card
                key={idx}
                type="inner"
                title={example.title}
                style={{ marginBottom: 16 }}
                extra={
                  <Button
                    type="link"
                    size="small"
                    icon={<CopyOutlined />}
                    onClick={() => handleCopy(example.dsl)}
                  >
                    复制
                  </Button>
                }
              >
                <Paragraph type="secondary">{example.desc}</Paragraph>
                <Paragraph>{example.descCn}</Paragraph>
                <div style={{ height: 120, border: '1px solid #f0f0f0', borderRadius: 4 }}>
                  <Editor
                    height="100%"
                    defaultLanguage="json"
                    value={example.dsl}
                    theme="vs-light"
                    options={{
                      readOnly: true,
                      minimap: { enabled: false },
                      fontSize: 12,
                    }}
                  />
                </div>
              </Card>
            ))}
          </Card>
        </Col>
      </Row>
    </div>
  )
}