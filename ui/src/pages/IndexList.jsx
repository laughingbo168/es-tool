import React, { useState } from 'react'
import Editor from '@monaco-editor/react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Table, Button, Space, Input, Tag, Drawer, Descriptions, Popconfirm, Select, message, Tooltip, Modal, List, Spin, Alert, Typography } from 'antd'
import { SearchOutlined, SyncOutlined, FileTextOutlined, PauseCircleOutlined, PlayCircleOutlined, ApiOutlined, DeleteOutlined } from '@ant-design/icons'
import { esServerApi, esIndexApi, esQueryApi } from '../api'

/**
 * 索引列表子模块
 */
export default function IndexList() {
  const queryClient = useQueryClient()
  const [searchName, setSearchName] = useState('')
  const [detailVisible, setDetailVisible] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(null)
  const [selectedServer, setSelectedServer] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const [aliasesModalVisible, setAliasesModalVisible] = useState(false)
  const [aliasesLoading, setAliasesLoading] = useState(false)
  const [aliases, setAliases] = useState([])
  const [selectedRowKeys, setSelectedRowKeys] = useState([])
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [mappingTarget, setMappingTarget] = useState(null)

  const { data: mapping, isFetching: mappingLoading, error: mappingError } = useQuery({
    queryKey: ['indexMapping', mappingTarget?.serverId, mappingTarget?.name],
    enabled: !!mappingTarget,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const res = await esQueryApi.getIndexDetail(mappingTarget.serverId, mappingTarget.name)
      // The detail endpoint can return status=unknown without mappings on ES errors.
      if (res.code !== 200 || res.data?.mappings == null) {
        throw new Error(res.message && res.code !== 200 ? res.message : '获取 Mapping 失败，请检查服务器连接和索引是否存在')
      }
      return res.data.mappings
    },
  })
  const mappingJson = mapping == null ? '' : JSON.stringify(mapping, null, 2)

  // 查询服务器列表
  const { data: serversData } = useQuery({
    queryKey: ['esServers'],
    queryFn: esServerApi.list,
  })
  const servers = serversData?.data || []

  // 查询本地索引列表
  const { data: indicesData, isLoading } = useQuery({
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

  const handleGetAliases = async (record) => {
    if (!selectedServer) {
      message.warning('请先选择服务器')
      return
    }
    setAliasesModalVisible(true)
    setAliasesLoading(true)
    try {
      const res = await esQueryApi.getIndexAliases(selectedServer, record.name)
      if (res.code === 200) {
        setAliases(res.data || [])
      } else {
        message.error(res.message || '获取别名失败')
        setAliases([])
      }
    } catch (error) {
      message.error('获取别名失败')
      setAliases([])
    } finally {
      setAliasesLoading(false)
    }
  }

  // 删除单个索引
  const handleDelete = async (record) => {
    if (!selectedServer) {
      message.warning('请先选择服务器')
      return
    }
    setDeleteLoading(true)
    try {
      const res = await esQueryApi.deleteIndex(selectedServer, record.name)
      if (res.code === 200) {
        message.success('索引删除成功')
        queryClient.invalidateQueries({ queryKey: ['localIndices'] })
      } else {
        message.error(res.message || '删除失败')
      }
    } catch (error) {
      message.error('删除失败')
    } finally {
      setDeleteLoading(false)
    }
  }

  const handleIndexOperation = async (record, operation) => {
    if (!selectedServer) {
      message.warning('请先选择服务器')
      return
    }
    try {
      const res = await esQueryApi.operateIndex(selectedServer, record.name, { operation })
      if (res.code === 200) {
        message.success(operation === 'open' ? '索引已打开' : '索引已关闭')
        queryClient.invalidateQueries({ queryKey: ['localIndices'] })
      } else {
        message.error(res.message || '索引操作失败')
      }
    } catch (error) {
      message.error('索引操作失败')
    }
  }

  // 批量删除索引
  const handleBatchDelete = async () => {
    if (!selectedServer) {
      message.warning('请先选择服务器')
      return
    }
    if (selectedRowKeys.length === 0) {
      message.warning('请选择要删除的索引')
      return
    }
    const selectedIndices = filteredIndices.filter(i => selectedRowKeys.includes(i.id) || selectedRowKeys.includes(i.name))
    const indexNames = selectedIndices.map(i => i.name)

    setDeleteLoading(true)
    try {
      const res = await esQueryApi.batchDeleteIndices(selectedServer, indexNames)
      if (res.code === 200) {
        const { successCount, failCount } = res.data || {}
        if (failCount > 0) {
          message.warning(`成功删除 ${successCount} 个，失败 ${failCount} 个`)
        } else {
          message.success(`成功删除 ${successCount} 个索引`)
        }
        setSelectedRowKeys([])
        queryClient.invalidateQueries({ queryKey: ['localIndices'] })
      } else {
        message.error(res.message || '批量删除失败')
      }
    } catch (error) {
      message.error('批量删除失败')
    } finally {
      setDeleteLoading(false)
    }
  }

  const columns = [
    {
      title: '索引名称',
      dataIndex: 'name',
      width: 320,
      fixed: 'left',
      render: (val) => (
        <Tooltip title={val}>
          <div style={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {val}
          </div>
        </Tooltip>
      ),
    },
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
    {
      title: '别名',
      dataIndex: 'alias',
      width: 200,
      render: (val) => (
        <div style={{ wordBreak: 'keep-all', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {val || '-'}
        </div>
      ),
    },
    { title: '创建时间', dataIndex: 'createTime', width: 120 },
    {
      title: '操作',
      width: 210,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="获取别名">
            <Button type="link" size="small" icon={<ApiOutlined />} onClick={() => handleGetAliases(record)} />
          </Tooltip>
          <Tooltip title="获取 Mapping">
            <Button
              type="link"
              size="small"
              aria-label="获取 Mapping"
              icon={<span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{'{ }'}</span>}
              onClick={() => {
                if (!selectedServer) {
                  message.warning('请先选择服务器')
                  return
                }
                setMappingTarget({ serverId: selectedServer, name: record.name })
              }}
            />
          </Tooltip>
          <Tooltip title="查看详情">
            <Button type="link" size="small" icon={<FileTextOutlined />} onClick={() => handleDetail(record)} />
          </Tooltip>
          {record.status === 'close' ? (
            <Tooltip title="打开索引">
              <Button type="link" size="small" icon={<PlayCircleOutlined />} onClick={() => handleIndexOperation(record, 'open')} />
            </Tooltip>
          ) : (
            <Popconfirm title="确认关闭索引" description="关闭后索引将无法查询和写入。" onConfirm={() => handleIndexOperation(record, 'close')}>
              <Tooltip title="关闭索引"><Button type="link" size="small" icon={<PauseCircleOutlined />} /></Tooltip>
            </Popconfirm>
          )}
          <Popconfirm
            title="确认删除"
            description={<span style={{ color: '#454f64' }}>确定要删除索引 {record.name} 吗？删除后无法恢复，且关联别名也会被删除。</span>}
            onConfirm={() => handleDelete(record)}
            okText="删除"
            cancelText="取消"
            okButtonProps={{ danger: true }}
          >
            <Tooltip title="删除索引">
              <Button type="link" size="small" danger icon={<DeleteOutlined />} />
            </Tooltip>
          </Popconfirm>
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
        <Space>
          {selectedRowKeys.length > 0 && (
            <Popconfirm
              title="确认批量删除"
              description={<span style={{ color: '#454f64' }}>确定要删除选中的 {selectedRowKeys.length} 个索引吗？删除后无法恢复，且关联别名也会被删除。</span>}
              onConfirm={handleBatchDelete}
              okText="删除"
              cancelText="取消"
              okButtonProps={{ danger: true }}
            >
              <Button type="primary" danger icon={<DeleteOutlined />} loading={deleteLoading}>
                批量删除 ({selectedRowKeys.length})
              </Button>
            </Popconfirm>
          )}
          <Button icon={<SyncOutlined />} onClick={handleRefresh} loading={refreshing}>
            刷新索引
          </Button>
        </Space>
      </div>

      <Table
        columns={columns}
        dataSource={filteredIndices}
        rowKey="id"
        loading={isLoading}
        scroll={{ x: 1500 }}
        pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (total) => `共 ${total} 条` }}
        rowSelection={{
          selectedRowKeys,
          onChange: (keys) => setSelectedRowKeys(keys),
        }}
      />

      <Modal
        title="索引 Mapping"
        open={!!mappingTarget}
        onCancel={() => setMappingTarget(null)}
        footer={<Button onClick={() => setMappingTarget(null)}>关闭</Button>}
        width={800}
      >
        <Typography.Paragraph style={{ overflowWrap: 'anywhere' }}>
          {mappingTarget?.name}
        </Typography.Paragraph>
        {mappingLoading ? (
          <div style={{ textAlign: 'center', padding: 40 }}><Spin tip="获取 Mapping 中..."><div style={{ height: 40 }} /></Spin></div>
        ) : mappingError ? (
          <Alert type="error" showIcon message="获取 Mapping 失败" description={mappingError.message} />
        ) : mappingJson ? (
          <>
            <Typography.Paragraph copyable={{ text: mappingJson }}>复制 Mapping</Typography.Paragraph>
            {Object.keys(mapping).length === 0 && <Alert type="info" showIcon message="该索引暂无 Mapping 定义" />}
            <Editor
              height="55vh"
              language="json"
              value={mappingJson}
              loading="JSON 控件加载中..."
              options={{
                readOnly: true,
                domReadOnly: true,
                minimap: { enabled: false },
                automaticLayout: true,
                folding: true,
                showFoldingControls: 'always',
                lineNumbers: 'on',
                scrollBeyondLastLine: false,
                wordWrap: 'on',
                tabSize: 2,
                ariaLabel: '索引 Mapping JSON',
              }}
            />
          </>
        ) : null}
      </Modal>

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

      <Modal
        title="索引别名"
        open={aliasesModalVisible}
        onCancel={() => setAliasesModalVisible(false)}
        footer={null}
        width={400}
      >
        {aliasesLoading ? (
          <div style={{ textAlign: 'center', padding: 20 }}>加载中...</div>
        ) : aliases.length > 0 ? (
          <List
            size="small"
            bordered
            dataSource={aliases}
            renderItem={(item) => <List.Item><Tag color="blue">{item}</Tag></List.Item>}
          />
        ) : (
          <div style={{ textAlign: 'center', padding: 20, color: '#999' }}>暂无别名</div>
        )}
      </Modal>
    </div>
  )
}
