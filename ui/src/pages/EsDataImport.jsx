import React, { useState, useRef, useMemo } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Space, Form, Select, Input, InputNumber, Upload, Modal, Table, message, Checkbox, Row, Col, Alert } from 'antd'
import { CloudUploadOutlined, EyeOutlined, CheckCircleOutlined, CloseCircleOutlined, FileTextOutlined } from '@ant-design/icons'
import { esServerApi, esIndexApi, dataImportApi } from '../api'
import { useNavigate } from 'react-router-dom'

const { Dragger } = Upload

export default function EsDataImport() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [form] = Form.useForm()
  const [importType, setImportType] = useState('json')
  const [previewVisible, setPreviewVisible] = useState(false)
  const [previewData, setPreviewData] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedServerId, setSelectedServerId] = useState(null)
  const [uploadedFile, setUploadedFile] = useState(null)
  const [fileContent, setFileContent] = useState('')
  const [skipError, setSkipError] = useState(true)
  const [autoCreateIndex, setAutoCreateIndex] = useState(false)
  const [overwrite, setOverwrite] = useState(true)

  // 服务器列表
  const { data: serversData } = useQuery({
    queryKey: ['esServers'],
    queryFn: esServerApi.list,
  })
  const servers = serversData?.data || []

  // 索引列表
  const { data: indicesData } = useQuery({
    queryKey: ['importIndices', selectedServerId],
    queryFn: () => selectedServerId ? esIndexApi.list(selectedServerId) : Promise.resolve({ data: [] }),
    enabled: !!selectedServerId,
  })
  const indices = indicesData?.data || []

  const importTypes = [
    { label: 'JSON文件', value: 'json' },
    { label: 'CSV文件', value: 'csv' },
    { label: 'SQL导出', value: 'sql' },
  ]

  const handleUpload = async () => {
    const values = await form.validateFields()
    if (!uploadedFile || !fileContent) {
      message.error('请先上传文件')
      return
    }
    if (!selectedServerId) {
      message.error('请选择服务器')
      return
    }
    if (!values.indexName) {
      message.error('请输入目标索引名')
      return
    }

    setLoading(true)
    try {
      const result = await dataImportApi.execute(selectedServerId, values.indexName, {
        content: fileContent,
        format: importType,
        idField: values.idField || '',
        createIndex: autoCreateIndex,
        overwrite: overwrite,
      })

      if (result.code !== 200 || !result.data?.id) {
        throw new Error(result.message || '提交导入任务失败')
      }
      message.success(`导入任务 #${result.data.id} 已提交，可在任务中心查看进度`)
      queryClient.invalidateQueries({ queryKey: ['localIndices'] })
      setUploadedFile(null)
      setFileContent('')
      form.resetFields(['fileName', 'fileSize'])
      navigate('/data/tasks')
    } catch (error) {
      message.error(error.message || '提交导入任务失败')
    } finally {
      setLoading(false)
    }
  }

  const handlePreview = async () => {
    if (!uploadedFile || !fileContent) {
      message.error('请先上传文件')
      return
    }

    try {
      const result = await dataImportApi.parse({
        content: fileContent,
        format: importType,
      })

      if (result.data?.success) {
        setPreviewData(result.data.data || [])
        setPreviewVisible(true)
      } else {
        message.error(result.data?.error || '预览失败')
      }
    } catch (error) {
      message.error('预览失败: ' + (error.message || ''))
    }
  }

  const handleFileChange = (info) => {
    const file = info.file
    if (!file) return

    const isJSON = importType === 'json'
    const isCSV = importType === 'csv'
    const isSQL = importType === 'sql'

    const validExt = (isJSON && file.name.endsWith('.json')) ||
                     (isCSV && file.name.endsWith('.csv')) ||
                     (isSQL && file.name.endsWith('.sql'))

    if (!validExt) {
      message.error(`不支持的文件类型，请上传 ${importType.toUpperCase()} 文件`)
      return
    }
    if (file.size > 100 * 1024 * 1024) {
      message.error('文件大小不能超过100MB')
      return
    }

    // 读取文件内容
    const reader = new FileReader()
    reader.onload = (e) => {
      const content = e.target.result
      setFileContent(content)
      setUploadedFile(file)
      message.info(`已选择文件: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)}MB)`)
      form.setFieldsValue({ fileName: file.name, fileSize: file.size })
    }
    reader.onerror = () => {
      message.error('读取文件失败')
    }
    reader.readAsText(file)
  }

  const columns = useMemo(() => {
    if (previewData.length === 0) return []
    const firstRow = previewData[0]
    const keys = Object.keys(firstRow)
    return keys.slice(0, 10).map((key) => ({
      title: key,
      dataIndex: key,
      key,
      width: 150,
      ellipsis: true,
      render: (text) => {
        if (text === null || text === undefined) return '-'
        if (typeof text === 'object') return JSON.stringify(text)
        return String(text)
      }
    }))
  }, [previewData])

  return (
    <div style={{ padding: 0 }}>
      <div style={{ background: '#fff', borderRadius: 8, padding: 24, marginBottom: 16 }}>
        <div style={{ fontWeight: 500, marginBottom: 16 }}>数据导入</div>
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item label="目标服务器" name="serverId" rules={[{ required: true, message: '请选择服务器' }]}>
                <Select
                  placeholder="请选择服务器"
                  onChange={(val) => setSelectedServerId(val)}
                  options={servers.map((s) => ({ label: s.name, value: s.id }))}
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item label="目标索引" name="indexName" rules={[{ required: true, message: '请输入目标索引名' }]}>
                <Select
                  placeholder="输入或选择索引"
                  showSearch
                  allowClear
                  options={indices.map((i) => ({ label: i.name, value: i.name }))}
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item label="导入类型" name="importType">
                <Select
                  value={importType}
                  onChange={(val) => {
                    setImportType(val)
                    setUploadedFile(null)
                    setFileContent('')
                  }}
                  options={importTypes}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item label="批量大小" name="batchSize" initialValue={1000}>
                <InputNumber min={100} max={5000} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item label="文档ID字段" name="idField">
                <Input placeholder="留空则自动生成ID" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item label="上传文件" name="file">
            <Dragger
              accept={importType === 'json' ? '.json' : importType === 'csv' ? '.csv' : '.sql'}
              showUploadList={false}
              beforeUpload={() => false}
              onChange={handleFileChange}
              style={{ padding: '40px 0' }}
            >
              <p style={{ fontSize: 48, color: '#126bfb', marginBottom: 16 }}>
                <CloudUploadOutlined />
              </p>
              <p style={{ fontSize: 16, marginBottom: 8 }}>
                点击或拖拽文件到此处上传
              </p>
              <p style={{ color: '#999' }}>
                支持 {importType.toUpperCase()} 格式，单文件不超过 100MB
              </p>
            </Dragger>
          </Form.Item>

          {uploadedFile && (
            <Alert
              type="info"
              icon={<FileTextOutlined />}
              message={`已选择: ${uploadedFile.name} (${(uploadedFile.size / 1024 / 1024).toFixed(2)}MB)`}
              style={{ marginBottom: 16 }}
              showIcon
            />
          )}

          <div style={{ background: '#fafafa', padding: 16, borderRadius: 4, marginBottom: 16 }}>
            <Space>
              <Checkbox checked={skipError} onChange={(e) => setSkipError(e.target.checked)}>跳过异常数据</Checkbox>
              <Checkbox checked={autoCreateIndex} onChange={(e) => setAutoCreateIndex(e.target.checked)}>自动创建索引</Checkbox>
              <Checkbox checked={overwrite} onChange={(e) => setOverwrite(e.target.checked)}>覆盖已有文档</Checkbox>
            </Space>
          </div>

          <Space>
            <Button
              type="primary"
              icon={<CloudUploadOutlined />}
              onClick={handleUpload}
              loading={loading}
              disabled={!uploadedFile}
            >
              开始导入
            </Button>
            <Button
              icon={<EyeOutlined />}
              onClick={handlePreview}
              disabled={!uploadedFile}
            >
              预览数据
            </Button>
          </Space>
        </Form>
      </div>

      <Modal
        title="数据预览"
        open={previewVisible}
        onCancel={() => setPreviewVisible(false)}
        footer={null}
        width={1000}
      >
        <div style={{ marginBottom: 16, display: 'flex', gap: 16, alignItems: 'center' }}>
          <span style={{ color: '#666' }}>文件: <strong>{uploadedFile?.name}</strong></span>
          <span style={{ color: '#666' }}>格式: <strong>{importType.toUpperCase()}</strong></span>
          <span style={{ color: '#52c41a' }}>共解析 {previewData.length} 条数据</span>
        </div>
        <Table
          dataSource={previewData}
          columns={columns}
          rowKey={(record, index) => index}
          size="small"
          scroll={{ x: 'max-content' }}
          pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (total) => `共 ${total} 条` }}
        />
      </Modal>
    </div>
  )
}
