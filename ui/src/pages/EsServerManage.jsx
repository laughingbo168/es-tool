import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Table, Button, Space, Input, Tag, Modal, Form, Select, InputNumber, message, Popconfirm, Tooltip } from 'antd'
import { PlusOutlined, SearchOutlined, EditOutlined, DeleteOutlined, LinkOutlined, SyncOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { esServerApi, esIndexApi } from '../api'

export default function EsServerManage() {
  const queryClient = useQueryClient()
  const [form] = Form.useForm()
  const [modalVisible, setModalVisible] = useState(false)
  const [editingServer, setEditingServer] = useState(null)
  const [searchName, setSearchName] = useState('')

  // 查询服务器列表
  const { data: servers = [], isLoading } = useQuery({
    queryKey: ['esServers', searchName],
    queryFn: () => searchName ? esServerApi.search(searchName) : esServerApi.list(),
  })

  // 添加/更新服务器
  const saveMutation = useMutation({
    mutationFn: (data) => editingServer ? esServerApi.update(editingServer.id, data) : esServerApi.create(data),
    onSuccess: () => {
      message.success(editingServer ? '更新成功' : '添加成功')
      setModalVisible(false)
      queryClient.invalidateQueries({ queryKey: ['esServers'] })
    },
    onError: (error) => message.error(error.message || '操作失败'),
  })

  // 删除服务器
  const deleteMutation = useMutation({
    mutationFn: (id) => esServerApi.delete(id),
    onSuccess: () => {
      message.success('删除成功')
      queryClient.invalidateQueries({ queryKey: ['esServers'] })
    },
    onError: (error) => message.error(error.message || '删除失败'),
  })

  // 测试连接
  const testMutation = useMutation({
    mutationFn: (id) => esServerApi.testConnection(id),
    onSuccess: (res) => {
      const result = res.data
      if (res.code === 200 && result?.success) {
        message.success('连接成功')
      } else {
        message.error(res.message || result?.message || '连接失败')
      }
      Modal.info({
        title: result?.success ? '连接检测结果' : '连接检测失败',
        width: 760,
        content: (
          <Table
            size="small"
            pagination={false}
            rowKey="endpoint"
            dataSource={result?.nodes || []}
            columns={[
              { title: '节点', dataIndex: 'endpoint', ellipsis: true },
              { title: '状态', dataIndex: 'success', width: 90, render: (success) => <Tag color={success ? 'green' : 'red'}>{success ? '可用' : '失败'}</Tag> },
              { title: '耗时', dataIndex: 'responseTimeMs', width: 90, render: (value) => `${value} ms` },
              { title: '集群', dataIndex: 'clusterName', width: 140, ellipsis: true },
              { title: '版本', dataIndex: 'version', width: 100 },
              { title: '失败原因', dataIndex: 'errorMessage', ellipsis: true },
            ]}
          />,
        ),
      })
      queryClient.invalidateQueries({ queryKey: ['esServers'] })
    },
    onError: (error) => message.error(error.message || '连接失败'),
  })

  // 刷新索引
  const refreshMutation = useMutation({
    mutationFn: (id) => esIndexApi.refresh(id),
    onSuccess: () => message.success('索引刷新成功'),
    onError: () => message.error('索引刷新失败'),
  })

  const handleAdd = () => {
    setEditingServer(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (record) => {
    setEditingServer(record)
    form.setFieldsValue(record)
    setModalVisible(true)
  }

  const handleSave = () => {
    form.validateFields().then((values) => {
      saveMutation.mutate(values)
    })
  }

  const columns = [
    { title: '服务器名称', dataIndex: 'name', width: 150, fixed: 'left' },
    { title: '集群名称', dataIndex: 'clusterName', width: 150 },
    { title: '节点地址', dataIndex: 'hostList', width: 200, ellipsis: true },
    {
      title: '引擎类型',
      dataIndex: 'engineType',
      width: 120,
      render: (val) => (
        <Tag color={val === 'opensearch' ? 'purple' : 'blue'}>
          {val === 'opensearch' ? 'OpenSearch' : 'Elasticsearch'}
        </Tag>
      ),
    },
    { title: '版本', dataIndex: 'version', width: 80 },
    {
      title: '连接状态',
      dataIndex: 'status',
      width: 100,
      render: (status) => <Tag color={status === 'online' ? 'green' : 'red'}>{status === 'online' ? '在线' : '离线'}</Tag>,
    },
    {
      title: '最近检测',
      dataIndex: 'lastCheckTime',
      width: 160,
      render: (val) => val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-',
    },
    { title: '最后错误', dataIndex: 'lastError', width: 180, ellipsis: true },
    { title: '描述', dataIndex: 'description', ellipsis: true },
    {
      title: '创建时间',
      dataIndex: 'createTime',
      width: 160,
      render: (val) => val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-'
    },
    {
      title: '操作',
      width: 120,
      fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Tooltip title="获取索引">
            <Button
              type="text"
              size="small"
              icon={<SyncOutlined />}
              onClick={() => refreshMutation.mutate(record.id)}
              loading={refreshMutation.isPending}
            />
          </Tooltip>
          <Tooltip title="连接测试">
            <Button
              type="text"
              size="small"
              icon={<LinkOutlined />}
              onClick={() => testMutation.mutate(record.id)}
            />
          </Tooltip>
          <Tooltip title="修改">
            <Button
              type="text"
              size="small"
              icon={<EditOutlined />}
              onClick={() => handleEdit(record)}
            />
          </Tooltip>
          <Popconfirm
            title="确认删除"
            description="删除后无法恢复，确定要删除吗？"
            onConfirm={() => deleteMutation.mutate(record.id)}
          >
            <Tooltip title="删除">
              <Button type="text" size="small" danger icon={<DeleteOutlined />} />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <Space>
          <Input
            placeholder="搜索服务器名称"
            prefix={<SearchOutlined />}
            value={searchName}
            onChange={(e) => setSearchName(e.target.value)}
            style={{ width: 200 }}
            allowClear
          />
        </Space>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          添加服务器
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={servers.data || servers}
        rowKey="id"
        loading={isLoading}
        scroll={{ x: 1300 }}
        pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (total) => `共 ${total} 条` }}
      />

      <Modal
        title={editingServer ? '编辑服务器' : '添加服务器'}
        open={modalVisible}
        onOk={handleSave}
        onCancel={() => setModalVisible(false)}
        confirmLoading={saveMutation.isPending}
        width={600}
      >
        <Form form={form} layout="vertical" initialValues={{ scheme: 'http', status: 'offline' }}>
          <Form.Item
            name="name"
            label="服务器名称"
            rules={[{ required: true, message: '请输入服务器名称' }]}
          >
            <Input placeholder="请输入服务器名称" />
          </Form.Item>
          <Form.Item name="clusterName" label="集群名称">
            <Input placeholder="请输入集群名称" />
          </Form.Item>
          <Form.Item
            name="hostList"
            label="节点地址"
            rules={[{ required: true, message: '请输入节点地址' }]}
            extra="多个节点用逗号分隔，如: host1:9200,host2:9200"
          >
            <Input.TextArea rows={2} placeholder="请输入节点地址" />
          </Form.Item>
          <Space style={{ width: '100%' }}>
            <Form.Item name="scheme" label="协议" style={{ width: 120 }}>
              <Select
                options={[
                  { label: 'HTTP', value: 'http' },
                  { label: 'HTTPS', value: 'https' },
                ]}
              />
            </Form.Item>
            <Form.Item name="engineType" label="引擎类型" style={{ width: 160 }}>
              <Select
                options={[
                  { label: 'Elasticsearch', value: 'elasticsearch' },
                  { label: 'OpenSearch', value: 'opensearch' },
                ]}
              />
            </Form.Item>
            <Form.Item name="version" label="版本" style={{ width: 120 }}>
              <Input placeholder="如: 7.8.0" />
            </Form.Item>
            <Form.Item name="username" label="用户名" style={{ flex: 1 }}>
              <Input placeholder="认证用户(可选)" />
            </Form.Item>
          </Space>
          <Form.Item name="password" label="密码">
            <Input.Password placeholder="认证密码(可选)" />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={3} placeholder="请输入描述信息" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
