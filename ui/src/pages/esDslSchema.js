/**
 * Elasticsearch 8 DSL Complete Schema and Autocomplete
 * 基于官方文档: https://www.elastic.co/guide/en/elasticsearch/reference/current/query-dsl.html
 */

// ES 8 DSL 完整结构定义
export const ES_DSL_SCHEMA = {
  // 顶层参数
  topLevel: {
    'query': { description: '查询上下文，定义要匹配的文档条件', snippet: '"query": {\n  $0\n}' },
    'from': { description: '分页起始位置', snippet: '"from": 0' },
    'size': { description: '返回文档数量', snippet: '"size": 10' },
    'sort': { description: '排序规则', snippet: '"sort": [\n  {\n    "$1": {\n      "order": "desc"\n    }\n  }\n]' },
    'aggs': { description: '聚合查询', snippet: '"aggs": {\n  "$1": {\n    $0\n  }\n}' },
    '_source': { description: '指定返回的字段', snippet: '"_source": ["$1"]' },
    'highlight': { description: '高亮显示', snippet: '"highlight": {\n  "fields": {\n    "$1": {}\n  }\n}' },
    'script_fields': { description: '脚本计算字段', snippet: '"script_fields": {\n  "$1": {\n    "script": {\n      "source": "$2"\n    }\n  }\n}' },
    'collapse': { description: '折叠结果', snippet: '"collapse": {\n  "field": "$1"\n}' },
    'post_filter': { description: '搜索后过滤器', snippet: '"post_filter": {\n  $0\n}' },
    'track_total_hits': { description: '追踪总命中数', snippet: '"track_total_hits": true' },
    'timeout': { description: '超时设置', snippet: '"timeout": "1ms"' },
    'terminate_after': { description: '提前终止的文档数', snippet: '"terminate_after": 100' },
    'search_after': { description: '深度分页', snippet: '"search_after": [$0]' },
    'slice': { description: '切片查询', snippet: '"slice": {\n  "id": 0,\n  "max": 5\n}' },
    'min_score': { description: '最小分数阈值', snippet: '"min_score": $0' },
    'explain': { description: '返回评分说明', snippet: '"explain": true' },
    'version': { description: '返回版本号', snippet: '"version": true' },
    'seq_no_primary_term': { description: '返回序列号', snippet: '"seq_no_primary_term": true' },
    'stored_fields': { description: '返回存储的字段', snippet: '"stored_fields": ["$1"]' },
    'runtime_mappings': { description: '运行时字段', snippet: '"runtime_mappings": {\n  "$1": {\n    "type": "keyword",\n    "script": {\n      "source": "$2"\n    }\n  }\n}' },
  },

  // query 层
  query: {
    'match_all': { description: '匹配所有文档', snippet: '"match_all": {}' },
    'match_none': { description: '不匹配任何文档', snippet: '"match_none": {}' },
    'match': { description: '文本匹配查询（支持分词）', snippet: '"match": {\n  "$1": "$2"\n}' },
    'match_phrase': { description: '短语匹配查询', snippet: '"match_phrase": {\n  "$1": "$2"\n}' },
    'match_phrase_prefix': { description: '短语前缀匹配', snippet: '"match_phrase_prefix": {\n  "$1": "$2"\n}' },
    'term': { description: '精确值查询（不分词）', snippet: '"term": {\n  "$1": "$2"\n}' },
    'terms': { description: '多值精确查询', snippet: '"terms": {\n  "$1": ["$2"]\n}' },
    'terms_set': { description: 'terms set 查询', snippet: '"terms_set": {\n  "$1": {\n    "terms": ["$2"],\n    "minimum_should_match_field": "$3"\n  }\n}' },
    'range': { description: '范围查询', snippet: '"range": {\n  "$1": {\n    $0\n  }\n}' },
    'exists': { description: '字段存在查询', snippet: '"exists": {\n  "field": "$1"\n}' },
    'ids': { description: 'ID 查询', snippet: '"ids": {\n  "values": ["$1"]\n}' },
    'prefix': { description: '前缀匹配', snippet: '"prefix": {\n  "$1": "$2"\n}' },
    'wildcard': { description: '通配符查询', snippet: '"wildcard": {\n  "$1": "*$2*"\n}' },
    'regexp': { description: '正则表达式查询', snippet: '"regexp": {\n  "$1": "$2"\n}' },
    'fuzzy': { description: '模糊查询', snippet: '"fuzzy": {\n  "$1": {\n    "value": "$2",\n    "fuzziness": "AUTO"\n  }\n}' },
    'multi_match': { description: '多字段匹配', snippet: '"multi_match": {\n  "query": "$1",\n  "fields": ["$2"]\n}' },
    'bool': { description: '布尔组合查询', snippet: '"bool": {\n  "must": [\n    {\n      $1\n    }\n  ],\n  "should": [\n    {\n      $2\n    }\n  ],\n  "must_not": [\n    {\n      $3\n    }\n  ],\n  "filter": [\n    {\n      $4\n    }\n  ]\n}' },
    'boosting': { description: '提升查询', snippet: '"boosting": {\n  "positive": {\n    $1\n  },\n  "negative": {\n    $2\n  },\n  "negative_boost": $3\n}' },
    'dis_max': { description: '最佳匹配查询', snippet: '"dis_max": {\n  "queries": [\n    {\n      $1\n    }\n  ],\n  "tie_breaker": 0\n}' },
    'constant_score': { description: '常量分数查询', snippet: '"constant_score": {\n  "filter": {\n    $1\n  },\n  "boost": 1\n}' },
    'function_score': { description: '函数评分查询', snippet: '"function_score": {\n  "query": {\n    $1\n  },\n  "functions": [\n    {\n      "field_value_factor": {\n        "field": "$2",\n        "factor": 1,\n        "modifier": "none",\n        "missing": 1\n      }\n    }\n  ]\n}' },
    'nested': { description: '嵌套对象查询', snippet: '"nested": {\n  "path": "$1",\n  "query": {\n    $2\n  },\n  "inner_hits": {\n    "size": 10\n  }\n}' },
    'children': { description: '子文档查询', snippet: '"children": {\n  "type": "$1",\n  "query": {\n    $2\n  }\n}' },
    'parent_id': { description: '父文档查询', snippet: '"parent_id": {\n  "type": "$1",\n  "id": "$2"\n}' },
    'has_child': { description: '是否有子文档', snippet: '"has_child": {\n  "type": "$1",\n  "query": {\n    $2\n  }\n}' },
    'has_parent': { description: '是否有父文档', snippet: '"has_parent": {\n  "type": "$1",\n  "query": {\n    $2\n  }\n}' },
    'common': { description: '通用词项查询', snippet: '"common": {\n  "$1": {\n    "query": "$2",\n    "cutoff_frequency": 0.001\n  }\n}' },
    'query_string': { description: 'Query String 查询', snippet: '"query_string": {\n  "query": "$1",\n  "default_field": "$2"\n}' },
    'simple_query_string': { description: '简单 Query String 查询', snippet: '"simple_query_string": {\n  "query": "$1"\n}' },
    'script': { description: '脚本查询', snippet: '"script": {\n  "script": {\n    "source": "$1",\n    "lang": "painless"\n  }\n}' },
    'percolate': { description: 'Percolate 查询', snippet: '"percolate": {\n  "field": "$1",\n  "document": {\n    $2\n  }\n}' },
    'wrapper': { description: '包装查询', snippet: '"wrapper": {\n  "query": "$1"\n}' },
    'distance_feature': { description: '距离特征查询', snippet: '"distance_feature": {\n  "field": "$1",\n  "pivot": "1d",\n  "origin": "now"\n}' },
    'more_like_this': { description: '相似文档查询', snippet: '"more_like_this": {\n  "fields": ["$1"],\n  "like": "$2",\n  "min_term_freq": 1,\n  "max_query_terms": 12\n}' },
  },

  // bool 层
  bool: {
    'must': { description: '必须匹配 (AND)', snippet: '"must": [\n  {\n    $0\n  }\n]' },
    'should': { description: '应该匹配 (OR)', snippet: '"should": [\n  {\n    $0\n  }\n]' },
    'must_not': { description: '禁止匹配 (NOT)', snippet: '"must_not": [\n  {\n    $0\n  }\n]' },
    'filter': { description: '过滤器 (不计分)', snippet: '"filter": [\n  {\n    $0\n  }\n]' },
    'minimum_should_match': { description: '最小 should 匹配数', snippet: '"minimum_should_match": $0' },
    'boost': { description: '权重', snippet: '"boost": $0' },
  },

  // range 操作符
  range: {
    'gte': { description: '大于等于', snippet: '"gte": $0' },
    'gt': { description: '大于', snippet: '"gt": $0' },
    'lte': { description: '小于等于', snippet: '"lte": $0' },
    'lt': { description: '小于', snippet: '"lt": $0' },
    'format': { description: '日期格式', snippet: '"format": "yyyy-MM-dd"' },
    'time_zone': { description: '时区', snippet: '"time_zone": "+08:00"' },
    'relation': { description: '范围关系', snippet: '"relation": "INTERSECTS"' },
  },

  // aggs 层
  aggs: {
    'avg': { description: '平均值聚合', snippet: '"avg": {\n  "field": "$1"\n}' },
    'sum': { description: '求和聚合', snippet: '"sum": {\n  "field": "$1"\n}' },
    'min': { description: '最小值聚合', snippet: '"min": {\n  "field": "$1"\n}' },
    'max': { description: '最大值聚合', snippet: '"max": {\n  "field": "$1"\n}' },
    'value_count': { description: '计数聚合', snippet: '"value_count": {\n  "field": "$1"\n}' },
    'stats': { description: '统计聚合', snippet: '"stats": {\n  "field": "$1"\n}' },
    'extended_stats': { description: '扩展统计聚合', snippet: '"extended_stats": {\n  "field": "$1"\n}' },
    'cardinality': { description: '基数聚合 (去重)', snippet: '"cardinality": {\n  "field": "$1"\n}' },
    'percentiles': { description: '百分位数聚合', snippet: '"percentiles": {\n  "field": "$1",\n  "percents": [25, 50, 75, 95, 99]\n}' },
    'percentiles_ranks': { description: '百分位排名聚合', snippet: '"percentiles_ranks": {\n  "field": "$1",\n  "values": [100, 200]\n}' },
    'median_absolute_deviation': { description: '中位数绝对偏差', snippet: '"median_absolute_deviation": {\n  "field": "$1"\n}' },
    'terms': { description: '词项聚合', snippet: '"terms": {\n  "field": "$1",\n  "size": 10\n}' },
    'date_histogram': { description: '日期直方图聚合', snippet: '"date_histogram": {\n  "field": "$1",\n  "calendar_interval": "day"\n}' },
    'histogram': { description: '直方图聚合', snippet: '"histogram": {\n  "field": "$1",\n  "interval": $2\n}' },
    'range': { description: '范围聚合', snippet: '"range": {\n  "field": "$1",\n  "ranges": [\n    {\n      "from": $2,\n      "to": $3,\n      "key": "$4"\n    }\n  ]\n}' },
    'date_range': { description: '日期范围聚合', snippet: '"date_range": {\n  "field": "$1",\n  "ranges": [\n    {\n      "from": "$2",\n      "to": "$3"\n    }\n  ],\n  "format": "yyyy-MM-dd"\n}' },
    'filter': { description: '过滤聚合', snippet: '"filter": {\n  "$1": {}\n}' },
    'filters': { description: '多过滤聚合', snippet: '"filters": {\n  "filters": {\n    "$1": {\n      $2\n    }\n  }\n}' },
    'global': { description: '全局聚合', snippet: '"global": {\n  "aggs": {\n    $0\n  }\n}' },
    'nested': { description: '嵌套聚合', snippet: '"nested": {\n  "path": "$1"\n}' },
    'reverse_nested': { description: '反向嵌套聚合', snippet: '"reverse_nested": {\n  "path": "$1"\n}' },
    'children': { description: '子文档聚合', snippet: '"children": {\n  "type": "$1"\n}' },
    'sampler': { description: '采样聚合', snippet: '"sampler": {\n  "shard_size": 200\n}' },
    'significant_terms': { description: '显著词项聚合', snippet: '"significant_terms": {\n  "field": "$1",\n  "size": 10\n}' },
    'significant_text': { description: '显著文本聚合', snippet: '"significant_text": {\n  "field": "$1"\n}' },
    'composite': { description: '组合聚合', snippet: '"composite": {\n  "sources": [\n    {\n      "$1": {\n        "terms": {\n          "field": "$2"\n        }\n      }\n    }\n  ]\n}' },
    'top_hits': { description: 'Top Hits 聚合', snippet: '"top_hits": {\n  "size": 1,\n  "sort": [\n    {\n      "$1": "desc"\n    }\n  ]\n}' },
    'scripted_metric': { description: '脚本指标聚合', snippet: '"scripted_metric": {\n  "init_script": "state._counts = []",\n  "map_script": "state._counts.add(doc[\"$1\"].value)",\n  "combine_script": "return state._counts",\n  "reduce_script": "def count = 0; for (s in states) { count += s.size() } return count"\n}' },
    'rate': { description: '速率聚合', snippet: '"rate": {\n  "field": "$1",\n  "unit": "day"\n}' },
    'auto_date_histogram': { description: '自动日期直方图', snippet: '"auto_date_histogram": {\n  "field": "$1",\n  "buckets": 10\n}' },
    'variable_width_histogram': { description: '可变宽度直方图', snippet: '"variable_width_histogram": {\n  "field": "$1",\n  "bucket_count": 10\n}' },
    'missing': { description: '缺失值聚合', snippet: '"missing": {\n  "field": "$1"\n}' },
    'matrix_stats': { description: '矩阵统计聚合', snippet: '"matrix_stats": {\n  "fields": ["$1"]\n}' },
  },

  // 排序
  sort: {
    '_score': { description: '按相关性评分排序', snippet: '"_score"' },
    '_doc': { description: '按索引顺序排序', snippet: '"_doc"' },
    '_geo_distance': { description: '按地理距离排序', snippet: '"_geo_distance": {\n  "$1": {\n    "lat": $2,\n    "lon": $3\n  },\n  "order": "asc",\n  "unit": "km"\n}' },
    '_script': { description: '按脚本排序', snippet: '"_script": {\n  "script": {\n    "source": "$1",\n    "lang": "painless"\n  },\n  "type": "number",\n  "order": "asc"\n}' },
    'order': { description: '排序方向', options: ['asc', 'desc'] },
    'mode': { description: '数组排序模式', options: ['min', 'max', 'sum', 'avg', 'median'] },
    'missing': { description: '缺失值处理', snippet: '"missing": "_last"' },
    'unmapped_type': { description: '未映射字段类型', snippet: '"unmapped_type": "long"' },
  },

  // 时间常量
  time: {
    'now': { description: '当前时间' },
    'now-1s': { description: '1秒前' },
    'now-1m': { description: '1分钟前' },
    'now-1h': { description: '1小时前' },
    'now-1d': { description: '1天前' },
    'now-7d': { description: '7天前' },
    'now-30d': { description: '30天前' },
    'now-1M': { description: '1月前' },
    'now-1y': { description: '1年前' },
  },

  // multi_match type
  multiMatchType: {
    'best_fields': { description: '最佳字段 (默认)' },
    'most_fields': { description: '最多字段' },
    'cross_fields': { description: '跨字段' },
    'phrase': { description: '短语匹配' },
    'phrase_prefix': { description: '短语前缀匹配' },
  },

  // date_histogram calendar_interval
  dateHistogramInterval: {
    'minute': { description: '分钟' },
    'hour': { description: '小时' },
    'day': { description: '天' },
    'week': { description: '周' },
    'month': { description: '月' },
    'quarter': { description: '季度' },
    'year': { description: '年' },
  },

  // span 查询
  span: {
    'span_term': { description: 'Span Term 查询', snippet: '"span_term": {\n  "$1": "$2"\n}' },
    'span_multi': { description: 'Span Multi 查询', snippet: '"span_multi": {\n  "match": {\n    "term": {\n      "$1": "$2"\n    }\n  }\n}' },
    'span_first': { description: 'Span First 查询', snippet: '"span_first": {\n  "match": {\n    $1\n  },\n  "end": 3\n}' },
    'span_near': { description: 'Span Near 查询', snippet: '"span_near": {\n  "clauses": [\n    {\n      $1\n    }\n  ],\n  "slop": 3,\n  "in_order": true\n}' },
    'span_or': { description: 'Span Or 查询', snippet: '"span_or": {\n  "clauses": [\n    {\n      $1\n    }\n  ]\n}' },
    'span_containing': { description: 'Span Containing 查询', snippet: '"span_containing": {\n  "little": {\n    $1\n  },\n  "big": {\n    $2\n  }\n}' },
    'span_within': { description: 'Span Within 查询', snippet: '"span_within": {\n  "little": {\n    $1\n  },\n  "big": {\n    $2\n  }\n}' },
    'span_not': { description: 'Span Not 查询', snippet: '"span_not": {\n  "include": {\n    $1\n  },\n  "exclude": {\n    $2\n  }\n}' },
  },
}

// 获取指定层的提示列表
export function getCompletions(layer) {
  const layerMap = {
    'root': ES_DSL_SCHEMA.topLevel,
    'query': ES_DSL_SCHEMA.query,
    'bool': ES_DSL_SCHEMA.bool,
    'range': ES_DSL_SCHEMA.range,
    'aggs': ES_DSL_SCHEMA.aggs,
    'sort': ES_DSL_SCHEMA.sort,
  }
  return layerMap[layer] || {}
}

// 获取所有关键字（用于输入字母时筛选）
export function getAllKeywords() {
  const keywords = []
  const addFromObject = (obj, layer) => {
    Object.entries(obj).forEach(([key, value]) => {
      if (typeof value === 'object' && value !== null) {
        keywords.push({ label: key, ...value, layer })
        if (value.options) {
          value.options.forEach(opt => {
            keywords.push({ label: opt, layer: layer + '_option' })
          })
        }
      }
    })
  }

  Object.values(ES_DSL_SCHEMA).forEach(schema => {
    if (typeof schema === 'object') {
      addFromObject(schema, '')
    }
  })

  return keywords
}

export default ES_DSL_SCHEMA