import React, { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Card, Button, Space, Upload, message, Table, Tag, Divider, Modal, Form, Input, Alert } from 'antd'
import { UploadOutlined, FileTextOutlined, CheckCircleOutlined, AlertOutlined } from '@ant-design/icons'
import Editor from '@monaco-editor/react'
import { indexCreateApi, indexTemplateApi } from '../api'

// 示例 JSON
const SAMPLE_JSON = `{
  "mappings": {
    "properties": {
      "id": { "type": "keyword" },
      "name": { "type": "text" },
      "age": { "type": "integer" },
      "created_at": { "type": "date" }
    }
  },
  "settings": {
    "number_of_shards": 1,
    "number_of_replicas": 0
  }
}`

// 字段类型配置
const FIELD_TYPES = [
  { value: 'keyword', color: '#1890ff', bg: '#e6f4ff' },
  { value: 'text', color: '#fa8c16', bg: '#fff7e6' },
  { value: 'integer', color: '#ff4d4f', bg: '#fff1f0' },
  { value: 'long', color: '#ff4d4f', bg: '#fff1f0' },
  { value: 'double', color: '#52c41a', bg: '#f6ffed' },
  { value: 'float', color: '#52c41a', bg: '#f6ffed' },
  { value: 'date', color: '#722ed1', bg: '#f9f0ff' },
  { value: 'boolean', color: '#eb2f96', bg: '#fff0f6' },
  { value: 'nested', color: '#faad14', bg: '#fffbe6' },
  { value: 'object', color: '#2f54eb', bg: '#f0f5ff' },
]

// 字段类型标签
const FieldTypeTag = ({ type }) => {
  const config = FIELD_TYPES.find(t => t.value === type) || { color: '#999', bg: '#f5f5f5' }
  return (
    <Tag style={{ background: config.bg, color: config.color, border: 'none', fontWeight: 500 }}>
      {type}
    </Tag>
  )
}

// JSON 语法校验
const validateJson = (text) => {
  if (!text.trim()) return { valid: false, error: null }
  try {
    JSON.parse(text)
    return { valid: true, error: null }
  } catch (e) {
    return { valid: false, error: e.message }
  }
}

// 批量导入组件
export default function IndexImport({ onNavigateToCreate }) {
  const [form] = Form.useForm()
  const [content, setContent] = useState(SAMPLE_JSON)
  const [parsedData, setParsedData] = useState(null)
  const [saveModalVisible, setSaveModalVisible] = useState(false)
  const [templateName, setTemplateName] = useState('')

  const jsonValidation = validateJson(content)

  // 解析Mapping
  const parseMutation = useMutation({
    mutationFn: (mappingJson) => indexCreateApi.parseMapping(mappingJson),
    onSuccess: (res) => {
      if (res.code === 200 && res.data) {
        setParsedData({
          fields: res.data.fields || [],
          settings: res.data.settings || {},
        })
        const fieldCount = res.data.fields?.length || 0
        const hasSettings = res.data.settings && Object.keys(res.data.settings).length > 0
        message.success(`解析成功：${fieldCount} 个字段${hasSettings ? '，包含 settings 配置' : ''}`)
      } else {
        message.error('解析失败：' + (res.message || '数据格式错误'))
      }
    },
    onError: (err) => {
      message.error('解析失败：' + (err.message || 'JSON格式错误'))
    },
  })

  // 保存为模板
  const saveTemplateMutation = useMutation({
    mutationFn: (data) => indexTemplateApi.create(data),
    onSuccess: () => {
      message.success('模板保存成功')
      setSaveModalVisible(false)
      setTemplateName('')
    },
    onError: (err) => {
      message.error('保存失败：' + (err.message || '保存模板失败'))
    },
  })

  const handleParse = () => {
    if (!content.trim()) {
      message.warning('请输入或上传JSON')
      return
    }
    if (!jsonValidation.valid) {
      message.error('JSON格式错误：' + jsonValidation.error)
      return
    }
    try {
      const mappingJson = JSON.parse(content)
      parseMutation.mutate(mappingJson)
    } catch (e) {
      message.error('JSON格式错误：' + e.message)
    }
  }

  const handleUpload = (info) => {
    const file = info?.file
    const fileObj = file?.originFileObj || file
    if (!fileObj || typeof FileReader === 'undefined') return

    const reader = new FileReader()
    reader.onload = (e) => {
      const text = e.target.result
      setContent(text)
      try {
        const mappingJson = JSON.parse(text)
        parseMutation.mutate(mappingJson)
      } catch (e) {
        message.error('JSON格式错误')
      }
    }
    reader.readAsText(fileObj)
  }

  const handleSaveAsTemplate = () => {
    if (!templateName.trim()) {
      message.warning('请输入模板名称')
      return
    }
    if (!content.trim()) {
      message.warning('请先输入或上传 Mapping JSON')
      return
    }

    try {
      const mappingObj = JSON.parse(content)
      saveTemplateMutation.mutate({
        name: templateName,
        description: form.getFieldValue('description') || '从JSON导入',
        mappingJson: JSON.stringify(mappingObj, null, 2),
      })
    } catch (e) {
      message.error('JSON 格式错误')
    }
  }

  const handleReset = () => {
    setContent(SAMPLE_JSON)
    setParsedData(null)
    form.resetFields()
  }

  const handleCreateIndex = () => {
    if (!parsedData?.fields?.length) {
      message.warning('请先解析Mapping')
      return
    }
    if (onNavigateToCreate) {
      onNavigateToCreate(parsedData)
    } else {
      message.info('请到索引创建页面使用此模板')
    }
  }

  // 字段列配置
  const fieldColumns = [
    { title: '字段名', dataIndex: 'name', key: 'name', width: 180, ellipsis: true },
    { title: '类型', dataIndex: 'type', key: 'type', width: 110, render: (type) => <FieldTypeTag type={type} /> },
    {
      title: '子字段',
      dataIndex: 'children',
      key: 'children',
      width: 90,
      align: 'center',
      render: (children) => children?.length > 0 ? (
        <Tag color="blue">{children.length}个</Tag>
      ) : '-',
    },
    {
      title: '属性',
      dataIndex: 'props',
      key: 'props',
      render: (props) => {
        if (!props || Object.keys(props).length === 0) return '-'
        return Object.entries(props).map(([k, v]) => (
          <Tag key={k} style={{ margin: '2px' }}>{k}: {String(v)}</Tag>
        ))
      },
    },
  ]

  // 是否有自定义 settings
  const hasCustomSettings = parsedData?.settings && Object.keys(parsedData.settings).length > 0

  return (
    <div style={{ padding: '0 8px' }}>
      {/* 页面标题 */}
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ margin: 0, marginBottom: 8 }}>批量导入</h2>
        <p style={{ margin: 0, color: '#666', fontSize: 13 }}>
          导入现有的 Mapping JSON 定义，系统将自动解析并生成模板字段
        </p>
      </div>

      <div style={{ display: 'flex', gap: 16 }}>
        {/* 左侧：输入区域 */}
        <div style={{ flex: 1 }}>
          <Card
            title={<><FileTextOutlined /> Mapping JSON</>}
            extra={
              <Space size="middle">
                <Upload accept=".json" showUploadList={false} onChange={handleUpload}>
                  <Button icon={<UploadOutlined />}>上传文件</Button>
                </Upload>
                <Button onClick={handleReset}>重置</Button>
                <Button
                  type="primary"
                  onClick={handleParse}
                  loading={parseMutation.isPending}
                  disabled={!jsonValidation.valid}
                >
                  解析
                </Button>
              </Space>
            }
            styles={{ body: { padding: 0 } }}
          >
            <Editor
              height={420}
              defaultLanguage="json"
              value={content}
              onChange={(v) => setContent(v || '')}
              theme="vs"
              options={{
                minimap: { enabled: false },
                fontSize: 13,
                lineNumbers: 'on',
                automaticLayout: true,
                scrollBeyondLastLine: false,
                folding: true,
                formatOnPaste: true,
              }}
            />
          </Card>

          {/* JSON 状态提示 */}
          <div style={{ marginTop: 8 }}>
            {content.trim() && (
              jsonValidation.valid ? (
                <Alert message="JSON 格式正确" type="success" showIcon icon={<CheckCircleOutlined />} />
              ) : (
                <Alert
                  message={<><AlertOutlined /> JSON 格式错误</>}
                  description={jsonValidation.error}
                  type="error"
                  showIcon
                />
              )
            )}
          </div>
        </div>

        {/* 右侧：预览区域 */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* 字段预览 */}
          <Card
            title={<><CheckCircleOutlined /> 解析结果</>}
            extra={
              parsedData?.fields?.length > 0 && (
                <Tag color="success">{parsedData.fields.length} 个字段</Tag>
              )
            }
            styles={{ body: { padding: 0 } }}
          >
            {parsedData?.fields?.length > 0 ? (
              <Table
                dataSource={parsedData.fields}
                columns={fieldColumns}
                rowKey={(record, index) => record.name + '_' + index}
                pagination={false}
                size="small"
                scroll={{ y: 280 }}
              />
            ) : (
              <div style={{ textAlign: 'center', color: '#999', padding: '60px 20px' }}>
                <div style={{ fontSize: 48, marginBottom: 16, opacity: 0.3 }}>
                  <FileTextOutlined />
                </div>
                <p>请在左侧输入或上传 Mapping JSON</p>
                <p style={{ fontSize: 12 }}>支持包含 mappings 和 settings 的完整索引定义</p>
              </div>
            )}
          </Card>

          {/* 操作区域 */}
          {parsedData?.fields?.length > 0 && (
            <Card
              title="后续操作"
              extra={
                hasCustomSettings && (
                  <Tag color="purple">包含自定义 settings</Tag>
                )
              }
            >
              {hasCustomSettings && (
                <>
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ fontWeight: 500, marginBottom: 8 }}>Settings 配置</div>
                    <pre style={{
                      background: '#f5f5f5',
                      padding: 12,
                      borderRadius: 4,
                      fontSize: 12,
                      maxHeight: 150,
                      overflow: 'auto',
                      margin: 0
                    }}>
                      {JSON.stringify(parsedData.settings, null, 2)}
                    </pre>
                  </div>
                  <Divider style={{ margin: '12px 0' }} />
                </>
              )}
              <Divider style={{ margin: '12px 0' }} />
              <Space>
                <Button type="primary" onClick={() => setSaveModalVisible(true)}>
                  保存为模板
                </Button>
              </Space>
            </Card>
          )}
        </div>
      </div>

      {/* 保存模板弹窗 */}
      <Modal
        title="保存为模板"
        visible={saveModalVisible}
        onOk={handleSaveAsTemplate}
        onCancel={() => setSaveModalVisible(false)}
        confirmLoading={saveTemplateMutation.isPending}
      >
        <Form layout="vertical">
          <Form.Item label="模板名称" required>
            <Input
              value={templateName}
              onChange={e => setTemplateName(e.target.value)}
              placeholder="如：用户索引模板"
            />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={2} placeholder="描述此模板的用途" />
          </Form.Item>
          {jsonValidation.valid && (
            <Alert
              message="将保存完整的 Mapping JSON 到模板"
              type="info"
              showIcon
            />
          )}
        </Form>
      </Modal>
    </div>
  )
}