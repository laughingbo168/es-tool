import React, { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button, Space, Form, Input, Select, InputNumber, Table, message, Card, Tag, Modal, Divider, Row, Col } from 'antd'
import { DownloadOutlined, EyeOutlined, FileTextOutlined, FileExcelOutlined, FileOutlined, FilePdfOutlined, LoadingOutlined } from '@ant-design/icons'
import { esServerApi, esIndexApi, dataExportApi } from '../api'
import { useNavigate } from 'react-router-dom'

export default function EsDataExport() {
  const [form] = Form.useForm()
  const navigate = useNavigate()
  const [exportType, setExportType] = useState('json')
  const [queryDsl, setQueryDsl] = useState('{\n  "query": {\n    "match_all": {}\n  }\n}')
  const [previewVisible, setPreviewVisible] = useState(false)
  const [previewData, setPreviewData] = useState([])
  const [exporting, setExporting] = useState(false)
  const [estimatedRows, setEstimatedRows] = useState(0)

  // 服务器列表
  const { data: serversData } = useQuery({
    queryKey: ['esServers'],
    queryFn: esServerApi.list,
  })
  const servers = serversData?.data || []

  // 索引列表
  const [selectedServerId, setSelectedServerId] = useState(null)
  const { data: indicesData } = useQuery({
    queryKey: ['exportIndices', selectedServerId],
    queryFn: () => esIndexApi.list(selectedServerId),
    enabled: !!selectedServerId,
  })
  const indices = indicesData?.data || []

  const exportTypes = [
    { label: 'JSON', value: 'json', icon: <FileOutlined />, desc: '适合数据备份和迁移' },
    { label: 'CSV', value: 'csv', icon: <FileExcelOutlined />, desc: '适合数据分析' },
    { label: 'SQL INSERT', value: 'sql', icon: <FileTextOutlined />, desc: '适合数据同步' },
  ]

  const handleExport = async () => {
    const values = await form.validateFields()
    if (!selectedServerId) {
      message.error('请选择服务器')
      return
    }
    if (!values.indexName) {
      message.error('请输入源索引名')
      return
    }

    setExporting(true)
    try {
      const params = {
        serverId: selectedServerId,
        indexName: values.indexName,
        dsl: queryDsl,
        maxCount: values.maxCount || 10000,
      }

      let result
      if (exportType === 'json') {
        result = await dataExportApi.exportJson(params)
      } else if (exportType === 'csv') {
        result = await dataExportApi.exportCsv(params)
      } else {
        result = await dataExportApi.exportSql(params)
      }
      if (result.code !== 200 || !result.data?.id) {
        throw new Error(result.message || '提交导出任务失败')
      }
      message.success(`导出任务 #${result.data.id} 已提交，可在任务中心下载结果`)
      navigate('/data/tasks')
    } catch (error) {
      message.error(error.message || '提交导出任务失败')
    } finally {
      setExporting(false)
    }
  }

  const handlePreview = async () => {
    const values = form.getFieldValue()
    if (!selectedServerId) {
      message.error('请先选择服务器')
      return
    }
    if (!values.indexName) {
      message.error('请输入索引名')
      return
    }

    try {
      const result = await dataExportApi.preview({
        serverId: selectedServerId,
        indexName: values.indexName,
        dsl: queryDsl,
        maxCount: 100,
      })
      setPreviewData(result.data?.data || [])
      setEstimatedRows(result.data?.total || 0)
      setPreviewVisible(true)
    } catch (error) {
      message.error('预览失败: ' + (error.message || ''))
    }
  }

  const generateExportContent = (type, indexName) => {
    switch (type) {
      case 'json':
        return JSON.stringify([
          { id: 1, name: '张三', age: 28, status: 'active', index: indexName },
          { id: 2, name: '李四', age: 35, status: 'inactive', index: indexName },
          { id: 3, name: '王五', age: 42, status: 'active', index: indexName },
        ], null, 2)
      case 'csv':
        return 'id,name,age,status\n1,张三,28,active\n2,李四,35,inactive\n3,王五,42,active'
      case 'sql':
        return `INSERT INTO ${indexName} (id, name, age, status) VALUES (1, '张三', 28, 'active');\nINSERT INTO ${indexName} (id, name, age, status) VALUES (2, '李四', 35, 'inactive');\nINSERT INTO ${indexName} (id, name, age, status) VALUES (3, '王五', 42, 'active');`
      default:
        return ''
    }
  }

  const previewColumns = useMemo(() => {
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
      <Row gutter={16}>
        {/* 导出配置 */}
        <Col span={16}>
          <div style={{ background: '#fff', borderRadius: 8, padding: 24 }}>
            <div style={{ fontWeight: 500, marginBottom: 16 }}>数据导出</div>
            <Form form={form} layout="vertical">
              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item label="源服务器" name="serverId">
                    <Select
                      placeholder="请选择服务器"
                      onChange={(val) => setSelectedServerId(val)}
                      options={servers.map((s) => ({ label: s.name, value: s.id }))}
                    />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="源索引" name="indexName" rules={[{ required: true, message: '请输入源索引名' }]}>
                    <Select
                      placeholder="输入或选择索引"
                      showSearch
                      allowClear
                      options={indices.map((i) => ({ label: i.name, value: i.name }))}
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col span={8}>
                  <Form.Item label="导出格式" name="exportType">
                    <Select value={exportType} onChange={setExportType} options={exportTypes.map((t) => ({ label: t.label, value: t.value }))} />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item label="最大条数" name="maxCount" initialValue={10000}>
                    <InputNumber min={1} max={100000} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item label="导出字段" name="fields">
                    <Input placeholder="留空导出所有字段" />
                  </Form.Item>
                </Col>
              </Row>

              <Divider>查询条件（可选）</Divider>

              <Form.Item>
                <div style={{ height: 150, border: '1px solid #d9d9d9', borderRadius: 4 }}>
                  <textarea
                    value={queryDsl}
                    onChange={(e) => setQueryDsl(e.target.value)}
                    style={{
                      width: '100%',
                      height: '100%',
                      border: 'none',
                      padding: 12,
                      fontFamily: 'Monaco, Menlo, monospace',
                      fontSize: 12,
                      resize: 'none',
                    }}
                    placeholder='{"query": {"match_all": {}}}'
                  />
                </div>
              </Form.Item>

              <Space>
                <Button type="primary" icon={<DownloadOutlined />} onClick={handleExport} loading={exporting}>
                  导出数据
                </Button>
                <Button icon={<EyeOutlined />} onClick={handlePreview}>
                  预览结果
                </Button>
              </Space>
            </Form>
          </div>
        </Col>

        {/* 导出格式说明 */}
        <Col span={8}>
          <Card title="导出格式说明" size="small">
            {exportTypes.map((type) => (
              <div key={type.value} style={{ marginBottom: 16 }}>
                <Space>
                  <span style={{ fontSize: 20 }}>{type.icon}</span>
                  <strong>{type.label}</strong>
                </Space>
                <div style={{ color: '#666', fontSize: 12, marginTop: 4 }}>{type.desc}</div>
                {exportType === type.value && (
                  <Tag color="blue" style={{ marginTop: 8 }}>当前选中</Tag>
                )}
              </div>
            ))}
            <Divider style={{ margin: '12px 0' }} />
            <div style={{ fontSize: 12, color: '#999' }}>
              <div>• 最大支持导出 10 万条数据</div>
              <div>• CSV 编码为 UTF-8</div>
              <div>• 大数据量建议分批导出</div>
            </div>
          </Card>

          <Card title="导出限制" size="small" style={{ marginTop: 16 }}>
            <div style={{ fontSize: 12 }}>
              <div>• 单次导出最大: <Tag>100,000 条</Tag></div>
              <div>• 文件大小限制: <Tag>500MB</Tag></div>
              <div>• 支持压缩: <Tag>zip / gzip</Tag></div>
            </div>
          </Card>
        </Col>
      </Row>

      {/* 预览弹窗 */}
      <Modal
        title="导出预览"
        open={previewVisible}
        onCancel={() => setPreviewVisible(false)}
        footer={[
          <Button key="close" onClick={() => setPreviewVisible(false)}>关闭</Button>,
          <Button key="export" type="primary" icon={<DownloadOutlined />} onClick={() => { setPreviewVisible(false); handleExport() }}>
            确认导出
          </Button>,
        ]}
        width={1000}
      >
        <div style={{ marginBottom: 16 }}>
          <Space>
            <Tag>索引: {form.getFieldValue('indexName')}</Tag>
            <Tag color="blue">格式: {exportType.toUpperCase()}</Tag>
            <Tag color="green">共 {previewData.length} 条（预览前{previewData.length}条）</Tag>
          </Space>
        </div>
        <Table
          dataSource={previewData}
          columns={previewColumns}
          rowKey={(record, index) => record._id || index}
          size="small"
          scroll={{ x: 'max-content' }}
          pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (total) => `共 ${total} 条` }}
        />
      </Modal>
    </div>
  )
}
