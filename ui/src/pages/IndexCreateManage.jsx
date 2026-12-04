import React, { useEffect, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Card, Form, Select, Input, DatePicker, InputNumber, Button, Space, Table, Tag, message, Tabs, Alert, Divider, Checkbox, Progress, Popconfirm } from 'antd'
import { PlayCircleOutlined, EyeOutlined, ReloadOutlined } from '@ant-design/icons'
import { indexTemplateApi, esServerApi, indexCreateApi } from '../api'

const { RangePicker } = DatePicker

// 索引类型配置
const INDEX_TYPES = [
  { value: 'array', label: '日期数组索引', description: '按日期范围创建多个索引' },
  { value: 'one', label: '单索引', description: '创建单个索引' },
  { value: 'num', label: '切片索引', description: '创建多个数字切片索引' },
  { value: 'month', label: '月度索引', description: '按自然月创建索引' },
]

/**
 * 索引创建管理组件
 */
export default function IndexCreateManage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const [form] = Form.useForm()
  const [selectedTemplate, setSelectedTemplate] = useState(null)
  const [previewData, setPreviewData] = useState(null)
  const [aliasMode, setAliasMode] = useState('read,write')
  const [activeLogId, setActiveLogId] = useState(null)

  // 查询模板列表
  const { data: templatesData } = useQuery({
    queryKey: ['indexTemplates'],
    queryFn: () => indexTemplateApi.list(),
  })
  const templates = templatesData?.data || []

  // 查询服务器列表
  const { data: serversData } = useQuery({
    queryKey: ['esServers'],
    queryFn: esServerApi.list,
  })
  const servers = serversData?.data || []

  const { data: activeLogResponse } = useQuery({
    queryKey: ['indexCreateLog', activeLogId],
    queryFn: () => indexCreateApi.getLog(activeLogId),
    enabled: !!activeLogId,
    refetchInterval: (query) => {
      const log = query.state.data?.data
      return ['pending', 'running', 'cancelling'].includes(log?.status) || log?.rollbackStatus === 'rollback_running' ? 800 : false
    },
  })
  const activeLog = activeLogResponse?.data
  const { data: recentLogsResponse } = useQuery({
    queryKey: ['recentIndexCreateLog'],
    queryFn: () => indexCreateApi.getRecentLogs(1),
    refetchInterval: (query) => {
      const latest = query.state.data?.data?.[0]
      return ['pending', 'running', 'cancelling'].includes(latest?.status) || latest?.rollbackStatus === 'rollback_running' ? 1000 : false
    },
  })
  const latestLog = recentLogsResponse?.data?.[0]
  const displayedLog = activeLog || latestLog
  const isExecutionInProgress = displayedLog
    && (['pending', 'running', 'cancelling'].includes(displayedLog.status)
      || displayedLog.rollbackStatus === 'rollback_running')

  useEffect(() => {
    if (!activeLog || ['pending', 'running'].includes(activeLog.status)) return
    if (activeLog.status === 'success') {
      message.success('索引创建成功')
      setPreviewData(null)
      form.resetFields()
      setSelectedTemplate(null)
    }
  }, [activeLog?.status])

  // 预览索引创建
  const previewMutation = useMutation({
    mutationFn: (data) => indexCreateApi.preview(data),
    onSuccess: (res) => {
      if (res.code === 200) {
        setPreviewData(res.data)
        message.success('预览生成成功')
      } else {
        message.error(res.message || '预览生成失败')
      }
    },
    onError: (err) => {
      message.error('预览生成失败：' + err.message)
    },
  })

  // 执行索引创建
  const executeMutation = useMutation({
    mutationFn: (data) => indexCreateApi.execute(data),
    onSuccess: (res) => {
      if (res.code === 200 && res.data?.id) {
        setActiveLogId(res.data.id)
        message.success(`创建任务 #${res.data.id} 已提交，正在实时显示执行日志`)
      } else {
        message.error('索引创建提交失败：' + (res.message || '请查看创建日志'))
      }
    },
    onError: (err) => {
      message.error('索引创建失败：' + err.message)
    },
  })

  // 处理模板选择
  const handleTemplateChange = (templateId) => {
    const template = templates.find((t) => t.id === templateId)
    if (template) {
      setSelectedTemplate(template)
      setAliasMode(template.aliasMode || 'read,write')
      form.setFieldsValue({
        templateId: template.id,
        indexName: template.indexName || template.name,
        indexType: template.indexType || 'array',
        dateInterval: template.dateInterval || 30,
        sliceStart: template.sliceStart ?? 0,
        sliceEnd: template.sliceEnd ?? 9,
      })
    }
  }

  useEffect(() => {
    const templateId = Number(location.state?.templateId || searchParams.get('templateId'))
    if (!templateId || selectedTemplate?.id === templateId) return
    const template = templates.find((item) => item.id === templateId)
    if (!template) return
    handleTemplateChange(templateId)
    // 模板已带入表单，清理地址栏参数，用户可继续自由切换模板。
    navigate('/index/create', { replace: true, state: null })
  }, [templates, location.state?.templateId, searchParams, selectedTemplate?.id, navigate])

  // 生成预览
  const handlePreview = () => {
    const values = form.getFieldsValue()
    if (!values.serverId) {
      message.warning('请选择ES服务器')
      return
    }
    if (!values.indexName) {
      message.warning('请填写索引名称')
      return
    }

    // 格式化日期
    let startDate = '', endDate = ''
    if (values.dateRange && values.dateRange[0]) {
      startDate = values.dateRange[0].format('YYYYMMDD')
      endDate = values.dateRange[1] ? values.dateRange[1].format('YYYYMMDD') : startDate
    }

    previewMutation.mutate({
      ...values,
      startDate,
      endDate,
      templateId: selectedTemplate?.id,
      aliasMode,
    })
  }

  // 执行创建
  const handleExecute = () => {
    const values = form.getFieldsValue()
    if (!previewData) {
      message.warning('请先生成预览')
      return
    }

    // 格式化日期
    let startDate = '', endDate = ''
    if (values.dateRange && values.dateRange[0]) {
      startDate = values.dateRange[0].format('YYYYMMDD')
      endDate = values.dateRange[1] ? values.dateRange[1].format('YYYYMMDD') : startDate
    }

    executeMutation.mutate({
      ...values,
      startDate,
      endDate,
      templateId: selectedTemplate?.id,
      templateName: selectedTemplate?.name,
      mappingJson: selectedTemplate?.mappingJson,
      aliasMode,
    })
  }

  // 重置
  const handleReset = () => {
    form.resetFields()
    setSelectedTemplate(null)
    setPreviewData(null)
    setAliasMode('read,write')
  }

  const handleCancel = async () => {
    try {
      const result = await indexCreateApi.cancel(displayedLog?.id)
      if (result.code !== 200) throw new Error(result.message || '终止失败')
      message.success('已请求终止，当前 ES 操作完成后将停止')
    } catch (error) {
      message.error(error.message || '终止创建任务失败')
    }
  }

  const handleRollback = async () => {
    try {
      const result = await indexCreateApi.rollback(displayedLog?.id)
      if (result.code !== 200) throw new Error(result.message || '回滚失败')
      message.success('回滚任务已启动，正在实时显示进度')
    } catch (error) {
      message.error(error.message || '启动回滚失败')
    }
  }

  // 索引列表列配置
  const indexColumns = [
    {
      title: '索引名称',
      dataIndex: 'name',
      key: 'name',
      render: (val, record) => (
        <Space>
          <span style={{ fontFamily: 'monospace' }}>{val}</span>
          <Tag color={record.type === 'other' ? 'orange' : record.type === 'num' ? 'purple' : 'blue'}>
            {record.type === 'date' ? '日期索引' : record.type === 'other' ? 'Other' : record.type === 'num' ? '切片' : '单索引'}
          </Tag>
        </Space>
      ),
    },
  ]

  // 别名列表列配置
  const aliasColumns = [
    {
      title: '索引',
      dataIndex: 'index',
      key: 'index',
      width: 300,
      render: (val) => <code style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{val}</code>,
      onCell: (record) => ({ rowSpan: record.indexRowSpan ?? 1 }),
    },
    {
      title: '别名',
      dataIndex: 'alias',
      key: 'alias',
      width: 360,
      render: (val, record) => (
        <Space>
          <span style={{ fontFamily: 'monospace', whiteSpace: 'nowrap' }}>{val}</span>
          <Tag color={record.type === 'read' ? 'green' : 'blue'}>
            {record.type === 'read' ? '读' : '写'}
          </Tag>
        </Space>
      ),
    },
  ]

  const indexType = Form.useWatch('indexType', form)
  const isArrayType = indexType === 'array'
  const isNumType = indexType === 'num'
  const isOneType = indexType === 'one'
  const aliasRows = previewData?.aliases?.map((alias, index, aliases) => {
    const previous = aliases[index - 1]
    if (previous?.index === alias.index) {
      return { ...alias, indexRowSpan: 0 }
    }

    let indexRowSpan = 1
    while (aliases[index + indexRowSpan]?.index === alias.index) {
      indexRowSpan += 1
    }
    return { ...alias, indexRowSpan }
  }) || []

  const safeJsonLength = (value) => {
    try { return Array.isArray(JSON.parse(value || '[]')) ? JSON.parse(value || '[]').length : 0 }
    catch { return 0 }
  }

  return (
    <div style={{ padding: '0 8px' }}>
      {/* 页面标题 */}
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ margin: 0, marginBottom: 8 }}>索引创建</h2>
        <p style={{ margin: 0, color: '#666', fontSize: 13 }}>
          基于模板创建索引，支持日期数组索引、单索引、切片索引三种模式
        </p>
      </div>

      <div style={{ display: 'flex', gap: 16 }}>
        {/* 左侧：配置区域 */}
        <div style={{ width: 400 }}>
          <Card title="索引配置" size="small">
            <Form
              form={form}
              layout="vertical"
              initialValues={{
                indexType: 'array',
                dateInterval: 30,
                sliceStart: 0,
                sliceEnd: 9,
              }}
            >
              {/* 基础配置 */}
              <Form.Item label="选择模板" name="templateId">
                <Select
                  placeholder="选择模板（可选）"
                  allowClear
                  onChange={handleTemplateChange}
                  options={templates.map((t) => ({ label: t.name, value: t.id }))}
                />
              </Form.Item>

              <Form.Item label="ES服务器" name="serverId" rules={[{ required: true, message: '请选择ES服务器' }]}>
                <Select
                  placeholder="请选择ES服务器"
                  options={servers.map((s) => ({ label: s.name, value: s.id }))}
                />
              </Form.Item>

              <Divider style={{ margin: '12px 0' }}>索引配置</Divider>

              <Form.Item name="indexName" label="索引名称" rules={[{ required: true, message: '请输入索引名称' }]}>
                <Input placeholder="如：invokerecord2" />
              </Form.Item>

              <Form.Item name="indexPrefix" label="索引前缀" tooltip="索引名称前缀，将拼接在索引名称前，如：prod-">
                <Input placeholder="如：prod-" />
              </Form.Item>

              <Form.Item label="索引类型" name="indexType" rules={[{ required: true }]}>
                <Select options={INDEX_TYPES} />
              </Form.Item>

              {/* 日期范围配置（仅数组索引） */}
              {isArrayType && (
                <>
                  <Form.Item label="日期范围" name="dateRange">
                    <RangePicker
                      style={{ width: '100%' }}
                      format="YYYY-MM-DD"
                      placeholder={['开始日期', '结束日期']}
                    />
                  </Form.Item>

                  <Form.Item
                    label="日期间隔（天）"
                    name="dateInterval"
                    tooltip="每个索引覆盖的天数，如30天表示每月一个索引"
                  >
                    <InputNumber min={1} max={365} style={{ width: '100%' }} />
                  </Form.Item>
                </>
              )}

              {/* 切片配置（仅切片索引） */}
              {isNumType && (
                <>
                  <Space>
                    <Form.Item label="切片起始" name="sliceStart" rules={[{ required: true }]} style={{ width: 100 }}>
                      <InputNumber min={0} max={99} style={{ width: '100%' }} />
                    </Form.Item>
                    <span style={{ padding: '0 8px', marginTop: 20 }}>~</span>
                    <Form.Item label="切片结束" name="sliceEnd" rules={[{ required: true }]} style={{ width: 100 }}>
                      <InputNumber min={0} max={99} style={{ width: '100%' }} />
                    </Form.Item>
                  </Space>
                  <Alert
                    message="切片索引说明"
                    description="将创建 sliceStart 到 sliceEnd 范围的索引分片，如 0-9 表示创建10个分片索引"
                    type="info"
                    showIcon
                    style={{ marginBottom: 16 }}
                  />
                </>
              )}

              {/* 单索引提示 */}
              {isOneType && (
                <Alert
                  message="单索引说明"
                  description="将创建单个索引，不带日期后缀，适用于配置类、基础数据类索引"
                  type="info"
                  showIcon
                  style={{ marginBottom: 16 }}
                />
              )}

              {/* 创建别名 */}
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

              {/* 操作按钮 */}
              <Form.Item style={{ marginBottom: 0, marginTop: 16 }}>
                <Space>
                  <Button
                    icon={<EyeOutlined />}
                    onClick={handlePreview}
                    loading={previewMutation.isPending}
                  >
                    生成预览
                  </Button>
                  <Button
                    type="primary"
                    icon={<PlayCircleOutlined />}
                    onClick={handleExecute}
                    loading={executeMutation.isPending}
                    disabled={!previewData || ['pending', 'running', 'cancelling'].includes(displayedLog?.status)}
                  >
                    执行创建
                  </Button>
                  <Button icon={<ReloadOutlined />} onClick={handleReset}>
                    重置
                  </Button>
                </Space>
              </Form.Item>
            </Form>
          </Card>
        </div>

        {/* 右侧：预览区域 */}
        <div style={{ flex: 1 }}>
          <Card
            title="创建预览"
            extra={
              previewData && (
                <Tag color="blue">
                  {previewData.summary?.totalIndices} 个索引，{previewData.summary?.totalAliases} 个别名
                </Tag>
              )
            }
            styles={{ body: { padding: 0 } }}
          >
            {previewData ? (
              <Tabs
                defaultActiveKey="indices"
                items={[
                  {
                    key: 'indices',
                    label: '索引列表',
                    children: (
                      <Table
                        dataSource={previewData.indices}
                        columns={indexColumns}
                        rowKey="name"
                        pagination={false}
                        size="small"
                        scroll={{ y: 300 }}
                      />
                    ),
                  },
                  {
                    key: 'aliases',
                    label: '别名列表',
                    children: (
                      <Table
                        dataSource={aliasRows}
                        columns={aliasColumns}
                        rowKey={(record) => `${record.index}-${record.alias}`}
                        pagination={false}
                        size="small"
                        scroll={{ x: 'max-content', y: 300 }}
                      />
                    ),
                  },
                  {
                    key: 'summary',
                    label: '摘要信息',
                    children: (
                      <div style={{ padding: 16 }}>
                        <p><strong>索引名称：</strong>{previewData.summary?.indexName}</p>
                        <p><strong>索引类型：</strong>{previewData.summary?.indexType}</p>
                        <p><strong>总索引数：</strong>{previewData.summary?.totalIndices}</p>
                        <p><strong>总别名数：</strong>{previewData.summary?.totalAliases}</p>
                      </div>
                    ),
                  },
                ]}
              />
            ) : (
              <div style={{ textAlign: 'center', padding: '60px 20px', color: '#999' }}>
                <div style={{ fontSize: 48, marginBottom: 16, opacity: 0.3 }}>
                  <EyeOutlined />
                </div>
                <p>点击「生成预览」查看将要创建的索引</p>
                <p style={{ fontSize: 12 }}>配置左侧参数后点击预览</p>
              </div>
            )}
          </Card>

          {/* 执行结果 */}
          {previewData && (
            <Card title="执行操作" size="small" style={{ marginTop: 16 }}>
              <Alert
                message="索引创建说明"
                description={
                  <div>
                    <p>• 将使用模板中的 mapping 和 settings 创建索引</p>
                    <p>• 日期数组索引会自动创建 other 索引作为兜底</p>
                    <p>• 别名将通过 _aliases API 批量创建</p>
                    {isNumType && <p>• 所有切片将共用读别名，独立写别名</p>}
                  </div>
                }
                type="warning"
                showIcon
              />
              {isExecutionInProgress && (
                <Alert
                  style={{ marginTop: 16 }}
                  type={displayedLog.status === 'success' ? 'success' : displayedLog.status === 'failed' || displayedLog.status === 'partial' ? 'error' : 'info'}
                  showIcon
                  message={`执行日志 #${displayedLog.id}：${displayedLog.currentOperation || '等待执行'}`}
                  description={
                    <Space direction="vertical" style={{ width: '100%' }} size={4}>
                      <Progress percent={displayedLog.totalOperations ? Math.round((displayedLog.completedOperations || 0) * 100 / displayedLog.totalOperations) : 0} status={displayedLog.status === 'failed' ? 'exception' : displayedLog.status === 'success' ? 'success' : 'active'} />
                      <span>已完成 {displayedLog.completedOperations || 0} / {displayedLog.totalOperations || 0} 项；已创建 {safeJsonLength(displayedLog.indices)} 个索引、{safeJsonLength(displayedLog.aliases)} 个别名。</span>
                      {displayedLog.errorMessage && <div style={{ color: '#ff4d4f', maxHeight: 180, overflowY: 'auto', overflowX: 'hidden', whiteSpace: 'pre-wrap', wordBreak: 'break-word', paddingRight: 8 }}>
                        {displayedLog.errorMessage}
                      </div>}
                      {displayedLog.rollbackStatus && <>
                        <Progress percent={displayedLog.rollbackTotalOperations ? Math.round((displayedLog.rollbackCompletedOperations || 0) * 100 / displayedLog.rollbackTotalOperations) : 0} status={displayedLog.rollbackStatus === 'rollback_failed' ? 'exception' : displayedLog.rollbackStatus === 'rolled_back' ? 'success' : 'active'} />
                        <span>回滚状态：{displayedLog.rollbackStatus}（{displayedLog.rollbackCompletedOperations || 0}/{displayedLog.rollbackTotalOperations || 0}）</span>
                        {displayedLog.rollbackErrorMessage && <div style={{ color: '#ff4d4f', maxHeight: 180, overflowY: 'auto', overflowX: 'hidden', whiteSpace: 'pre-wrap', wordBreak: 'break-word', paddingRight: 8 }}>
                          {displayedLog.rollbackErrorMessage}
                        </div>}
                      </>}
                      <Space>
                        {['pending', 'running'].includes(displayedLog.status) && <Popconfirm title="终止后不会撤销已创建资源，是否终止？" onConfirm={handleCancel}><Button size="small" danger>终止</Button></Popconfirm>}
                        {!['pending', 'running', 'cancelling'].includes(displayedLog.status) && !['rollback_running', 'rolled_back'].includes(displayedLog.rollbackStatus) && <Popconfirm title="将删除本次任务成功创建的别名和索引，是否继续？" onConfirm={handleRollback}><Button size="small" danger>回滚已创建资源</Button></Popconfirm>}
                      </Space>
                    </Space>
                  }
                />
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
