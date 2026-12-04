import React, { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Card, Table, Tag, Button, Space, Empty, Progress, Popconfirm, message, Drawer, Descriptions, Input, Select } from 'antd'
import { ReloadOutlined, CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons'
import { indexCreateApi, indexTemplateScenarioApi } from '../api'

/**
 * 索引创建日志组件
 */
export default function IndexCreateLog() {
  const queryClient = useQueryClient()
  const [detailLog, setDetailLog] = useState(null)
  const [scenarioId, setScenarioId] = useState()
  const [batchId, setBatchId] = useState('')
  const { data: scenariosResponse } = useQuery({ queryKey: ['templateScenarios'], queryFn: indexTemplateScenarioApi.list })
  const { data: logsData, isLoading, refetch } = useQuery({
    queryKey: ['indexCreateLogs', scenarioId, batchId],
    queryFn: () => indexCreateApi.getLogs({ page: 0, size: 50, scenarioId, batchId: batchId || undefined }),
    refetchInterval: (query) => (query.state.data?.data?.content || []).some((log) => ['pending', 'running', 'cancelling'].includes(log.status) || log.rollbackStatus === 'rollback_running') ? 1000 : false,
  })

  const logs = logsData?.data?.content || []
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['indexCreateLogs'] })
  const cancel = async (id) => {
    try { const result = await indexCreateApi.cancel(id); if (result.code !== 200) throw new Error(result.message); message.success('已请求终止'); refresh() }
    catch (error) { message.error(error.message || '终止失败') }
  }
  const rollback = async (id) => {
    try { const result = await indexCreateApi.rollback(id); if (result.code !== 200) throw new Error(result.message); message.success('回滚任务已启动'); refresh() }
    catch (error) { message.error(error.message || '回滚启动失败') }
  }

  const columns = [
    {
      title: '创建时间',
      dataIndex: 'createTime',
      key: 'createTime',
      width: 160,
      fixed: 'left',
    },
    {
      title: '服务器',
      dataIndex: 'serverName',
      key: 'serverName',
      width: 130,
      ellipsis: true,
    },
    {
      title: '索引名称',
      dataIndex: 'indexName',
      key: 'indexName',
      width: 270,
      ellipsis: true,
      render: (name) => <code style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{name || '-'}</code>,
    },
    {
      title: '进度',
      key: 'progress',
      width: 170,
      render: (_, record) => <Progress size="small" percent={record.totalOperations ? Math.round((record.completedOperations || 0) * 100 / record.totalOperations) : 0} format={() => `${record.completedOperations || 0}/${record.totalOperations || 0}`} />,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 105,
      render: (status) => (
        <Tag color={status === 'success' ? 'success' : status === 'partial' ? 'warning' : status === 'running' ? 'processing' : status === 'pending' ? 'default' : 'error'} icon={status === 'success' ? <CheckCircleOutlined /> : status === 'failed' ? <CloseCircleOutlined /> : null}>
          {status === 'success' ? '成功' : status === 'partial' ? '部分成功' : status === 'running' ? '执行中' : status === 'pending' ? '等待中' : status === 'cancelling' ? '终止中' : status === 'cancelled' ? '已终止' : '失败'}
        </Tag>
      ),
    },
    {
      title: '当前操作',
      dataIndex: 'currentOperation',
      key: 'currentOperation',
      width: 260,
      ellipsis: true,
      render: (operation) => operation || '-',
    },
    {
      title: '创建索引',
      dataIndex: 'indices',
      key: 'indices',
      width: 115,
      render: (indices) => `${countJsonItems(indices)} 个`,
    },
    {
      title: '创建别名',
      dataIndex: 'aliases',
      key: 'aliases',
      width: 115,
      render: (aliases) => `${countJsonItems(aliases)} 个`,
    },
    {
      title: '回滚状态',
      key: 'rollback',
      width: 160,
      render: (_, record) => record.rollbackStatus ? <Space direction="vertical" size={0}><Tag color={record.rollbackStatus === 'rolled_back' ? 'success' : record.rollbackStatus === 'rollback_running' ? 'processing' : 'warning'}>{rollbackStatusLabel(record.rollbackStatus)}</Tag><span>{record.rollbackCompletedOperations || 0}/{record.rollbackTotalOperations || 0}</span></Space> : '-',
    },
    {
      title: '模板',
      dataIndex: 'templateName',
      key: 'templateName',
      width: 160,
      ellipsis: true,
    },
    {
      title: '模板场景',
      dataIndex: 'scenarioName',
      key: 'scenarioName',
      width: 160,
      ellipsis: true,
      render: (name, record) => name ? <Space direction="vertical" size={0}><Tag color="cyan">{name}</Tag><span style={{ fontSize: 11, color: '#999' }}>批次 {record.batchId?.slice(0, 8)}</span></Space> : '-',
    },
    {
      title: '类型',
      dataIndex: 'indexType',
      key: 'indexType',
      width: 105,
      render: (type) => {
        const colors = { array: 'green', one: 'blue', num: 'purple' }
        const labels = { array: '日期数组', one: '单索引', num: '切片' }
        return <Tag color={colors[type] || 'default'}>{labels[type] || type}</Tag>
      },
    },
    {
      title: '操作人',
      dataIndex: 'createUser',
      key: 'createUser',
      width: 100,
      ellipsis: true,
    },
    {
      title: '错误信息',
      dataIndex: 'errorMessage',
      key: 'errorMessage',
      width: 260,
      ellipsis: true,
      render: (msg, record) => {
        const failed = operationDetails(record).filter((item) => item.success === false)
        const firstReason = failed[0]?.errorMessage || msg
        return firstReason ? <Space direction="vertical" size={2}><span style={{ color: '#ff4d4f', fontSize: 12 }}>{failed.length ? `${failed.length} 项失败：` : ''}{firstReason}</span><Button type="link" size="small" style={{ padding: 0 }} onClick={() => setDetailLog(record)}>查看详情</Button></Space> : '-'
      },
    },
    {
      title: '操作',
      key: 'action',
      width: 170,
      fixed: 'right',
      render: (_, record) => <Space>{['pending', 'running'].includes(record.status) && <Popconfirm title="终止后不会自动撤销已创建资源，是否终止？" onConfirm={() => cancel(record.id)}><Button type="link" danger size="small">终止</Button></Popconfirm>}{!['pending', 'running', 'cancelling'].includes(record.status) && !['rollback_running', 'rolled_back'].includes(record.rollbackStatus) && <Popconfirm title="将删除本次任务成功创建的别名和索引，是否回滚？" onConfirm={() => rollback(record.id)}><Button type="link" danger size="small">回滚</Button></Popconfirm>}</Space>,
    },
  ]

  function countJsonItems(value) {
    try {
      const parsed = JSON.parse(value || '[]')
      return Array.isArray(parsed) ? parsed.length : 0
    } catch {
      return 0
    }
  }

  function rollbackStatusLabel(status) {
    return {
      rollback_running: '回滚中',
      rolled_back: '已回滚',
      rollback_partial: '部分回滚',
      rollback_failed: '回滚失败',
    }[status] || status
  }

  function operationDetails(record) {
    try {
      const details = JSON.parse(record.operationDetails || '[]')
      return Array.isArray(details) ? details : []
    } catch {
      return []
    }
  }

  const detailColumns = [
    { title: '时间', dataIndex: 'time', key: 'time', width: 175, render: (value) => value?.replace('T', ' ') || '-' },
    { title: '阶段', dataIndex: 'phase', key: 'phase', width: 80 },
    { title: '操作', dataIndex: 'operation', key: 'operation', width: 100 },
    { title: '目标', dataIndex: 'target', key: 'target', width: 250, ellipsis: true },
    { title: '结果', key: 'result', width: 90, render: (_, item) => <Tag color={item.success ? 'success' : item.skipped ? 'warning' : 'error'}>{item.success ? '成功' : item.skipped ? '跳过' : '失败'}</Tag> },
    { title: '节点', dataIndex: 'endpoint', key: 'endpoint', width: 180, ellipsis: true, render: (value) => value || '-' },
    { title: '状态码', dataIndex: 'httpStatus', key: 'httpStatus', width: 90, render: (value) => value ?? '-' },
    { title: '失败原因', dataIndex: 'errorMessage', key: 'errorMessage', width: 320, render: (value) => value || '-' },
  ]

  /*
   * 宽列保持明确宽度，避免实时错误信息挤压状态、进度和操作按钮；
   * 小屏通过 Table 的横向滚动查看完整内容。
   */
  const tableScroll = { x: 2300, scrollToFirstRowOnChange: true }

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0 }}>创建日志</h2>
        <Space>
          <Select allowClear placeholder="筛选模板场景" value={scenarioId} onChange={setScenarioId} style={{ width: 180 }} options={(scenariosResponse?.data || []).map(item => ({ value: item.id, label: item.name }))} />
          <Input allowClear placeholder="输入完整批次 ID" value={batchId} onChange={(event) => setBatchId(event.target.value)} style={{ width: 240 }} />
          <Button icon={<ReloadOutlined />} onClick={() => refetch()}>刷新</Button>
        </Space>
      </div>

      <Card styles={{ body: { padding: 0 } }}>
        <Table
          dataSource={logs}
          columns={columns}
          rowKey="id"
          loading={isLoading}
          pagination={{
            total: logsData?.data?.totalElements || logs.length,
            pageSize: 50,
            showTotal: (total) => `共 ${total} 条`,
          }}
          tableLayout="fixed"
          scroll={tableScroll}
          locale={{ emptyText: <Empty description="暂无创建日志" /> }}
        />
      </Card>
      <Drawer title={`创建日志详情 #${detailLog?.id || ''}`} open={!!detailLog} onClose={() => setDetailLog(null)} width={1100}>
        {detailLog && <>
          <Descriptions size="small" column={2} bordered items={[
            { key: 'index', label: '索引名称', children: detailLog.indexName },
            { key: 'status', label: '创建状态', children: detailLog.status },
            { key: 'progress', label: '创建进度', children: `${detailLog.completedOperations || 0}/${detailLog.totalOperations || 0}` },
            { key: 'rollback', label: '回滚状态', children: rollbackStatusLabel(detailLog.rollbackStatus) },
            { key: 'scenario', label: '模板场景', children: detailLog.scenarioName || '-' },
            { key: 'batch', label: '批次 ID', children: detailLog.batchId || '-' },
          ]} />
        <div style={{ margin: '20px 0 8px', fontWeight: 500 }}>操作明细</div>
        <Table rowKey={(_, index) => index} dataSource={operationDetails(detailLog)} columns={detailColumns} size="small" pagination={{ pageSize: 10 }} scroll={{ x: 1250 }} locale={{ emptyText: '历史记录，无详细操作信息' }} />
        </>}
      </Drawer>
    </div>
  )
}
