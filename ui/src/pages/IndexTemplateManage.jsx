import React, { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Button, Space, Input, Popconfirm, Drawer, Modal, Form, message, Switch, InputNumber, Divider, Upload, Select, Tag, Checkbox, Table } from 'antd'
import { EditOutlined, PlusOutlined, DeleteOutlined, UploadOutlined, DownOutlined, RightOutlined, FileTextOutlined } from '@ant-design/icons'
import Editor from '@monaco-editor/react'
import { indexTemplateApi, indexTemplateGroupApi } from '../api'

// 索引类型配置
const INDEX_TYPES = [
  { value: 'array', label: '日期数组索引', description: '按日期范围创建多个索引' },
  { value: 'one', label: '单索引', description: '创建单个索引' },
  { value: 'num', label: '切片索引', description: '创建多个数字切片索引' },
  { value: 'month', label: '月度索引', description: '按自然月创建索引' },
]

// 字段类型
const FIELD_TYPES = [
  { value: 'keyword', label: 'keyword' },
  { value: 'text', label: 'text' },
  { value: 'integer', label: 'integer' },
  { value: 'long', label: 'long' },
  { value: 'double', label: 'double' },
  { value: 'float', label: 'float' },
  { value: 'date', label: 'date' },
  { value: 'boolean', label: 'boolean' },
  { value: 'nested', label: 'nested' },
  { value: 'object', label: 'object' },
]

// 默认 mapping JSON
const defaultMappingJson = `{
  "settings": {
    "number_of_shards": 1,
    "number_of_replicas": 0
  },
  "mappings": {
    "dynamic": false,
    "properties": {}
  }
}`

// 字段类型颜色
const typeColors = {
  keyword: { bg: '#e6f4ff', color: '#1890ff' },
  text: { bg: '#fff7e6', color: '#fa8c16' },
  integer: { bg: '#fff1f0', color: '#ff4d4f' },
  long: { bg: '#fff1f0', color: '#ff4d4f' },
  double: { bg: '#f6ffed', color: '#52c41a' },
  float: { bg: '#f6ffed', color: '#52c41a' },
  date: { bg: '#f9f0ff', color: '#722ed1' },
  boolean: { bg: '#fff0f6', color: '#eb2f96' },
  nested: { bg: '#fffbe6', color: '#faad14' },
  object: { bg: '#f0f5ff', color: '#2f54eb' },
}

// 字段类型标签
const FieldTypeTag = ({ type }) => {
  const style = typeColors[type] || { bg: '#f5f5f5', color: '#666' }
  return (
    <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 4, fontSize: 12, background: style.bg, color: style.color, fontWeight: 500 }}>
      {type}
    </span>
  )
}

// 树形字段编辑器组件
const TreeFieldEditor = ({ fields, onChange, onValidate }) => {
  const [expandedKeys, setExpandedKeys] = useState([])
  const [newField, setNewField] = useState({ name: '', type: 'keyword' })
  const [addingChildTo, setAddingChildTo] = useState(null) // 正在添加子字段的父字段ID
  const [newChildField, setNewChildField] = useState({ name: '', type: 'keyword' })

  // 递归添加字段
  const addField = () => {
    if (!newField.name.trim()) {
      message.warning('请输入字段名')
      return
    }
    if (fields.some(f => f.name === newField.name.trim())) {
      message.warning('字段名已存在')
      return
    }
    const field = {
      id: Date.now() + Math.random(),
      name: newField.name.trim(),
      type: newField.type,
      props: {},
      children: [],
    }
    onChange([...fields, field])
    setNewField({ name: '', type: 'keyword' })
    setExpandedKeys([...expandedKeys, field.id])
  }

  // 更新字段
  const updateField = (id, updates) => {
    const updateRecursive = (items) => {
      return items.map(item => {
        if (item.id === id) {
          return { ...item, ...updates }
        }
        if (item.children && item.children.length > 0) {
          return { ...item, children: updateRecursive(item.children) }
        }
        return item
      })
    }
    onChange(updateRecursive(fields))
  }

  // 删除字段
  const deleteField = (id) => {
    const deleteRecursive = (items) => {
      return items.filter(item => {
        if (item.id === id) return false
        if (item.children && item.children.length > 0) {
          item.children = deleteRecursive(item.children)
        }
        return true
      })
    }
    onChange(deleteRecursive(fields))
  }

  // 切换展开
  const toggleExpand = (id) => {
    if (expandedKeys.includes(id)) {
      setExpandedKeys(expandedKeys.filter(k => k !== id))
    } else {
      setExpandedKeys([...expandedKeys, id])
    }
  }

  // 开始添加子字段
  const startAddChild = (parentId) => {
    setAddingChildTo(parentId)
    setNewChildField({ name: '', type: 'keyword' })
    // 自动展开父节点
    if (!expandedKeys.includes(parentId)) {
      setExpandedKeys([...expandedKeys, parentId])
    }
  }

  // 取消添加子字段
  const cancelAddChild = () => {
    setAddingChildTo(null)
    setNewChildField({ name: '', type: 'keyword' })
  }

  // 确认添加子字段
  const confirmAddChild = (parentId) => {
    if (!newChildField.name.trim()) {
      message.warning('请输入子字段名')
      return
    }

    const parentField = findField(fields, parentId)
    if (!parentField) return

    if (parentField.children?.some(c => c.name === newChildField.name.trim())) {
      message.warning('子字段名已存在')
      return
    }

    const newChild = {
      id: Date.now() + Math.random(),
      name: newChildField.name.trim(),
      type: newChildField.type,
      props: {},
      children: [],
    }

    const addChildRecursive = (items) => {
      return items.map(item => {
        if (item.id === parentId) {
          return { ...item, children: [...(item.children || []), newChild] }
        }
        if (item.children && item.children.length > 0) {
          return { ...item, children: addChildRecursive(item.children) }
        }
        return item
      })
    }
    onChange(addChildRecursive(fields))
    setAddingChildTo(null)
    setNewChildField({ name: '', type: 'keyword' })
  }

  // 查找字段
  const findField = (items, id) => {
    for (const item of items) {
      if (item.id === id) return item
      if (item.children && item.children.length > 0) {
        const found = findField(item.children, id)
        if (found) return found
      }
    }
    return null
  }

  // 验证是否有空字段名
  const validateFields = (items) => {
    for (const item of items) {
      if (!item.name.trim()) {
        return { valid: false, name: '字段名不能为空' }
      }
      if (item.children && item.children.length > 0) {
        const childResult = validateFields(item.children)
        if (!childResult.valid) return childResult
      }
    }
    return { valid: true }
  }

  // 暴露验证方法
  useEffect(() => {
    if (onValidate) {
      onValidate(() => validateFields(fields))
    }
  }, [fields, onValidate])

  // 渲染单个字段
  const renderField = (field, depth = 0) => {
    const isContainer = field.type === 'nested' || field.type === 'object'
    const isExpanded = expandedKeys.includes(field.id)
    const hasChildren = field.children && field.children.length > 0
    const isAddingChildHere = addingChildTo === field.id

    return (
      <div key={field.id}>
        <div style={{ marginLeft: depth * 20 }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '8px 12px',
            background: '#fff',
            borderRadius: 6,
            marginBottom: 6,
            border: '1px solid #f0f0f0',
            flexWrap: 'wrap',
          }}>
            {/* 展开/收起按钮 */}
            {isContainer && hasChildren && (
              <Button
                type="text"
                size="small"
                icon={isExpanded ? <DownOutlined /> : <RightOutlined />}
                onClick={() => toggleExpand(field.id)}
                style={{ padding: '0 4px' }}
              />
            )}
            {!isContainer && <div style={{ width: 24 }} />}

            {/* 字段名 */}
            <Input
              value={field.name}
              onChange={e => updateField(field.id, { name: e.target.value })}
              style={{ width: 140, fontWeight: 500 }}
              size="small"
            />

            {/* 类型 */}
            <select
              value={field.type}
              onChange={e => updateField(field.id, { type: e.target.value })}
              style={{ width: 110, height: 28, borderRadius: 4, border: '1px solid #d9d9d9', paddingLeft: 8 }}
            >
              {FIELD_TYPES.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>

            <FieldTypeTag type={field.type} />

            {/* 其他属性 */}
            {(field.type === 'keyword' || field.type === 'text') && (
              <InputNumber
                placeholder="ignore_above"
                value={field.props?.ignore_above}
                onChange={v => updateField(field.id, {
                  props: { ...field.props, ignore_above: v }
                })}
                style={{ width: 90 }}
                size="small"
              />
            )}

            {(field.type === 'integer' || field.type === 'long' || field.type === 'double' || field.type === 'float' || field.type === 'date' || field.type === 'text') && (
              <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: '#666' }}>
                <input
                  type="checkbox"
                  checked={field.props?.ignore_malformed || false}
                  onChange={e => updateField(field.id, {
                    props: { ...field.props, ignore_malformed: e.target.checked }
                  })}
                />
                ignore_malformed
              </label>
            )}

            {field.type === 'text' && (
              <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: '#666' }}>
                <input
                  type="checkbox"
                  checked={field.props?.norms === false}
                  onChange={e => updateField(field.id, {
                    props: { ...field.props, norms: e.target.checked ? false : undefined }
                  })}
                />
                norms
              </label>
            )}

            <div style={{ flex: 1 }} />

            {/* 操作按钮 */}
            {isContainer && (
              <Button type="link" size="small" onClick={() => startAddChild(field.id)}>+子字段</Button>
            )}
            <Button type="text" size="small" danger icon={<DeleteOutlined />} onClick={() => deleteField(field.id)} />
          </div>

          {/* 添加子字段输入行 */}
          {isAddingChildHere && (
            <div style={{
              marginLeft: 24,
              marginBottom: 6,
              padding: '8px 12px',
              background: '#e6f7ff',
              borderRadius: 6,
              border: '1px dashed #1890ff',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}>
              <Input
                placeholder="子字段名"
                value={newChildField.name}
                onChange={e => setNewChildField({ ...newChildField, name: e.target.value })}
                onPressEnter={() => confirmAddChild(field.id)}
                style={{ width: 140 }}
                size="small"
                autoFocus
              />
              <select
                value={newChildField.type}
                onChange={e => setNewChildField({ ...newChildField, type: e.target.value })}
                style={{ width: 110, height: 28, borderRadius: 4, border: '1px solid #d9d9d9', paddingLeft: 8 }}
              >
                {FIELD_TYPES.map(t => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
              <Button type="primary" size="small" onClick={() => confirmAddChild(field.id)}>确定</Button>
              <Button size="small" onClick={cancelAddChild}>取消</Button>
            </div>
          )}
        </div>

        {/* 子字段 */}
        {isContainer && isExpanded && hasChildren && (
          <div style={{ marginTop: 4 }}>
            {field.children.map(child => renderField(child, depth + 1))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div>
      {/* 添加字段 */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 12, alignItems: 'center', background: '#fafafa', padding: 12, borderRadius: 8 }}>
        <Input
          placeholder="字段名"
          value={newField.name}
          onChange={e => setNewField({ ...newField, name: e.target.value })}
          onPressEnter={addField}
          style={{ width: 160 }}
          size="small"
        />
        <select
          value={newField.type}
          onChange={e => setNewField({ ...newField, type: e.target.value })}
          style={{ width: 110, height: 28, borderRadius: 4, border: '1px solid #d9d9d9', paddingLeft: 8 }}
        >
          {FIELD_TYPES.map(t => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
        <Button type="primary" size="small" icon={<PlusOutlined />} onClick={addField}>添加</Button>
      </div>

      {/* 字段列表 */}
      {fields.length > 0 ? (
        <div style={{ maxHeight: 360, overflow: 'auto' }}>
          {fields.map(field => renderField(field))}
        </div>
      ) : (
        <div style={{ textAlign: 'center', color: '#999', padding: 40, background: '#fafafa', borderRadius: 8 }}>
          暂无字段，请点击上方"添加"按钮
        </div>
      )}
    </div>
  )
}

// 引导编辑弹窗
const GuideModal = ({ visible, jsonContent, onCancel, onOk }) => {
  const [guideSubTab, setGuideSubTab] = useState('fields') // 'fields' | 'settings' | 'advanced'
  const [jsonError, setJsonError] = useState(null)
  const validateRef = useRef(null)

  // 引导模式表单数据
  const [guideData, setGuideData] = useState({
    shards: 1,
    replicas: 0,
    dynamic: false,
    fields: [],
    advancedSettings: '',
  })

  // 递归解析字段定义
  const parseFieldDefinition = (name, def, parentPath = '') => {
    const field = {
      id: Date.now() + Math.random() + Math.random(),
      name,
      type: def.type || 'keyword',
      props: {},
      children: [],
      path: parentPath ? `${parentPath}.${name}` : name,
    }

    // 解析属性
    if (def.ignore_above !== undefined) {
      field.props.ignore_above = def.ignore_above
    }
    if (def.ignore_malformed !== undefined) {
      field.props.ignore_malformed = def.ignore_malformed
    }
    if (def.norms !== undefined) {
      field.props.norms = def.norms
    }
    if (def.fields) {
      field.props.fields = def.fields
    }

    // 解析子字段 (nested/object)
    if (def.properties) {
      Object.entries(def.properties).forEach(([childName, childDef]) => {
        field.children.push(parseFieldDefinition(childName, childDef, field.path))
      })
    }

    return field
  }

  // 递归生成字段定义
  const generateFieldDefinition = (field) => {
    const def = { type: field.type }

    // 添加属性
    if (field.props.ignore_above !== undefined && field.props.ignore_above !== '') {
      def.ignore_above = Number(field.props.ignore_above)
    }
    if (field.props.ignore_malformed !== undefined) {
      def.ignore_malformed = field.props.ignore_malformed
    }
    if (field.props.norms !== undefined && field.props.norms !== '') {
      def.norms = field.props.norms === 'false' ? false : field.props.norms
    }
    if (field.props.fields) {
      def.fields = field.props.fields
    }

    // 添加子字段
    if ((field.type === 'nested' || field.type === 'object') && field.children && field.children.length > 0) {
      def.properties = {}
      field.children.forEach(child => {
        def.properties[child.name] = generateFieldDefinition(child)
      })
    }

    return def
  }

  // 解析 JSON 为引导数据
  const parseJsonToGuide = (json) => {
    try {
      const obj = JSON.parse(json)
      const mappings = obj.mappings || {}
      const settings = obj.settings || {}
      const properties = mappings.properties || {}

      const fields = Object.entries(properties).map(([name, def]) =>
        parseFieldDefinition(name, def)
      )

      // 提取高级设置
      const { number_of_shards, number_of_replicas, ...restSettings } = settings
      const advancedSettings = Object.keys(restSettings).length > 0
        ? JSON.stringify({ ...restSettings }, null, 2)
        : ''

      return {
        shards: number_of_shards || 1,
        replicas: number_of_replicas || 0,
        dynamic: mappings.dynamic === 'true' || mappings.dynamic === true,
        fields,
        advancedSettings,
      }
    } catch {
      return null
    }
  }

  // 从引导数据生成 JSON
  const generateJsonFromGuide = () => {
    const properties = {}
    guideData.fields.forEach(field => {
      properties[field.name] = generateFieldDefinition(field)
    })

    // 合并高级设置
    let settings = {
      number_of_shards: guideData.shards,
      number_of_replicas: guideData.replicas,
    }
    if (guideData.advancedSettings.trim()) {
      try {
        const advanced = JSON.parse(guideData.advancedSettings)
        settings = { ...settings, ...advanced }
      } catch {
        message.warning('高级设置 JSON 格式错误，已忽略')
      }
    }

    return JSON.stringify({
      settings,
      mappings: {
        dynamic: guideData.dynamic,
        properties,
      },
    }, null, 2)
  }

  // 弹窗打开时解析 JSON
  useEffect(() => {
    if (visible) {
      const parsed = parseJsonToGuide(jsonContent)
      if (parsed) {
        setGuideData(parsed)
        setJsonError(null)
      } else {
        setJsonError('JSON 格式错误，无法解析')
      }
      setGuideSubTab('fields')
    }
  }, [visible, jsonContent])

  const handleOk = () => {
    if (jsonError) {
      message.error('JSON 格式错误，无法应用')
      return
    }
    // 验证字段名
    if (validateRef.current) {
      const result = validateRef.current()
      if (!result.valid) {
        message.warning(result.name)
        return
      }
    }
    const newJson = generateJsonFromGuide()
    onOk(newJson)
  }

  return (
    <Modal
      title="引导编辑"
      open={visible}
      onCancel={onCancel}
      onOk={handleOk}
      width={750}
      okText="确定"
      cancelText="取消"
    >
      {jsonError ? (
        <div style={{ color: '#ff4d4f', padding: 20, textAlign: 'center' }}>
          {jsonError}
        </div>
      ) : (
        <div>
          {/* 子Tab切换 */}
          <div style={{ marginBottom: 12, display: 'flex', gap: 8 }}>
            <Button
              type={guideSubTab === 'fields' ? 'primary' : 'default'}
              onClick={() => setGuideSubTab('fields')}
            >
              字段定义 ({guideData.fields.length})
            </Button>
            <Button
              type={guideSubTab === 'settings' ? 'primary' : 'default'}
              onClick={() => setGuideSubTab('settings')}
            >
              索引设置
            </Button>
            <Button
              type={guideSubTab === 'advanced' ? 'primary' : 'default'}
              onClick={() => setGuideSubTab('advanced')}
            >
              高级设置
            </Button>
          </div>

          {/* 字段定义 */}
          {guideSubTab === 'fields' && (
            <TreeFieldEditor
              fields={guideData.fields}
              onChange={(fields) => setGuideData({ ...guideData, fields })}
              onValidate={(fn) => { validateRef.current = fn }}
            />
          )}

          {/* 索引设置 */}
          {guideSubTab === 'settings' && (
            <div style={{ background: '#fafafa', padding: 16, borderRadius: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: 16 }}>
                <span style={{ width: 80, color: '#666' }}>分片数</span>
                <InputNumber
                  min={1}
                  max={20}
                  value={guideData.shards}
                  onChange={(v) => setGuideData({ ...guideData, shards: v || 1 })}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: 16 }}>
                <span style={{ width: 80, color: '#666' }}>副本数</span>
                <InputNumber
                  min={0}
                  max={5}
                  value={guideData.replicas}
                  onChange={(v) => setGuideData({ ...guideData, replicas: v || 0 })}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: 16 }}>
                <span style={{ width: 80, color: '#666' }}>动态映射</span>
                <Switch
                  checked={guideData.dynamic}
                  onChange={(v) => setGuideData({ ...guideData, dynamic: v })}
                />
              </div>
            </div>
          )}

          {/* 高级设置 */}
          {guideSubTab === 'advanced' && (
            <div>
              <div style={{ marginBottom: 8, color: '#666', fontSize: 13 }}>
                自定义 settings 配置（JSON格式，将与分片数、副本数合并）
              </div>
              <Editor
                height={280}
                defaultLanguage="json"
                value={guideData.advancedSettings}
                onChange={(v) => setGuideData({ ...guideData, advancedSettings: v || '' })}
                theme="vs"
                options={{
                  minimap: { enabled: false },
                  fontSize: 13,
                  lineNumbers: 'on',
                  automaticLayout: true,
                  scrollBeyondLastLine: false,
                  tabSize: 2,
                }}
              />
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}

// 模板编辑Drawer
const TemplateDrawer = ({ visible, template, groups, defaultGroupId, onClose, onSave, importData: externalImportData }) => {
  const [form] = Form.useForm()
  const [mappingJson, setMappingJson] = useState(defaultMappingJson)
  const [jsonError, setJsonError] = useState(null)
  const [guideModalVisible, setGuideModalVisible] = useState(false)
  const [indexType, setIndexType] = useState('array')
  const [aliasMode, setAliasMode] = useState('read,write')

  // 初始化
  useEffect(() => {
    if (visible) {
      if (externalImportData) {
        form.resetFields()
        form.setFieldsValue({
          name: externalImportData.name,
          description: externalImportData.description || '',
          groupId: defaultGroupId,
          indexName: externalImportData.name,
        })
        setMappingJson(externalImportData.mappingJson || defaultMappingJson)
        setIndexType('array')
      } else if (template) {
        form.setFieldsValue({
          name: template.name,
          description: template.description || '',
          groupId: template.groupId,
          indexName: template.indexName || '',
          indexType: template.indexType || 'array',
          dateInterval: template.dateInterval || 30,
          sliceStart: template.sliceStart ?? 0,
          sliceEnd: template.sliceEnd ?? 9,
        })
        setMappingJson(template.mappingJson || defaultMappingJson)
        setIndexType(template.indexType || 'array')
        setAliasMode(template.aliasMode || 'read,write')
      } else {
        form.resetFields()
        form.setFieldsValue({ groupId: defaultGroupId })
        setMappingJson(defaultMappingJson)
        setIndexType('array')
        setAliasMode('read,write')
      }
      setJsonError(null)
    }
  }, [visible, template, externalImportData, defaultGroupId, form])

  // 索引类型变化
  const handleIndexTypeChange = (type) => {
    setIndexType(type)
  }

  // 校验 JSON
  const handleJsonChange = (v) => {
    setMappingJson(v || '')
    if (!v?.trim()) {
      setJsonError(null)
      return
    }
    try {
      JSON.parse(v)
      setJsonError(null)
    } catch (e) {
      setJsonError(e.message)
    }
  }

  // 引导编辑确定
  const handleGuideOk = (newJson) => {
    setMappingJson(newJson)
    setGuideModalVisible(false)
    message.success('已应用引导编辑结果')
  }

  // 保存
  const handleSave = async () => {
    try {
      await form.validateFields()
    } catch {
      return
    }

    if (jsonError) {
      message.error('JSON 格式错误，请修正后再保存')
      return
    }

    if (!mappingJson.trim()) {
      message.error('请输入 Mapping JSON')
      return
    }

    try {
      JSON.parse(mappingJson)
    } catch {
      message.error('JSON 格式错误')
      return
    }

    const values = form.getFieldsValue()
    onSave({
      name: values.name,
      description: values.description || '',
      groupId: values.groupId,
      indexName: values.indexName || '',
      indexType: values.indexType,
      dateInterval: values.dateInterval || 30,
      sliceStart: values.sliceStart ?? 0,
      sliceEnd: values.sliceEnd ?? 9,
      aliasMode: aliasMode,
      mappingJson,
    })
    onClose()
  }

  return (
    <>
      <Drawer
        title={template || externalImportData ? '编辑模板' : '新建模板'}
        placement="right"
        width={820}
        visible={visible}
        onClose={onClose}
        footer={
          <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
            <Button onClick={onClose}>取消</Button>
            <Button type="primary" onClick={handleSave}>保存</Button>
          </Space>
        }
      >
        {/* 模板基本信息 */}
        <Form form={form} layout="vertical">
          <Form.Item label="模板名称" name="name" rules={[{ required: true, message: '请输入模板名称' }]}>
            <Input placeholder="如：调用记录索引" />
          </Form.Item>
          <Form.Item label="所属模版组" name="groupId" extra="未选择时归入未分组；停用的分组不能接收新模板。">
            <Select allowClear placeholder="未分组" options={groups.filter(group => group.status === 'enabled' || group.id === template?.groupId).map(group => ({
              value: group.id,
              label: group.status === 'disabled' ? `${group.name}（已停用）` : group.name,
              disabled: group.status === 'disabled' && group.id !== template?.groupId,
            }))} />
          </Form.Item>
          <Form.Item label="模板描述" name="description">
            <Input.TextArea rows={2} placeholder="描述此模板的用途" />
          </Form.Item>
        </Form>

        <Divider />

        {/* 索引配置 */}
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontWeight: 500, marginBottom: 12, color: '#17233d' }}>索引配置</div>
          <Form form={form} layout="vertical">
            <Form.Item label="索引名称" name="indexName" style={{ flex: 1 }}>
                <Input placeholder="如：invokerecord2" />
              </Form.Item>

            <Form.Item label="索引类型" name="indexType" initialValue="array">
              <Select onChange={handleIndexTypeChange}>
                {INDEX_TYPES.map(t => (
                  <Select.Option key={t.value} value={t.value}>
                    {t.label} <span style={{ color: '#999', fontSize: 12 }}>({t.description})</span>
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>

            {indexType === 'array' && (
              <Form.Item label="日期间隔（天）" name="dateInterval" initialValue={30} tooltip="每个索引覆盖的天数">
                <InputNumber min={1} max={365} style={{ width: '100%' }} />
              </Form.Item>
            )}

            {indexType === 'num' && (
              <Space>
                <Form.Item label="切片起始" name="sliceStart" initialValue={0} style={{ width: 100 }}>
                  <InputNumber min={0} max={99} style={{ width: '100%' }} />
                </Form.Item>
                <span style={{ padding: '0 8px', marginTop: 20 }}>~</span>
                <Form.Item label="切片结束" name="sliceEnd" initialValue={9} style={{ width: 100 }}>
                  <InputNumber min={0} max={99} style={{ width: '100%' }} />
                </Form.Item>
              </Space>
            )}

            <Form.Item label="创建别名">
              <Checkbox.Group
                value={aliasMode.split(',').filter(Boolean)}
                onChange={(values) => setAliasMode(values.join(','))}
                options={[
                  { label: '读别名', value: 'read' },
                  { label: '写别名', value: 'write' },
                ]}
              />
            </Form.Item>
          </Form>
        </div>

        <Divider />

        {/* 工具栏 */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <span style={{ color: '#666', fontSize: 13 }}>Mapping JSON</span>
          <Button icon={<EditOutlined />} onClick={() => setGuideModalVisible(true)}>
            引导编辑
          </Button>
        </div>

        {/* JSON 编辑器 */}
        <Editor
          height={320}
          defaultLanguage="json"
          value={mappingJson}
          onChange={handleJsonChange}
          theme="vs"
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            lineNumbers: 'on',
            automaticLayout: true,
            scrollBeyondLastLine: false,
            formatOnPaste: true,
            tabSize: 2,
          }}
        />
        {jsonError && (
          <div style={{ color: '#ff4d4f', fontSize: 12, marginTop: 8 }}>
            JSON 格式错误：{jsonError}
          </div>
        )}
      </Drawer>

      {/* 引导编辑弹窗 */}
      <GuideModal
        visible={guideModalVisible}
        jsonContent={mappingJson}
        onCancel={() => setGuideModalVisible(false)}
        onOk={handleGuideOk}
      />
    </>
  )
}

const BatchImportModal = ({ open, items, groups, defaultGroupId, result, loading, onClose, onSubmit, onAddFiles }) => {
  const [form] = Form.useForm()
  const [indexType, setIndexType] = useState('array')
  const validItems = items.filter(item => item.valid)

  useEffect(() => {
    if (!open || result) return
    form.setFieldsValue({ groupId: defaultGroupId, indexType: 'one', dateInterval: 30, aliasMode: ['read', 'write'] })
    setIndexType('one')
  }, [open, result, defaultGroupId, form])

  const resultColumns = [
    { title: '文件', dataIndex: 'fileName', ellipsis: true },
    { title: '模板名称', dataIndex: 'name', ellipsis: true },
    { title: '结果', width: 100, render: (_, item) => item.success ? <Tag color="green">成功</Tag> : <Tag color="red">失败</Tag> },
    { title: '失败原因', dataIndex: 'errorMessage', ellipsis: true, render: value => value || '-' },
  ]
  const handleAddFiles = (file, fileList) => {
    if (file.uid === fileList[fileList.length - 1]?.uid) onAddFiles(fileList)
    return false
  }
  return <Modal title="批量导入模版" open={open} width={1240} onCancel={onClose} style={{ top: 24 }}
    styles={{ body: { overflow: 'hidden', padding: 24, background: '#f6f8fc' } }}
    footer={result ? <Button type="primary" onClick={onClose}>完成</Button> : <Space><Button onClick={onClose}>取消</Button><Button type="primary" disabled={!validItems.length} loading={loading} onClick={() => form.validateFields().then(onSubmit)}>导入 {validItems.length} 个合格模版</Button></Space>}>
    {result ? <>
      <div style={{ marginBottom: 16, color: '#596780' }}>导入完成：成功 {result.successCount} 个，失败 {result.failedCount} 个。</div>
      <Table rowKey={(row, index) => `${row.fileName}-${index}`} dataSource={result.items || []} columns={resultColumns} pagination={false} size="small" scroll={{ y: 360 }} />
    </> : <>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.35fr) minmax(320px, .9fr)', gap: 28, alignItems: 'start' }}>
        <div style={{ minWidth: 0, padding: 24, background: '#fff', border: '1px solid #e3e9f3', borderRadius: 16 }}>
          <div style={{ fontSize: 20, fontWeight: 600, color: '#223451', marginBottom: 20 }}>导入文件</div>
          <Upload.Dragger accept=".json" multiple showUploadList={false} beforeUpload={handleAddFiles} style={{ height: 50, padding: '6px 12px', borderColor: '#8cb6ff', background: '#f4f8ff', borderRadius: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, color: '#3677de', fontSize: 15, fontWeight: 500 }}>
              <UploadOutlined style={{ fontSize: 18 }} />
              <span>选择多个 .json 文件或拖拽至此处</span>
            </div>
          </Upload.Dragger>
          <div style={{ height: 180, marginTop: 14, overflowY: 'auto', paddingRight: 4 }}>
            {items.map(item => <div key={item.fileUid || item.fileName} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 48, borderBottom: '1px solid #edf1f7' }}>
              <FileTextOutlined style={{ color: '#526887' }} />
              <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#243756', fontSize: 16 }}>{item.fileName}</span>
              {item.valid ? <Tag color="green">解析成功</Tag> : <Tag color="error">{item.errorMessage}</Tag>}
            </div>)}
          </div>
          <div style={{ marginTop: 16, color: '#71829d', fontSize: 15 }}>已选择 {items.length} 个文件：{validItems.length} 个可导入，{items.length - validItems.length} 个将跳过。</div>
        </div>
        <div style={{ padding: 24, background: '#fff', border: '1px solid #e3e9f3', borderRadius: 16 }}>
          <div style={{ fontSize: 20, fontWeight: 600, color: '#223451', marginBottom: 20 }}>统一配置</div>
          <Form form={form} layout="vertical">
            <Form.Item name="groupId" label="目标模版组">
              <Select allowClear placeholder="未分组" options={groups.filter(group => group.status === 'enabled').map(group => ({ value: group.id, label: group.name }))} />
            </Form.Item>
            <Form.Item name="indexType" label="索引类型" rules={[{ required: true, message: '请选择索引类型' }]}>
              <Select onChange={setIndexType} options={INDEX_TYPES.map(type => ({ value: type.value, label: type.label }))} />
            </Form.Item>
            {indexType === 'array' && <Form.Item name="dateInterval" label="日期间隔（天）" rules={[{ required: true, message: '请输入日期间隔' }]}><InputNumber min={1} max={365} style={{ width: '100%' }} /></Form.Item>}
            <Form.Item name="aliasMode" label="创建别名"><Checkbox.Group options={[{ label: '读别名', value: 'read' }, { label: '写别名', value: 'write' }]} /></Form.Item>
          </Form>
          <div style={{ color: '#8a9ab5', fontSize: 14, lineHeight: 1.7 }}>模板名称和索引名称默认使用各文件名；导入完成后可逐条查看处理结果。</div>
        </div>
      </div>
    </>}
  </Modal>
}

// 模板列表组件
export default function IndexTemplateManage({ onCreateIndex }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [drawerVisible, setDrawerVisible] = useState(false)
  const [editTemplate, setEditTemplate] = useState(null)
  const [importData, setImportData] = useState(null)
  const [groupFilter, setGroupFilter] = useState('all')
  const [groupModalOpen, setGroupModalOpen] = useState(false)
  const [editingGroup, setEditingGroup] = useState(null)
  const [groupForm] = Form.useForm()
  const [batchImportOpen, setBatchImportOpen] = useState(false)
  const [batchImportItems, setBatchImportItems] = useState([])
  const [batchImportResult, setBatchImportResult] = useState(null)

  const { data: templatesData, isLoading } = useQuery({
    queryKey: ['indexTemplates', search, groupFilter],
    queryFn: () => indexTemplateApi.list(search, typeof groupFilter === 'number' ? groupFilter : undefined, groupFilter === 'ungrouped'),
  })
  const templates = templatesData?.data || []
  const { data: groupsData } = useQuery({ queryKey: ['indexTemplateGroups'], queryFn: indexTemplateGroupApi.list })
  const groups = groupsData?.data || []

  const createMutation = useMutation({
    mutationFn: (data) => indexTemplateApi.create(data),
    onSuccess: () => {
      message.success('模板创建成功')
      queryClient.invalidateQueries({ queryKey: ['indexTemplates'] })
      setImportData(null)
    },
    onError: () => message.error('创建失败'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => indexTemplateApi.update(id, data),
    onSuccess: () => {
      message.success('模板更新成功')
      queryClient.invalidateQueries({ queryKey: ['indexTemplates'] })
    },
    onError: () => message.error('更新失败'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => indexTemplateApi.delete(id),
    onSuccess: () => {
      message.success('模板删除成功')
      queryClient.invalidateQueries({ queryKey: ['indexTemplates'] })
      setSelected(null)
    },
    onError: () => message.error('删除失败'),
  })

  const saveGroupMutation = useMutation({
    mutationFn: (data) => editingGroup ? indexTemplateGroupApi.update(editingGroup.id, data) : indexTemplateGroupApi.create(data),
    onSuccess: () => {
      message.success(editingGroup ? '模板组已更新' : '模板组已创建')
      queryClient.invalidateQueries({ queryKey: ['indexTemplateGroups'] })
      setGroupModalOpen(false)
      setEditingGroup(null)
    },
    onError: (error) => message.error(error.response?.data?.message || '保存模板组失败'),
  })
  const deleteGroupMutation = useMutation({
    mutationFn: indexTemplateGroupApi.delete,
    onSuccess: (_, id) => {
      message.success('模板组已删除，原组内模板已移至未分组')
      if (groupFilter === id) setGroupFilter('all')
      queryClient.invalidateQueries({ queryKey: ['indexTemplateGroups'] })
      queryClient.invalidateQueries({ queryKey: ['indexTemplates'] })
    },
    onError: (error) => message.error(error.response?.data?.message || '删除模板组失败'),
  })

  const batchImportMutation = useMutation({
    mutationFn: indexTemplateApi.batchCreate,
    onSuccess: (response) => {
      const result = response.data
      setBatchImportResult(result)
      queryClient.invalidateQueries({ queryKey: ['indexTemplates'] })
      queryClient.invalidateQueries({ queryKey: ['indexTemplateGroups'] })
      message.success(`批量导入完成：成功 ${result.successCount} 个，失败 ${result.failedCount} 个`)
    },
    onError: (error) => message.error(error.response?.data?.message || '批量导入失败'),
  })

  const readImportFile = (file) => new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = (event) => {
      const name = file.name.replace(/\.json$/i, '')
      try {
        const json = JSON.parse(event.target.result)
        resolve({ fileUid: file.uid, fileName: file.name, name, indexName: name, mappingJson: JSON.stringify(json, null, 2), valid: true, errorMessage: '' })
      } catch {
        resolve({ fileUid: file.uid, fileName: file.name, name, indexName: name, mappingJson: '', valid: false, errorMessage: 'JSON 格式错误' })
      }
    }
    reader.onerror = () => resolve({ fileUid: file.uid, fileName: file.name, name: file.name.replace(/\.json$/i, ''), indexName: '', mappingJson: '', valid: false, errorMessage: '文件读取失败' })
    reader.readAsText(file)
  })
  const handleSingleImport = (file) => {
    readImportFile(file).then(item => {
      if (!item.valid) {
        message.error(`${item.fileName}：${item.errorMessage}`)
        return
      }
      setEditTemplate(null)
      setImportData({ name: item.name, indexName: item.indexName, mappingJson: item.mappingJson })
      setDrawerVisible(true)
    })
    return false
  }
  const addBatchFiles = (fileList, replace = false) => {
    Promise.all(fileList.map(readImportFile)).then(parsedItems => {
      setBatchImportItems(previousItems => {
        const mergedItems = replace ? parsedItems : [...previousItems, ...parsedItems]
        return [...new Map(mergedItems.map(item => [item.fileUid || item.fileName, item])).values()]
      })
      setBatchImportResult(null)
      setBatchImportOpen(true)
    })
  }
  const handleBatchFileSelect = (file, fileList) => {
    if (file.uid !== fileList[fileList.length - 1]?.uid) return false
    addBatchFiles(fileList, true)
    return false
  }
  const submitBatchImport = (values) => {
    batchImportMutation.mutate({
      groupId: values.groupId,
      indexType: values.indexType,
      dateInterval: values.indexType === 'array' ? values.dateInterval : null,
      aliasMode: (values.aliasMode || []).join(','),
      items: batchImportItems.filter(item => item.valid).map(({ fileName, name, indexName, mappingJson }) => ({ fileName, name, indexName, mappingJson })),
    })
  }

  const handleCreate = () => {
    setEditTemplate(null)
    setImportData(null)
    setDrawerVisible(true)
  }
  const handleEdit = (template) => {
    setEditTemplate(template)
    setImportData(null)
    setDrawerVisible(true)
  }
  const handleCreateIndex = () => {
    if (!selected) { message.warning('请先选择一个模板'); return }
    if (onCreateIndex) {
      onCreateIndex(selected)
      return
    }
    navigate(`/index/create?templateId=${selected.id}`, { state: { templateId: selected.id } })
  }
  const handleSaveTemplate = (data) => {
    if (editTemplate?.id) {
      updateMutation.mutate({ id: editTemplate.id, data })
    } else {
      createMutation.mutate(data)
    }
  }
  const handleDelete = (id) => { deleteMutation.mutate(id) }
  const openCreateGroup = () => { setEditingGroup(null); groupForm.setFieldsValue({ name: '', description: '', sortOrder: 0, status: 'enabled' }); setGroupModalOpen(true) }
  const openEditGroup = (group) => { setEditingGroup(group); groupForm.setFieldsValue(group); setGroupModalOpen(true) }
  const groupNameById = new Map(groups.map(group => [group.id, group]))
  const defaultGroupId = typeof groupFilter === 'number' && groups.some(group => group.id === groupFilter && group.status === 'enabled') ? groupFilter : undefined

  return (
    <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
      <div style={{ width: 230, flexShrink: 0, border: '1px solid #f0f0f0', borderRadius: 8, padding: 12, background: '#fff' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}><b>模版组</b><Button type="link" size="small" icon={<PlusOutlined />} onClick={openCreateGroup}>新建</Button></div>
        <Button type={groupFilter === 'all' ? 'primary' : 'text'} block style={{ textAlign: 'left', marginBottom: 4 }} onClick={() => setGroupFilter('all')}>全部模板</Button>
        <Button type={groupFilter === 'ungrouped' ? 'primary' : 'text'} block style={{ textAlign: 'left', marginBottom: 8 }} onClick={() => setGroupFilter('ungrouped')}>未分组</Button>
        <Divider style={{ margin: '8px 0' }} />
        {groups.map(group => <div key={group.id} style={{ display: 'flex', alignItems: 'center', marginBottom: 2 }}>
          <Button type={groupFilter === group.id ? 'primary' : 'text'} block style={{ flex: 1, textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis' }} onClick={() => setGroupFilter(group.id)}>{group.name}{group.status === 'disabled' ? '（停用）' : ''}</Button>
          <Button type="text" size="small" icon={<EditOutlined />} onClick={() => openEditGroup(group)} />
          <Popconfirm title="删除后，组内模板将移至未分组，确认继续？" onConfirm={() => deleteGroupMutation.mutate(group.id)}><Button type="text" size="small" danger icon={<DeleteOutlined />} /></Popconfirm>
        </div>)}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
          <Input.Search placeholder="搜索模板" style={{ width: 300 }} value={search} onChange={e => setSearch(e.target.value)} />
          <Space>
            {selected && <Button onClick={handleCreateIndex}>使用此模板创建索引</Button>}
            <Upload accept=".json" showUploadList={false} beforeUpload={handleSingleImport}><Button icon={<UploadOutlined />}>导入模版</Button></Upload>
            <Upload accept=".json" multiple showUploadList={false} beforeUpload={handleBatchFileSelect}><Button icon={<UploadOutlined />}>批量导入模版</Button></Upload>
            <Button type="primary" onClick={handleCreate}>+ 新建模板</Button>
          </Space>
        </div>

        {templates.length === 0 && !isLoading && <div style={{ textAlign: 'center', color: '#999', padding: 40 }}>暂无模板，请点击"新建模板"创建</div>}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
        {templates.map(template => (
          <div
            key={template.id}
            style={{
              border: '1px solid #f0f0f0',
              borderRadius: 8,
              padding: 12,
              cursor: 'pointer',
              borderColor: selected?.id === template.id ? '#126bfb' : '#f0f0f0',
              background: selected?.id === template.id ? '#e6f4ff' : '#fff',
            }}
            onClick={() => setSelected(template)}
          >
            <div style={{ fontSize: 14, fontWeight: 600, color: '#17233d', marginBottom: 4 }}>{template.name}</div>
            <div style={{ fontSize: 12, color: '#666', marginBottom: 8 }}>{template.description || '暂无描述'}</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
              <Tag color="blue">{template.indexName || '未命名'}</Tag>
              {template.groupId && <Tag color="cyan">{groupNameById.get(template.groupId)?.name || '已移除分组'}</Tag>}
              <Tag color={template.indexType === 'array' ? 'green' : template.indexType === 'num' ? 'purple' : 'gold'}>
                {template.indexType === 'array' ? '日期数组' : template.indexType === 'num' ? '切片' : template.indexType === 'month' ? '月度' : '单索引'}
              </Tag>
              {template.indexType === 'array' && <Tag>间隔{template.dateInterval || 30}天</Tag>}
              {template.indexType === 'num' && <Tag>{template.sliceStart ?? 0}-{template.sliceEnd ?? 9}</Tag>}
            </div>
            <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
              <Button size="small" onClick={e => { e.stopPropagation(); handleEdit(template) }}>编辑</Button>
              <Popconfirm title="确认删除？" onConfirm={() => handleDelete(template.id)}>
                <Button size="small" danger onClick={e => e.stopPropagation()}>删除</Button>
              </Popconfirm>
            </div>
          </div>
        ))}
        </div>
      </div>

      <TemplateDrawer
        visible={drawerVisible}
        template={editTemplate}
        importData={importData}
        groups={groups}
        defaultGroupId={defaultGroupId}
        onClose={() => { setDrawerVisible(false); setImportData(null) }}
        onSave={handleSaveTemplate}
      />
      <BatchImportModal open={batchImportOpen} items={batchImportItems} groups={groups} defaultGroupId={defaultGroupId} result={batchImportResult} loading={batchImportMutation.isPending} onSubmit={submitBatchImport} onAddFiles={addBatchFiles} onClose={() => { setBatchImportOpen(false); setBatchImportResult(null); setBatchImportItems([]) }} />
      <Modal title={editingGroup ? '编辑模版组' : '新建模版组'} open={groupModalOpen} onCancel={() => setGroupModalOpen(false)} onOk={() => groupForm.validateFields().then(values => saveGroupMutation.mutate(values))} confirmLoading={saveGroupMutation.isPending}>
        <Form form={groupForm} layout="vertical">
          <Form.Item name="name" label="分组名称" rules={[{ required: true, message: '请输入分组名称' }]}><Input maxLength={100} /></Form.Item>
          <Form.Item name="description" label="说明"><Input.TextArea rows={3} maxLength={500} /></Form.Item>
          <Form.Item name="sortOrder" label="排序"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="status" label="状态"><Select options={[{ value: 'enabled', label: '启用' }, { value: 'disabled', label: '停用' }]} /></Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
