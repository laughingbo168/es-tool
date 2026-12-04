import React, { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Popconfirm, Progress, Space, Table, Tag, Tooltip, message } from 'antd'
import { CloseCircleOutlined, DownloadOutlined, ReloadOutlined, SyncOutlined } from '@ant-design/icons'
import { dataTaskApi } from '../api'

const statusMeta = {
  pending: { color: 'default', text: '等待中' },
  running: { color: 'processing', text: '执行中' },
  success: { color: 'success', text: '成功' },
  failed: { color: 'error', text: '失败' },
  cancelled: { color: 'warning', text: '已取消' },
}

export default function EsDataTaskCenter() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(20)
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['esDataTasks', page, size],
    queryFn: () => dataTaskApi.list({ page, size }),
    refetchInterval: (query) => (query.state.data?.data?.content || []).some((task) => ['pending', 'running'].includes(task.status)) ? 2000 : false,
  })
  const taskPage = data?.data || { content: [], totalElements: 0 }

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['esDataTasks'] })
  const cancel = async (id) => {
    try { await dataTaskApi.cancel(id); message.success('任务已取消'); refresh() }
    catch (error) { message.error(error.message || '取消任务失败') }
  }
  const retry = async (id) => {
    try { const result = await dataTaskApi.retry(id); message.success(`已创建重试任务 #${result.data.id}`); refresh() }
    catch (error) { message.error(error.message || '重试任务失败') }
  }
  const download = async (task) => {
    try {
      const blob = await dataTaskApi.download(task.id)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = task.resultFileName || `task-${task.id}.${task.format}`
      link.click()
      URL.revokeObjectURL(url)
    } catch (error) { message.error(error.message || '下载结果失败') }
  }

  const columns = useMemo(() => [
    { title: '任务', key: 'task', width: 110, render: (_, item) => <Space direction="vertical" size={0}><strong>#{item.id}</strong><Tag color={item.type === 'import' ? 'blue' : 'purple'}>{item.type === 'import' ? '导入' : '导出'}</Tag></Space> },
    { title: '服务器 / 索引', key: 'target', width: 250, render: (_, item) => <Space direction="vertical" size={0}><span>服务器 #{item.serverId}</span><span style={{ wordBreak: 'break-all' }}>{item.indexName}</span></Space> },
    { title: '格式', dataIndex: 'format', width: 80, render: (value) => value?.toUpperCase() },
    { title: '状态与进度', key: 'status', width: 190, render: (_, item) => <Space direction="vertical" style={{ width: '100%' }} size={4}><Tag color={statusMeta[item.status]?.color}>{statusMeta[item.status]?.text || item.status}</Tag><Progress percent={item.progressPercent || 0} size="small" status={item.status === 'failed' ? 'exception' : item.status === 'cancelled' ? 'normal' : 'active'} /></Space> },
    { title: '结果', key: 'result', width: 140, render: (_, item) => <Space direction="vertical" size={0}><span>总计 {item.totalCount ?? '-'}</span><span style={{ color: '#52c41a' }}>成功 {item.successCount ?? '-'}</span>{(item.failedCount || 0) > 0 && <span style={{ color: '#ff4d4f' }}>失败 {item.failedCount}</span>}</Space> },
    { title: '创建时间', dataIndex: 'createTime', width: 170 },
    { title: '失败原因', dataIndex: 'errorMessage', width: 220, ellipsis: true, render: (value) => value ? <Tooltip title={value}>{value}</Tooltip> : '-' },
    { title: '操作', key: 'action', fixed: 'right', width: 160, render: (_, item) => <Space>{item.downloadable && <Button type="link" size="small" icon={<DownloadOutlined />} onClick={() => download(item)}>下载</Button>}{['pending', 'running'].includes(item.status) && <Popconfirm title="取消此任务？" onConfirm={() => cancel(item.id)}><Button type="link" danger size="small" icon={<CloseCircleOutlined />}>取消</Button></Popconfirm>}{['failed', 'cancelled'].includes(item.status) && <Button type="link" size="small" icon={<SyncOutlined />} onClick={() => retry(item.id)}>重试</Button>}</Space> },
  ], [])

  return <div style={{ background: '#fff', borderRadius: 8, padding: 24 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
      <div><div style={{ fontSize: 16, fontWeight: 500 }}>任务中心</div><div style={{ color: '#8c8c8c', marginTop: 4 }}>导入、导出任务自动刷新；完成后的导出文件可直接下载。</div></div>
      <Button icon={<ReloadOutlined />} onClick={refetch}>刷新</Button>
    </div>
    <Table rowKey="id" loading={isLoading} columns={columns} dataSource={taskPage.content} scroll={{ x: 1300 }} pagination={{ current: page + 1, pageSize: size, total: taskPage.totalElements, showSizeChanger: true, showTotal: (total) => `共 ${total} 条`, onChange: (nextPage, nextSize) => { setPage(nextPage - 1); setSize(nextSize) } }} />
  </div>
}
