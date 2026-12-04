import React, { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Table, Button, Space, Input, Tag, Drawer, Descriptions, Popconfirm, Select, message, Tooltip } from 'antd'
import { SearchOutlined, SyncOutlined, FileTextOutlined, PauseCircleOutlined, PlayCircleOutlined } from '@ant-design/icons'
import { esServerApi, esIndexApi } from '../api'

export default function EsIndexManage() {
  const queryClient = useQueryClient()
  const [searchName, setSearchName] = useState('')
  const [detailVisible, setDetailVisible] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(null)
  const [selectedServer, setSelectedServer] = useState(null)
  const [refreshing, setRefreshing] = useState(false)

  // 查询服务器列表
  const { data: serversData } = useQuery({
    queryKey: ['esServers'],
    queryFn: esServerApi.list,
  })
  const servers = serversData?.data || []

  // 查询本地索引列表
  const { data: indicesData, isLoading, refetch } = useQuery({
    queryKey: ['localIndices', selectedServer],
    queryFn: () => esIndexApi.list(selectedServer, searchName),
    enabled: !!selectedServer,
  })
  const indices = indicesData?.data || []

  // 过滤后的索引列表
  const filteredIndices = searchName
    ? indices.filter((idx) => idx.name?.toLowerCase().includes(searchName.toLowerCase()))
    : indices

  // 刷新索引（从ES获取最新数据更新本地表）
  const handleRefresh = async () => {
    if (!selectedServer) {
      message.warning('请先选择服务器')
      return
    }
    setRefreshing(true)
    try {
      await esIndexApi.refresh(selectedServer)
      queryClient.invalidateQueries({ queryKey: ['localIndices'] })
      message.success('刷新成功')
    } catch (error) {
      message.error('刷新失败')
    } finally {
      setRefreshing(false)
    }
  }

  const handleDetail = (record) => {
    setSelectedIndex(record)
    setDetailVisible(true)
  }

  const columns = [
    { title: '索引名称', dataIndex: 'name', width: 320, fixed: 'left', render: (val) => <Tooltip title={val}><div style={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{val}</div></Tooltip> },
    {
      title: '状态',
      dataIndex: 'status',
      width: 80,
      render: (val) => {
        const colorMap = { open: 'success', close: 'error', readonly: 'warning', yellow: 'warning', red: 'error', green: 'success' }
        return <Tag color={colorMap[val] || 'default'}>{val || '-'}</Tag>
      },
    },
    {
      title: '文档数',
      dataIndex: 'docCount',
      width: 120,
      render: (val) => val != null ? Number(val).toLocaleString() : '-',
    },
    { title: '存储大小', dataIndex: 'size', width: 100 },
    { title: '分片数', dataIndex: 'shards', width: 80 },
    { title: '副本数', dataIndex: 'replicas', width: 80 },
    { title: '别名', dataIndex: 'alias', width: 200, render: (val) => <div style={{ wordBreak: 'keep-all', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{val || '-'}</div> },
    { title: '创建时间', dataIndex: 'createTime', width: 120 },
    {
      title: '操作',
      width: 150,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="查看详情"><Button type="link" size="small" icon={<FileTextOutlined />} onClick={() => handleDetail(record)} /></Tooltip>
          <Tooltip title="打开索引"><Popconfirm
            title="确认打开"
            description="确定要打开该索引吗？"
            onConfirm={() => message.success('索引已打开')}
          >
            <Button type="link" size="small" icon={<PlayCircleOutlined />} />
          </Popconfirm></Tooltip>
          <Tooltip title="关闭索引"><Popconfirm
            title="确认关闭"
            description="关闭后索引将不可读写，确定要关闭吗？"
            onConfirm={() => message.success('索引已关闭')}
          >
            <Button type="link" size="small" danger icon={<PauseCircleOutlined />} />
          </Popconfirm></Tooltip>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Space>
          <span>服务器:</span>
          <Select
            value={selectedServer}
            onChange={(val) => setSelectedServer(val)}
            placeholder="选择服务器"
            style={{ width: 200 }}
            options={servers.map((s) => ({ label: s.name, value: s.id }))}
          />
          <Input
            placeholder="搜索索引名称"
            prefix={<SearchOutlined />}
            value={searchName}
            onChange={(e) => setSearchName(e.target.value)}
            style={{ width: 200 }}
            allowClear
          />
        </Space>
        <Button icon={<SyncOutlined />} onClick={handleRefresh} loading={refreshing}>
          刷新索引
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={filteredIndices}
        rowKey="id"
        loading={isLoading}
        scroll={{ x: 1500 }}
        pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (total) => `共 ${total} 条` }}
      />

      <Drawer
        title="索引详情"
        open={detailVisible}
        onClose={() => setDetailVisible(false)}
        width={600}
      >
        {selectedIndex && (
          <Descriptions bordered column={1}>
            <Descriptions.Item label="索引名称">{selectedIndex.name}</Descriptions.Item>
            <Descriptions.Item label="状态">{selectedIndex.status}</Descriptions.Item>
            <Descriptions.Item label="文档数">{selectedIndex.docCount?.toLocaleString()}</Descriptions.Item>
            <Descriptions.Item label="存储大小">{selectedIndex.size}</Descriptions.Item>
            <Descriptions.Item label="主分片">{selectedIndex.shards}</Descriptions.Item>
            <Descriptions.Item label="副本分片">{selectedIndex.replicas}</Descriptions.Item>
            <Descriptions.Item label="别名">{selectedIndex.alias}</Descriptions.Item>
            <Descriptions.Item label="创建时间">{selectedIndex.createTime}</Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>
    </div>
  )
}