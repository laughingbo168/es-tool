import React, { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Button, Space, Select, Card, Tag, Empty, Tooltip, message,
  Row, Col, Radio, Divider, Typography, Badge, Input, Popover
} from 'antd'
import {
  CopyOutlined, SendOutlined, PlusOutlined, MinusOutlined,
  SyncOutlined, DatabaseOutlined, FileTextOutlined, LoadingOutlined,
  ClearOutlined, SettingOutlined, PlayCircleOutlined, BarChartOutlined,
  RightOutlined, DownOutlined
} from '@ant-design/icons'
import Editor from '@monaco-editor/react'
import { useNavigate } from 'react-router-dom'
import { esServerApi, esIndexApi, dslGeneratorApi, esQueryApi } from '../api'

const { Text } = Typography

const QUERY_OPS = {
  match: { label: '全文匹配' },
  match_phrase: { label: '短语匹配' },
  term: { label: '精确匹配' },
  terms: { label: '多值匹配' },
  range: { label: '范围查询' },
  exists: { label: '存在查询' },
  wildcard: { label: '通配符' },
  regexp: { label: '正则匹配' },
}

const AGG_OPS = {
  avg: { label: '平均值' },
  sum: { label: '求和' },
  min: { label: '最小值' },
  max: { label: '最大值' },
  value_count: { label: '计数' },
  cardinality: { label: '去重计数' },
  stats: { label: '统计信息' },
  terms: { label: '词频分桶' },
  date_histogram: { label: '时间分桶' },
}

const BOOL_TYPES = [
  { value: 'must', label: 'must' },
  { value: 'should', label: 'should' },
  { value: 'must_not', label: 'must_not' },
  { value: 'filter', label: 'filter' },
]

const FIELD_QUERY_OPS = {
  text: ['match', 'match_phrase', 'exists'],
  keyword: ['term', 'terms', 'wildcard', 'regexp', 'exists'],
  long: ['term', 'terms', 'range', 'exists'],
  integer: ['term', 'terms', 'range', 'exists'],
  double: ['term', 'terms', 'range', 'exists'],
  float: ['term', 'terms', 'range', 'exists'],
  date: ['term', 'range', 'exists'],
  boolean: ['term', 'terms', 'exists'],
}

const NUMERIC_TYPES = ['long', 'integer', 'double', 'float', 'half_float', 'scaled_float']
const FIELD_TYPE_COLOR = {
  text: '#1890ff', keyword: '#1890ff', long: '#fa8c16', integer: '#fa8c16',
  double: '#fa8c16', float: '#fa8c16', date: '#52c41a', boolean: '#eb2f96',
  nested: '#722ed1', object: '#8957e5'
}

const FIELD_TYPE_LABEL = {
  text: 'T', keyword: 'K', long: 'L', integer: 'I', double: 'D',
  float: 'F', date: 'DT', boolean: 'B', nested: 'N', object: 'O'
}

const AGG_AVAILABLE = ['avg', 'sum', 'min', 'max', 'value_count', 'cardinality', 'stats', 'terms', 'date_histogram']

const generatePlaceholder = (fieldName, fieldType) => {
  switch (fieldType) {
    case 'text':
    case 'keyword': return `{${fieldName}_value}`
    case 'long':
    case 'integer': return 0
    case 'double':
    case 'float': return 0.0
    case 'date': return 'now'
    case 'boolean': return true
    default: return `{${fieldName}_value}`
  }
}

// ========== 1. 基础查询控件 ==========
const BaseQueryControl = ({ item, fields, onUpdate, onDelete }) => {
  const nestedFieldNames = new Set(fields.filter(f => f.type === 'nested').map(f => f.name))
  const availableFields = fields.filter(f => {
    if (f.type === 'nested') return false
    for (const nestedName of nestedFieldNames) {
      if (f.name && f.name.startsWith(nestedName + '.')) return false
    }
    return true
  })
  const field = availableFields.find(f => f.name === item.field)
  const ops = FIELD_QUERY_OPS[field?.type] || ['exists']

  const getFieldTypeColor = (type) => {
    switch (type) {
      case 'keyword': return '#1890ff'
      case 'text': return '#1890ff'
      case 'long':
      case 'integer': return '#fa8c16'
      case 'double':
      case 'float': return '#fa8c16'
      case 'date': return '#52c41a'
      case 'boolean': return '#eb2f96'
      default: return '#1890ff'
    }
  }

  return (
    <div style={{
      background: '#fafafa',
      borderRadius: 6,
      padding: '8px 12px',
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      marginBottom: 8,
      border: '1px solid #e8e8e8'
    }}>
      <Tag color={getFieldTypeColor(field?.type)} style={{ minWidth: 52, textAlign: 'center', marginRight: 0 }}>
        {field?.type || 'keyword'}
      </Tag>
      <Select value={item.field} onChange={(val) => onUpdate({ field: val })} style={{ flex: 1, minWidth: 140 }} size="small" showSearch
        filterOption={(input, option) => option.search?.toLowerCase().includes(input.toLowerCase())}
        options={availableFields.map(f => ({
          value: f.name,
          search: `${f.name} ${f.type}`,
          label: (
            <span>
              <span style={{ color: FIELD_TYPE_COLOR[f.type] || '#1890ff', fontWeight: 600 }}>
                {FIELD_TYPE_LABEL[f.type] || f.type.charAt(0).toUpperCase()}
              </span>
              {`  ${f.name}`}
            </span>
          )
        }))}
      />
      <Select value={item.operator} onChange={(val) => onUpdate({ operator: val })} style={{ width: 100 }} size="small"
        options={ops.map(op => ({ value: op, label: QUERY_OPS[op]?.label || op }))}
      />
      <Tooltip title="删除">
        <Button size="small" type="text" icon={<MinusOutlined />} onClick={onDelete} style={{ padding: 4, color: '#ff4d4f' }} />
      </Tooltip>
    </div>
  )
}

// ========== 2. 子句查询控件 ==========
const ClauseQueryControl = ({ type, items, nestedItems, boolItems, fields, onUpdate, onDelete, onAddBase, onAddNested, onAddBool }) => {
  const [collapsed, setCollapsed] = useState(false)
  const clauseType = type || 'must'
  const leafItems = items || []
  const nestedQueryItems = nestedItems || []
  const boolNestedItems = boolItems || []

  const updateLeaf = (leafId, updates) => {
    const newLeafs = leafItems.map(l => l.id === leafId ? { ...l, ...updates } : l)
    onUpdate(newLeafs, clauseType, nestedQueryItems, boolNestedItems)
  }

  const deleteLeaf = (leafId) => {
    const newLeafs = leafItems.filter(l => l.id !== leafId)
    onUpdate(newLeafs, clauseType, nestedQueryItems, boolNestedItems)
  }

  return (
    <div style={{
      background: '#f6ffed',
      borderRadius: 6,
      border: '1px solid #b7eb8f',
      marginBottom: 8,
      overflow: 'hidden'
    }}>
      <div style={{
        background: '#faffed',
        padding: '8px 12px',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        borderBottom: '1px solid #d9f7be'
      }}>
        <Button type="text" size="small" icon={collapsed ? <RightOutlined /> : <DownOutlined />} onClick={() => setCollapsed(!collapsed)} style={{ padding: 4, color: '#389e0d' }} />
        <Select value={clauseType} onChange={(val) => onUpdate(leafItems, val, nestedQueryItems, boolNestedItems)} style={{ width: 90 }} size="small"
          options={BOOL_TYPES}
        />
        <span style={{ flex: 1, color: '#389e0d', fontSize: 12, fontWeight: 500 }}>
          子句查询 · {leafItems.length}个基础查询 · {nestedQueryItems.length}个Nested · {boolNestedItems.length}个Bool
        </span>
        <Popover
          content={
            <div style={{ minWidth: 120 }}>
              <Space direction="vertical" size={2} style={{ width: '100%' }}>
                <Button block size="small" onClick={() => { onAddBase(); }} style={{ textAlign: 'left' }}>
                  基础查询
                </Button>
                <Button block size="small" onClick={() => { onAddNested(); }} style={{ textAlign: 'left' }}>
                  Nested查询
                </Button>
                <Button block size="small" onClick={() => { onAddBool(); }} style={{ textAlign: 'left' }}>
                  Bool查询
                </Button>
              </Space>
            </div>
          }
          title={null}
          trigger="click"
          placement="bottomLeft"
        >
          <Button size="small" type="text" icon={<PlusOutlined />} style={{ padding: 4, color: '#52c41a' }} />
        </Popover>
        <Tooltip title="删除">
          <Button size="small" type="text" icon={<MinusOutlined />} onClick={onDelete} style={{ padding: 4, color: '#ff4d4f' }} />
        </Tooltip>
      </div>
      {!collapsed && (
        <div style={{ padding: '8px 12px' }}>
          {leafItems.map((leaf) => (
            <BaseQueryControl
              key={leaf.id}
              item={leaf}
              fields={fields}
              onUpdate={(updates) => updateLeaf(leaf.id, updates)}
              onDelete={() => deleteLeaf(leaf.id)}
            />
          ))}
          {nestedQueryItems.map((nested) => (
            <NestedQueryItem
              key={nested.id}
              item={nested}
              fields={fields}
              onUpdate={(updates) => {
                const newNested = nestedQueryItems.map(n => n.id === nested.id ? { ...n, ...updates } : n)
                onUpdate(leafItems, clauseType, newNested, boolNestedItems)
              }}
              onDelete={() => {
                const newNested = nestedQueryItems.filter(n => n.id !== nested.id)
                onUpdate(leafItems, clauseType, newNested, boolNestedItems)
              }}
              depth={0}
            />
          ))}
          {boolNestedItems.map((boolItem) => (
            <BoolQueryGroup
              key={boolItem.id}
              item={boolItem}
              fields={fields}
              onUpdate={(updates) => {
                const newBools = boolNestedItems.map(b => b.id === boolItem.id ? { ...b, ...updates } : b)
                onUpdate(leafItems, clauseType, nestedQueryItems, newBools)
              }}
              onDelete={() => {
                const newBools = boolNestedItems.filter(b => b.id !== boolItem.id)
                onUpdate(leafItems, clauseType, nestedQueryItems, newBools)
              }}
              depth={1}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// ========== 3. Bool查询控件 ==========
const BoolQueryGroup = ({ item, fields, onUpdate, onDelete, depth = 0 }) => {
  const [expanded, setExpanded] = useState(true)
  const canAddNested = depth < 2
  const boolType = item.boolType || 'must'
  const clauseItems = item.clauseItems || []
  const nestedItems = item.nestedQueries || []

  const borderColors = ['#1890ff', '#52c41a', '#faad14']
  const bgColors = ['#f0f7ff', '#f6ffed', '#fffbe6']
  const hasNestedFields = fields.some(f => f.type === 'nested')

  // 添加子句查询
  const addClause = () => {
    const field = fields[0] || { name: '', type: 'keyword' }
    const newLeaf = {
      id: Date.now(),
      field: field.name,
      operator: FIELD_QUERY_OPS[field.type]?.[0] || 'exists'
    }
    const newClause = {
      id: Date.now(),
      type: 'must',
      leafs: [newLeaf]
    }
    onUpdate({ clauseItems: [...clauseItems, newClause] })
  }

  // 更新子句查询
  const updateClause = (clauseId, leafs, newType, nestedQ, boolQ) => {
    const newClauses = clauseItems.map(c => {
      if (c.id === clauseId) {
        return { ...c, leafs, type: newType || c.type, nestedQueries: nestedQ || c.nestedQueries || [], boolItems: boolQ || c.boolItems || [] }
      }
      return c
    })
    onUpdate({ clauseItems: newClauses })
  }

  // 删除子句查询
  const deleteClause = (clauseId) => {
    const newClauses = clauseItems.filter(c => c.id !== clauseId)
    onUpdate({ clauseItems: newClauses })
  }

  // 添加基础查询到子句
  const addBaseToClause = (clauseId) => {
    const field = fields[0] || { name: '', type: 'keyword' }
    const newLeaf = {
      id: Date.now(),
      field: field.name,
      operator: FIELD_QUERY_OPS[field.type]?.[0] || 'exists'
    }
    const newClauses = clauseItems.map(c => {
      if (c.id === clauseId) {
        return { ...c, leafs: [...(c.leafs || []), newLeaf] }
      }
      return c
    })
    onUpdate({ clauseItems: newClauses })
  }

  // 添加Nested查询到子句
  const addNestedToClause = (clauseId) => {
    const nestedFields = fields.filter(f => f.type === 'nested')
    if (nestedFields.length === 0) {
      message.warning('没有找到nested类型字段')
      return
    }
    const nestedField = nestedFields[0]
    const newNested = {
      id: Date.now(),
      nestedPath: nestedField.name,
      leafs: []
    }
    const newClauses = clauseItems.map(c => {
      if (c.id === clauseId) {
        return { ...c, nestedQueries: [...(c.nestedQueries || []), newNested] }
      }
      return c
    })
    onUpdate({ clauseItems: newClauses })
  }

  // 添加Bool查询到子句
  const addBoolToClause = (clauseId) => {
    const field = fields[0] || { name: '', type: 'keyword' }
    const newLeaf = {
      id: Date.now(),
      field: field.name,
      operator: FIELD_QUERY_OPS[field.type]?.[0] || 'exists'
    }
    const newClause = {
      id: Date.now() + 1,
      type: 'must',
      leafs: [newLeaf]
    }
    const newBoolGroup = {
      id: Date.now() + 2,
      boolType: 'must',
      clauseItems: [newClause],
      nestedQueries: []
    }
    const newClauses = clauseItems.map(c => {
      if (c.id === clauseId) {
        return { ...c, boolItems: [...(c.boolItems || []), newBoolGroup] }
      }
      return c
    })
    onUpdate({ clauseItems: newClauses })
  }

  // 添加Nested查询
  const addNestedQuery = () => {
    const nestedFields = fields.filter(f => f.type === 'nested')
    if (nestedFields.length === 0) {
      message.warning('没有找到nested类型字段')
      return
    }
    const nestedField = nestedFields[0]
    const newNestedQuery = {
      id: Date.now(),
      nestedPath: nestedField.name,
      leafs: []
    }
    onUpdate({ nestedQueries: [...nestedItems, newNestedQuery] })
  }

  // 更新nested查询
  const updateNestedQuery = (nestedId, updates) => {
    const newNested = nestedItems.map(n => n.id === nestedId ? { ...n, ...updates } : n)
    onUpdate({ nestedQueries: newNested })
  }

  // 删除nested查询
  const deleteNestedQuery = (nestedId) => {
    const newNested = nestedItems.filter(n => n.id !== nestedId)
    onUpdate({ nestedQueries: newNested })
  }

  const totalLeafs = clauseItems.reduce((sum, c) => sum + (c.leafs?.length || 0), 0)

  return (
    <div style={{
      background: bgColors[depth],
      borderRadius: 8,
      border: '1px solid #91d5ff',
      marginBottom: 12,
      overflow: 'hidden',
      position: 'relative'
    }}>
      <div style={{
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        width: 4,
        background: borderColors[depth],
        borderRadius: '8px 0 0 8px'
      }} />
      <div style={{
        background: 'linear-gradient(135deg, #e6f4ff 0%, #f0f7ff 100%)',
        padding: '8px 12px 8px 16px',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        borderBottom: '1px solid #91d5ff'
      }}>
        <Button type="text" size="small" icon={expanded ? <DownOutlined /> : <RightOutlined />} onClick={() => setExpanded(!expanded)} style={{ padding: 4, color: '#1890ff' }} />
        <span style={{ flex: 1, color: '#096dd9', fontSize: 12, fontWeight: 600 }}>
          Bool查询 {depth === 0 ? '根组' : `· 嵌套(层级${depth + 1})`}
          {totalLeafs > 0 && ` · ${totalLeafs}个条件`}
          {nestedItems.length > 0 && ` · ${nestedItems.length}个Nested`}
        </span>
        <Button size="small" type="primary" icon={<PlusOutlined />} onClick={addClause} />
        <Tooltip title="删除此组">
          <Button size="small" danger icon={<MinusOutlined />} onClick={onDelete} />
        </Tooltip>
      </div>

      {expanded && (
        <div style={{ padding: '8px 12px 8px 16px' }}>
          {/* Nested查询 */}
          {nestedItems.map((nested) => (
            <NestedQueryItem
              key={nested.id}
              item={nested}
              fields={fields}
              onUpdate={(updates) => updateNestedQuery(nested.id, updates)}
              onDelete={() => deleteNestedQuery(nested.id)}
              depth={depth}
            />
          ))}

          {/* 子句查询 */}
          {clauseItems.map((clause) => (
            <div key={clause.id} style={{ position: 'relative', paddingLeft: 16, marginBottom: 8 }}>
              <div style={{
                position: 'absolute',
                left: 0,
                top: 0,
                bottom: 0,
                width: 2,
                background: '#52c41a'
              }} />
              <ClauseQueryControl
                type={clause.type}
                items={clause.leafs}
                nestedItems={clause.nestedQueries || []}
                boolItems={clause.boolItems || []}
                fields={fields}
                onUpdate={(leafs, newType, nestedQ, boolQ) => updateClause(clause.id, leafs, newType, nestedQ, boolQ)}
                onDelete={() => deleteClause(clause.id)}
                onAddBase={() => addBaseToClause(clause.id)}
                onAddNested={() => addNestedToClause(clause.id)}
                onAddBool={() => addBoolToClause(clause.id)}
              />
            </div>
          ))}

          {clauseItems.length === 0 && nestedItems.length === 0 && (
            <Text type="secondary" style={{ fontSize: 11, display: 'block', textAlign: 'center', padding: '8px 0', color: '#1890ff' }}>
              点击上方「+」添加子句查询或Nested查询
            </Text>
          )}
        </div>
      )}
    </div>
  )
}

// ========== 4. Nested查询控件 ==========
const NestedQueryItem = ({ item, fields, onUpdate, onDelete, depth = 0 }) => {
  const [expanded, setExpanded] = useState(true)
  const nestedField = fields.find(f => f.type === 'nested' && f.name === item.nestedPath)
  const innerFields = nestedField?.properties || []
  const leafItems = item.leafs || []

  const getInnerFieldsForSampleMode = () => {
    if (innerFields.length > 0) return innerFields
    if (!item.nestedPath) return []
    return fields.filter(f => f.name && f.name.startsWith(item.nestedPath + '.'))
  }

  const fieldsToSelect = getInnerFieldsForSampleMode()
  const nestedFields = fields.filter(f => f.type === 'nested')
  const nestedFieldRoots = [...new Set(
    fields.filter(f => f.name && f.name.includes('.')).map(f => f.name.split('.')[0])
  )]

  const getNestedPathOptions = () => {
    const mappingOptions = nestedFields.map(f => ({ value: f.name, label: f.name }))
    const sampleOptions = nestedFieldRoots.map(name => ({ value: name, label: name + ' (nested)' }))
    return [...mappingOptions, ...sampleOptions]
  }

  const updateLeaf = (leafId, updates) => {
    const newLeafs = leafItems.map(l => l.id === leafId ? { ...l, ...updates } : l)
    onUpdate({ leafs: newLeafs })
  }

  const deleteLeaf = (leafId) => {
    const newLeafs = leafItems.filter(l => l.id !== leafId)
    onUpdate({ leafs: newLeafs })
  }

  const addLeaf = () => {
    const fieldsToUse = getInnerFieldsForSampleMode()
    if (fieldsToUse.length === 0) return
    const field = fieldsToUse[0]
    const newLeaf = {
      id: Date.now(),
      field: field.name,
      operator: FIELD_QUERY_OPS[field.type]?.[0] || 'term'
    }
    onUpdate({ leafs: [...leafItems, newLeaf] })
  }

  const borderColors = ['#722ed1', '#531dab', '#391085']
  const bgColors = ['#f9f0ff', '#efedff', '#e8e0ff']

  return (
    <div style={{
      background: bgColors[depth],
      borderRadius: 8,
      borderLeft: `4px solid ${borderColors[depth]}`,
      marginBottom: 12,
      overflow: 'hidden',
      boxShadow: '0 1px 4px rgba(114, 46, 209, 0.1)'
    }}>
      <div style={{
        background: 'linear-gradient(135deg, #f3e8ff 0%, #f9f0ff 100%)',
        padding: '10px 12px',
        display: 'flex',
        alignItems: 'center',
        gap: 8
      }}>
        <Button type="text" size="small" icon={expanded ? <DownOutlined /> : <RightOutlined />} onClick={() => setExpanded(!expanded)} style={{ padding: 4, color: '#722ed1' }} />
        <Select value={item.nestedPath} onChange={(val) => onUpdate({ nestedPath: val, leafs: [] })} style={{ width: 120 }} size="small"
          options={getNestedPathOptions()}
          placeholder="选择nested字段"
        />
        <Tag color="purple" style={{ marginRight: 0 }}>Nested</Tag>
        <span style={{ flex: 1, color: '#531dab', fontSize: 12 }}>
          Nested查询 · {item.nestedPath} · {leafItems.length}个基础查询
        </span>
        <Tooltip title="添加">
          <Button size="small" type="primary" icon={<PlusOutlined />} onClick={addLeaf} disabled={fieldsToSelect.length === 0} />
        </Tooltip>
        <Tooltip title="删除">
          <Button size="small" danger icon={<MinusOutlined />} onClick={onDelete} />
        </Tooltip>
      </div>

      {expanded && (
        <div style={{ padding: 12, background: 'white' }}>
          {leafItems.map((leaf) => (
            <BaseQueryControl
              key={leaf.id}
              item={leaf}
              fields={fieldsToSelect}
              onUpdate={(updates) => updateLeaf(leaf.id, updates)}
              onDelete={() => deleteLeaf(leaf.id)}
              onAddLeaf={() => {}}
          />
          ))}
        </div>
      )}
    </div>
  )
}

// ========== 聚合项组件 ==========
const AggItem = ({ item, fields, onUpdate, onDelete, index, onAddSubAgg, depth = 0 }) => {
  const field = fields.find(f => f.name === item.field)
  const ops = NUMERIC_TYPES.includes(field?.type) || field?.type === 'date' ? AGG_AVAILABLE : []
  const canAddSub = depth < 2
  const hasSubAgg = !!item.subAgg

  const borderColors = ['#1890ff', '#52c41a', '#faad14']
  const bgColors = ['#f0f7ff', '#f6ffed', '#fffbe6']

  return (
    <div style={{
      background: bgColors[depth],
      borderRadius: 6,
      borderLeft: `3px solid ${borderColors[depth]}`,
      marginBottom: 6,
      padding: '6px 12px'
    }}>
      <Row gutter={6} align="middle">
        <Col><Text type="secondary" style={{ fontSize: 11 }}>{index + 1}</Text></Col>
        <Col flex="1">
          <Select value={item.field} onChange={(val) => onUpdate({ field: val })} style={{ width: '100%' }} size="small" showSearch
            filterOption={(input, option) => option.search?.toLowerCase().includes(input.toLowerCase())}
            options={fields.map(f => ({
              value: f.name,
              search: `${f.name} ${f.type}`,
              label: f.name
            }))}
          />
        </Col>
        <Col>
          <Select value={item.type} onChange={(val) => onUpdate({ type: val })} style={{ width: 100 }} size="small"
            options={ops.map(op => ({ value: op, label: AGG_OPS[op]?.label || op }))}
          />
        </Col>
        <Col>
          {item.type === 'terms' && (
            <Input type="number" placeholder="分桶" value={item.size} onChange={(e) => onUpdate({ size: parseInt(e.target.value) || 10 })} style={{ width: 60 }} size="small" />
          )}
          {item.type === 'date_histogram' && (
            <Select value={item.interval} onChange={(val) => onUpdate({ interval: val })} style={{ width: 70 }} size="small"
              options={[{ value: 'day', label: '天' }, { value: 'hour', label: '小时' }, { value: 'week', label: '周' }, { value: 'month', label: '月' }]}
            />
          )}
        </Col>
        <Col>
          <Space>
            <Tooltip title={canAddSub && !hasSubAgg ? "添加子聚合" : canAddSub && hasSubAgg ? "已有子聚合" : "已达最大层级"}>
              <Button size="small" icon={<PlusOutlined />} onClick={() => onAddSubAgg(item.id)} disabled={!canAddSub || hasSubAgg} />
            </Tooltip>
            <Tooltip title="删除">
              <Button size="small" danger icon={<MinusOutlined />} onClick={onDelete} />
            </Tooltip>
          </Space>
        </Col>
      </Row>
      {hasSubAgg && (
        <div style={{ marginTop: 8, marginLeft: 16, paddingLeft: 8, borderLeft: '2px dashed #d9d9d9' }}>
          <AggItem
            item={item.subAgg}
            fields={fields}
            onUpdate={(updates) => onUpdate({ subAgg: { ...item.subAgg, ...updates } })}
            onDelete={() => onUpdate({ subAgg: null })}
            index={0}
            onAddSubAgg={onAddSubAgg}
            depth={depth + 1}
          />
        </div>
      )}
    </div>
  )
}

export default function DslGenerator() {
  const navigate = useNavigate()

  const [selectedServer, setSelectedServer] = useState(null)
  const [selectedIndex, setSelectedIndex] = useState(null)
  const [fieldMode, setFieldMode] = useState('mapping')
  const [fields, setFields] = useState([])
  const [loadingSample, setLoadingSample] = useState(false)
  const [boolGroups, setBoolGroups] = useState([])
  const [aggItems, setAggItems] = useState([])
  const [generatedDsl, setGeneratedDsl] = useState(null)
  const [size, setSize] = useState(10)

  const { data: serversData } = useQuery({ queryKey: ['esServers'], queryFn: esServerApi.list })
  const servers = serversData?.data || []

  const { data: indicesData } = useQuery({
    queryKey: ['indices', selectedServer],
    queryFn: () => selectedServer ? esIndexApi.list(selectedServer) : Promise.resolve({ data: [] }),
    enabled: !!selectedServer,
  })
  const indices = indicesData?.data || []

  const { data: fieldsData, refetch: refetchFields, isLoading: fieldsLoading } = useQuery({
    queryKey: ['indexFields', selectedServer, selectedIndex],
    queryFn: () => selectedServer && selectedIndex ? dslGeneratorApi.getFields(selectedServer, selectedIndex) : Promise.resolve({ data: [] }),
    enabled: !!selectedServer && !!selectedIndex && fieldMode === 'mapping',
  })

  useEffect(() => {
    if (fieldsData?.data) setFields(fieldsData.data)
  }, [fieldsData])

  const loadSampleData = async () => {
    if (!selectedServer || !selectedIndex) return
    setLoadingSample(true)
    try {
      const result = await esQueryApi.query(selectedServer, selectedIndex, { query: { match_all: {} }, size: 1 })
      if (result.data?.hits?.hits?.length > 0) {
        const source = result.data.hits.hits[0]._source
        const extracted = Object.keys(source).map(key => {
          const value = source[key]
          let type = 'keyword'
          if (typeof value === 'number') type = Number.isInteger(value) ? 'long' : 'double'
          else if (typeof value === 'boolean') type = 'boolean'
          else if (typeof value === 'string' && key.toLowerCase().includes('date')) type = 'date'
          return { name: key, type }
        })
        setFields(extracted)
        message.success('已加载样例数据')
      } else message.warning('索引中无数据')
    } catch (error) {
      message.error('加载失败')
    } finally {
      setLoadingSample(false)
    }
  }

  // 添加Bool查询组
  const addBoolGroup = () => {
    const field = fields[0] || { name: '', type: 'keyword' }
    const newLeaf = {
      id: Date.now(),
      field: field.name,
      operator: FIELD_QUERY_OPS[field.type]?.[0] || 'exists'
    }
    const newClause = {
      id: Date.now() + 1,
      type: 'must',
      leafs: [newLeaf]
    }
    const newGroup = {
      id: Date.now() + 2,
      boolType: 'must',
      clauseItems: [newClause],
      nestedQueries: []
    }
    setBoolGroups([...boolGroups, newGroup])
  }

  // 更新Bool组
  const updateBoolGroup = (id, updates) => {
    const updateRecursive = (groups) => groups.map(g => {
      if (g.id === id) return { ...g, ...updates }
      return g
    })
    setBoolGroups(updateRecursive(boolGroups))
  }

  // 删除Bool组
  const deleteBoolGroup = (id) => {
    setBoolGroups(boolGroups.filter(g => g.id !== id))
  }

  const addAggItem = () => {
    if (fields.length === 0) return
    const field = fields.find(f => NUMERIC_TYPES.includes(f.type) || f.type === 'date') || fields[0]
    setAggItems([...aggItems, { id: Date.now(), field: field.name, type: 'terms', size: 10, interval: 'day', subAgg: null }])
  }

  const updateAggItem = (id, updates) => {
    const updateRecursive = (items) => items.map(item => {
      if (item.id === id) return { ...item, ...updates }
      if (item.subAgg) {
        const updated = updateRecursive([item.subAgg])[0]
        return { ...item, subAgg: updated }
      }
      return item
    })
    setAggItems(updateRecursive(aggItems))
  }

  const deleteAggItem = (id) => {
    const deleteRecursive = (items) => items.filter(item => {
      if (item.id === id) return false
      if (item.subAgg) item.subAgg = deleteRecursive([item.subAgg])[0] || null
      return true
    })
    setAggItems(deleteRecursive(aggItems))
  }

  const addSubAgg = (parentId) => {
    if (fields.length === 0) return
    const field = fields.find(f => NUMERIC_TYPES.includes(f.type) || f.type === 'date') || fields[0]
    const newSub = { id: Date.now(), field: field.name, type: 'avg', size: 10, interval: 'day', subAgg: null }

    const addToParent = (items) => items.map(item => {
      if (item.id === parentId) return { ...item, subAgg: newSub }
      if (item.subAgg) return { ...item, subAgg: addToParent([item.subAgg])[0] }
      return item
    })
    setAggItems(addToParent(aggItems))
  }

  // 构建叶子查询
  const buildLeafQuery = (leaf, field) => {
    const { operator, field: fieldName } = leaf
    const fieldType = field?.type || 'keyword'
    const esFieldName = fieldName
    const placeholder = generatePlaceholder(fieldName, fieldType)

    switch (operator) {
      case 'match': return { match: { [fieldName]: { query: placeholder } } }
      case 'match_phrase': return { match_phrase: { [fieldName]: placeholder } }
      case 'term': return { term: { [esFieldName]: placeholder } }
      case 'terms': return { terms: { [esFieldName]: [placeholder] } }
      case 'range': return { range: { [esFieldName]: { gte: placeholder, lte: placeholder } } }
      case 'exists': return { exists: { field: fieldName } }
      case 'wildcard': return { wildcard: { [esFieldName]: '*' } }
      case 'regexp': return { regexp: { [esFieldName]: '.*' } }
      default: return null
    }
  }

  // 构建Nested查询
  const buildNestedQuery = (nestedItem, allFields) => {
    const nestedField = allFields.find(f => f.type === 'nested' && f.name === nestedItem.nestedPath)
    const innerFields = nestedField?.properties || allFields

    const queries = []
    nestedItem.leafs?.forEach(leaf => {
      const field = innerFields.find(f => f.name === leaf.field)
      const q = buildLeafQuery(leaf, field)
      if (q) queries.push(q)
    })

    if (queries.length === 0) return null

    if (queries.length === 1) {
      return { nested: { path: nestedItem.nestedPath, query: queries[0] } }
    }

    return { nested: { path: nestedItem.nestedPath, query: { bool: { must: queries } } } }
  }

  // 构建Bool查询
  const buildBoolQuery = (group, allFields) => {
    const boolClauses = { bool: {} }

    // 收集子句查询
    group.clauseItems?.forEach(clause => {
      const boolType = clause.type || 'must'

      // 基础查询叶子
      clause.leafs?.forEach(leaf => {
        const field = allFields.find(f => f.name === leaf.field)
        const q = buildLeafQuery(leaf, field)
        if (q) {
          if (boolClauses.bool[boolType]) {
            boolClauses.bool[boolType].push(q)
          } else {
            boolClauses.bool[boolType] = [q]
          }
        }
      })

      // 嵌套的Nested查询
      clause.nestedQueries?.forEach(nested => {
        const q = buildNestedQuery(nested, allFields)
        if (q) {
          if (boolClauses.bool[boolType]) {
            boolClauses.bool[boolType].push(q)
          } else {
            boolClauses.bool[boolType] = [q]
          }
        }
      })

      // 嵌套的Bool查询
      clause.boolItems?.forEach(boolItem => {
        const q = buildBoolQuery(boolItem, allFields)
        if (q) {
          if (boolClauses.bool[boolType]) {
            boolClauses.bool[boolType].push(q)
          } else {
            boolClauses.bool[boolType] = [q]
          }
        }
      })
    })

    // 收集nested查询
    group.nestedQueries?.forEach(nested => {
      const q = buildNestedQuery(nested, allFields)
      if (q) {
        const boolType = group.boolType || 'must'
        if (boolClauses.bool[boolType]) {
          boolClauses.bool[boolType].push(q)
        } else {
          boolClauses.bool[boolType] = [q]
        }
      }
    })

    // 清理空数组
    Object.keys(boolClauses.bool).forEach(key => {
      if (boolClauses.bool[key].length === 0) delete boolClauses.bool[key]
    })

    if (Object.keys(boolClauses.bool).length === 0) return null
    return boolClauses
  }

  // 构建聚合
  const buildAgg = (item) => {
    const { type, field, size, interval, subAgg } = item
    let agg = {}

    switch (type) {
      case 'terms': agg = { terms: { field, size: size || 10 } }; break
      case 'date_histogram': agg = { date_histogram: { field, calendar_interval: interval || 'day' } }; break
      default: agg = { [type]: { field } }
    }

    if (subAgg) {
      const aggName = `${subAgg.type}_${subAgg.field?.replace(/\./g, '_') || 'field'}`
      agg.aggs = { [aggName]: buildAgg(subAgg) }
    }

    return agg
  }

  const generateDsl = () => {
    const dsl = { size }

    // 构建查询
    if (boolGroups.length > 0) {
      const allQueries = []
      boolGroups.forEach(group => {
        const boolQuery = buildBoolQuery(group, fields)
        if (boolQuery) allQueries.push(boolQuery)
      })

      if (allQueries.length > 0) {
        if (allQueries.length === 1) {
          dsl.query = allQueries[0]
        } else {
          dsl.query = { bool: { must: allQueries } }
        }
      }
    }

    // 构建聚合
    if (aggItems.length > 0) {
      const aggs = {}
      aggItems.forEach((item, index) => {
        if (item.field && item.type) {
          const aggName = `agg_${index + 1}`
          aggs[aggName] = buildAgg(item)
        }
      })
      if (Object.keys(aggs).length > 0) dsl.aggs = aggs
    }

    setGeneratedDsl(dsl)
  }

  const copyDsl = () => {
    if (generatedDsl) {
      navigator.clipboard.writeText(JSON.stringify(generatedDsl, null, 2))
      message.success('已复制')
    }
  }

  const sendToQuery = () => {
    if (generatedDsl && selectedIndex) {
      navigate(`/query?dsl=${encodeURIComponent(JSON.stringify(generatedDsl, null, 2))}&index=${encodeURIComponent(selectedIndex)}&serverId=${selectedServer}`)
    }
  }

  const handleReset = () => { setBoolGroups([]); setAggItems([]); setGeneratedDsl(null); setSize(10) }

  return (
    <div style={{ padding: 16, height: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* 顶部选择 */}
      <Card size="small" bodyStyle={{ padding: '12px 16px' }}>
        <Row gutter={16} align="middle" wrap>
          <Col><Text strong style={{ marginRight: 8 }}>服务器</Text>
            <Select placeholder="请选择" value={selectedServer} onChange={(val) => { setSelectedServer(val); setSelectedIndex(null); handleReset() }} style={{ width: 140 }} options={servers.map(s => ({ value: s.id, label: s.name }))} />
          </Col>
          <Col><Text strong style={{ marginRight: 8 }}>索引</Text>
            <Select placeholder="请选择" value={selectedIndex} onChange={(val) => { setSelectedIndex(val); handleReset() }} style={{ width: 200 }} options={indices.map(i => ({ value: i.name, label: i.name }))} showSearch filterOption={(input, option) => option.label.toLowerCase().includes(input.toLowerCase())} />
          </Col>
          <Col><Text strong style={{ marginRight: 8 }}>字段来源</Text>
            <Radio.Group value={fieldMode} onChange={(e) => { setFieldMode(e.target.value); handleReset() }} optionType="button" buttonStyle="solid" size="small">
              <Radio.Button value="mapping"><DatabaseOutlined /> Mapping</Radio.Button>
              <Radio.Button value="sample"><FileTextOutlined /> 样例</Radio.Button>
            </Radio.Group>
          </Col>
          <Col>
            <Button icon={loadingSample || fieldsLoading ? <LoadingOutlined /> : fieldMode === 'sample' ? <FileTextOutlined /> : <SyncOutlined />} onClick={fieldMode === 'sample' ? loadSampleData : () => refetchFields()} disabled={!selectedServer || !selectedIndex} loading={loadingSample || fieldsLoading}>
              {fieldMode === 'sample' ? '加载' : '刷新'}
            </Button>
          </Col>
          <Col><Text strong style={{ marginRight: 8 }}>返回</Text>
            <Input type="number" value={size} onChange={(e) => setSize(parseInt(e.target.value) || 0)} style={{ width: 60 }} size="small" min={0} />
          </Col>
        </Row>
      </Card>

      {/* 主内容 */}
      <div style={{ flex: 1, display: 'flex', gap: 12, minHeight: 0 }}>
        {/* 配置区 */}
        <Card
          title={<Space><SettingOutlined /><span>配置</span><Badge count={boolGroups.length + aggItems.length} style={{ backgroundColor: '#1890ff' }} /></Space>}
          extra={<Space>
            <Button type="primary" icon={<PlusOutlined />} size="small" onClick={addBoolGroup} disabled={fields.length === 0}>Bool组</Button>
            <Button icon={<PlusOutlined />} size="small" onClick={addAggItem} disabled={fields.length === 0}>聚合</Button>
            <Button type="primary" icon={<PlayCircleOutlined />} size="small" onClick={generateDsl}>生成</Button>
            <Button icon={<ClearOutlined />} size="small" onClick={handleReset}>重置</Button>
          </Space>}
          style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
          bodyStyle={{ flex: 1, overflow: 'auto', padding: 12 }}
        >
          {/* 查询区域 */}
          <div style={{ marginBottom: 12 }}>
            <Row align="middle" style={{ marginBottom: 8 }}>
              <Col><Text strong>查询 (Query)</Text></Col>
            </Row>
            {boolGroups.map((group) => (
              <BoolQueryGroup
                key={group.id}
                item={group}
                fields={fields}
                onUpdate={(updates) => updateBoolGroup(group.id, updates)}
                onDelete={() => deleteBoolGroup(group.id)}
                depth={0}
              />
            ))}
            {boolGroups.length === 0 && (
              <Empty description="点击上方「Bool组」按钮添加查询条件组" image={Empty.PRESENTED_IMAGE_SIMPLE} style={{ marginTop: 20 }} />
            )}
          </div>

          <Divider style={{ margin: '12px 0' }}>
            <Space><BarChartOutlined /><Text type="secondary">聚合 (Aggregations)</Text></Space>
          </Divider>

          {/* 聚合区域 */}
          <div>
            {aggItems.map((item, index) => (
              <AggItem key={item.id} item={item} fields={fields} onUpdate={(updates) => updateAggItem(item.id, updates)} onDelete={() => deleteAggItem(item.id)} index={index} onAddSubAgg={addSubAgg} />
            ))}
            {aggItems.length === 0 && (
              <Empty description="点击上方「聚合」按钮添加聚合" image={Empty.PRESENTED_IMAGE_SIMPLE} style={{ marginTop: 20 }} />
            )}
          </div>
        </Card>

        {/* DSL预览 */}
        <Card
          title={<Space><PlayCircleOutlined /><span>DSL</span></Space>}
          extra={<Space><Button icon={<CopyOutlined />} onClick={copyDsl} disabled={!generatedDsl} size="small">复制</Button><Button type="primary" icon={<SendOutlined />} onClick={sendToQuery} disabled={!generatedDsl} size="small">发送</Button></Space>}
          style={{ width: 420, flexShrink: 0, display: 'flex', flexDirection: 'column' }}
          bodyStyle={{ flex: 1, display: 'flex', flexDirection: 'column', padding: 0 }}
        >
          <div style={{ flex: 1, minHeight: 450 }}>
            {generatedDsl ? (
              <Editor height="100%" defaultLanguage="json" value={JSON.stringify(generatedDsl, null, 2)} theme="vs-light"
                options={{ readOnly: true, minimap: { enabled: false }, fontSize: 13, lineNumbers: 'on', scrollBeyondLastLine: false, wordWrap: 'on', folding: true }}
              />
            ) : (
              <Empty description="点击「生成」查看DSL" style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }} />
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}