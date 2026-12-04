import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Table, Button, Space, Select, DatePicker, Tag, Popconfirm, message, Modal, InputNumber, Alert } from 'antd'
import { SearchOutlined, PlayCircleOutlined, DeleteOutlined, CalendarOutlined, ClockCircleOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { queryHistoryApi, esServerApi } from '../api'

const { RangePicker } = DatePicker

// 格式化时间
const formatDateTime = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

export default function EsQueryHistory() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [serverId, setServerId] = useState(null)
  const [dateRange, setDateRange] = useState(null)
  const [page, setPage] = useState(0)
  const [deleteModalVisible, setDeleteModalVisible] = useState(false)
  const [deleteMode, setDeleteMode] = useState('date') // 'date' | 'days'
  const [deleteDate, setDeleteDate] = useState(null)
  const [deleteDays, setDeleteDays] = useState(null)

  // 查询服务器列表
  const { data: serversData } = useQuery({
    queryKey: ['esServers'],
    queryFn: esServerApi.list,
  })
  const servers = serversData?.data || []

  // 搜索和重置时刷新列表
  const [searchKey, setSearchKey] = useState(0)

  // 查询历史列表
  const { data: historyData, isLoading, refetch } = useQuery({
    queryKey: ['queryHistory', serverId, page, searchKey],
    queryFn: async () => {
      const result = await queryHistoryApi.list({
        serverId,
        startTime: dateRange?.[0]?.format('YYYY-MM-DDTHH:mm:ss'),
        endTime: dateRange?.[1]?.format('YYYY-MM-DDTHH:mm:ss'),
        page,
        size: 10,
      })
      console.log('历史数据:', result)
      return result
    },
  })
  const historyList = historyData?.data?.content || []
  const totalCount = historyData?.data?.totalElements || 0

  // 删除记录
  const deleteMutation = useMutation({
    mutationFn: (id) => queryHistoryApi.delete(id),
    onSuccess: () => {
      message.success('删除成功')
      queryClient.invalidateQueries({ queryKey: ['queryHistory'] })
    },
  })

  // 删除指定日期之前的记录
  const deleteBeforeMutation = useMutation({
    mutationFn: (dateStr) => queryHistoryApi.deleteBefore(dateStr),
    onSuccess: () => {
      message.success('删除成功')
      setDeleteModalVisible(false)
      setDeleteDate(null)
      setDeleteDays(null)
      queryClient.invalidateQueries({ queryKey: ['queryHistory'] })
    },
  })

  // 删除N天前的记录
  const deleteDaysMutation = useMutation({
    mutationFn: (days) => queryHistoryApi.deleteBeforeDays(days),
    onSuccess: () => {
      message.success('删除成功')
      setDeleteModalVisible(false)
      setDeleteDate(null)
      setDeleteDays(null)
      queryClient.invalidateQueries({ queryKey: ['queryHistory'] })
    },
  })

  // 重新执行
  const handleReplay = (record) => {
    navigate(`/query?historyId=${record.id}`)
  }

  const columns = [
    { title: '查询时间', dataIndex: 'createTime', width: 170, render: (val) => <span style={{ fontFamily: 'monospace' }}>{formatDateTime(val)}</span> },
    { title: '服务器', dataIndex: 'serverName', width: 120 },
    { title: '索引', dataIndex: 'indexName', width: 180 },
    {
      title: 'DSL内容',
      dataIndex: 'dsl',
      ellipsis: true,
      render: (val) => <code style={{ fontSize: 11 }}>{val}</code>,
    },
    {
      title: '耗时',
      dataIndex: 'duration',
      width: 80,
      render: (val) => <Tag color="blue">{val}ms</Tag>,
    },
    {
      title: '命中数',
      dataIndex: 'totalHits',
      width: 100,
      render: (val) => val?.toLocaleString() || '-',
    },
    { title: '操作人', dataIndex: 'createUser', width: 80 },
    {
      title: '操作',
      width: 120,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button type="link" size="small" icon={<PlayCircleOutlined />} onClick={() => handleReplay(record)} />
          <Popconfirm title="确认删除" description="确定要删除这条记录吗？" onConfirm={() => deleteMutation.mutate(record.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ]

  const handleDelete = () => {
    if (deleteMode === 'date') {
      if (!deleteDate) {
        message.warning('请选择日期')
        return
      }
      const dateStr = deleteDate.format('YYYY-MM-DD')
      deleteBeforeMutation.mutate(dateStr)
    } else {
      if (!deleteDays || deleteDays <= 0) {
        message.warning('请输入有效天数')
        return
      }
      deleteDaysMutation.mutate(deleteDays)
    }
  }

  const closeModal = () => {
    setDeleteModalVisible(false)
    setDeleteDate(null)
    setDeleteDays(null)
    setDeleteMode('date')
  }

  return (
    <div>
      <div style={{ marginBottom: 16, background: '#fff', padding: 16, borderRadius: 8, display: 'flex', justifyContent: 'space-between' }}>
        <Space>
          <Select placeholder="全部服务器" allowClear value={serverId} onChange={setServerId} style={{ width: 150 }}
            options={[{ label: '全部服务器', value: null }, ...servers.map((s) => ({ label: s.name, value: s.id }))]} />
          <RangePicker value={dateRange} onChange={setDateRange} />
          <Button type="primary" icon={<SearchOutlined />} onClick={() => setSearchKey(k => k + 1)}>搜索</Button>
          <Button onClick={() => { setServerId(null); setDateRange(null) }}>重置</Button>
        </Space>
        <Button danger icon={<CalendarOutlined />} onClick={() => setDeleteModalVisible(true)}>
          批量删除
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={historyList}
        rowKey="id"
        loading={isLoading}
        scroll={{ x: 1200 }}
        pagination={{
          current: page + 1,
          pageSize: 10,
          total: totalCount,
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条`,
          onChange: (p, size) => setPage(p - 1),
        }}
      />

      {/* 批量删除弹窗 */}
      <Modal
        title="批量删除历史记录"
        open={deleteModalVisible}
        onOk={handleDelete}
        onCancel={closeModal}
        confirmLoading={deleteBeforeMutation.isPending || deleteDaysMutation.isPending}
      >
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <Alert message="批量删除操作不可恢复，请谨慎操作！" type="warning" showIcon />
          <div>
            <Space>
              <Button.Group>
                <Button type={deleteMode === 'date' ? 'primary' : 'default'} icon={<CalendarOutlined />} onClick={() => setDeleteMode('date')}>
                  指定日期
                </Button>
                <Button type={deleteMode === 'days' ? 'primary' : 'default'} icon={<ClockCircleOutlined />} onClick={() => setDeleteMode('days')}>
                  N天前
                </Button>
              </Button.Group>
            </Space>
          </div>
          {deleteMode === 'date' ? (
            <div>
              <span>删除 </span>
              <DatePicker
                value={deleteDate}
                onChange={setDeleteDate}
                placeholder="选择日期"
                format="YYYY-MM-DD"
                style={{ width: 150 }}
              />
              <span> 之前的所有记录（包含当天）</span>
            </div>
          ) : (
            <div>
              <span>删除 </span>
              <InputNumber
                value={deleteDays}
                onChange={setDeleteDays}
                min={1}
                max={365}
                placeholder="天数"
                style={{ width: 100 }}
              />
              <span> 天之前的所有记录</span>
            </div>
          )}
        </Space>
      </Modal>
    </div>
  )
}