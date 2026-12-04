import React, { useState, useEffect } from 'react'
import { Table, Button, Space, Popconfirm, message, Tag, Input, Select, DatePicker, Modal, InputNumber } from 'antd'
import { DeleteOutlined, ClearOutlined, ReloadOutlined, ScissorOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { systemApi } from '../api'

const { Search } = Input
const { Option } = Select

function OperationLog() {
  const [loading, setLoading] = useState(false)
  const [logs, setLogs] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [username, setUsername] = useState('')
  const [module, setModule] = useState('')
  const [operationType, setOperationType] = useState('')

  useEffect(() => {
    fetchLogs()
  }, [page, pageSize, username, module, operationType])

  const fetchLogs = async () => {
    setLoading(true)
    try {
      const params = { page: page - 1, size: pageSize }
      if (username) params.username = username
      if (module) params.module = module
      if (operationType) params.operationType = operationType

      const res = await systemApi.getLogs(params)
      if (res.code === 200) {
        setLogs(res.data.content)
        setTotal(res.data.totalElements)
      } else {
        console.error('获取日志失败:', res)
      }
    } catch (error) {
      console.error('获取操作日志失败', error)
      message.error('获取操作日志失败')
    }
    setLoading(false)
  }

  const handleDelete = async (id) => {
    try {
      const res = await systemApi.deleteLog(id)
      if (res.code === 200) {
        message.success('删除成功')
        fetchLogs()
      }
    } catch (error) {
      message.error('删除失败')
    }
  }

  const handleClearAll = async () => {
    try {
      const res = await systemApi.clearLogs()
      if (res.code === 200) {
        message.success('清空成功')
        fetchLogs()
      }
    } catch (error) {
      message.error('清空失败')
    }
  }

  const handleBatchDelete = async () => {
    Modal.confirm({
      title: '批量删除日志',
      content: (
        <div>
          <p>请输入要删除多少天前的日志：</p>
          <InputNumber
            min={1}
            max={365}
            defaultValue={30}
            style={{ width: '100%' }}
            addonAfter="天"
            id="batch-delete-days"
          />
          <p style={{ marginTop: 8, color: '#999', fontSize: 12 }}>
            例如：输入30将删除30天前的所有日志
          </p>
        </div>
      ),
      onOk: async () => {
        const daysInput = document.getElementById('batch-delete-days')
        const days = daysInput ? parseInt(daysInput.value) || 30 : 30

        if (days <= 0) {
          message.error('天数必须大于0')
          return Promise.reject()
        }

        try {
          const res = await systemApi.batchDeleteLogs({ ids: [], days })
          if (res.code === 200) {
            message.success(res.message || `成功删除`)
            fetchLogs()
          } else {
            message.error(res.message || '删除失败')
          }
        } catch (error) {
          message.error('删除失败')
        }
      },
      okText: '确定删除',
      cancelText: '取消',
    })
  }

  const handleUsernameSearch = (value) => {
    setUsername(value)
    setPage(1)
  }

  const handleModuleChange = (value) => {
    setModule(value || '')
    setPage(1)
  }

  const handleOperationTypeChange = (value) => {
    setOperationType(value || '')
    setPage(1)
  }

  const handleReset = () => {
    setUsername('')
    setModule('')
    setOperationType('')
    setPage(1)
  }

  const getOperationTypeTag = (type) => {
    const colorMap = {
      CREATE: 'green',
      UPDATE: 'blue',
      DELETE: 'red',
      QUERY: 'cyan'
    }
    const textMap = {
      CREATE: '新增',
      UPDATE: '修改',
      DELETE: '删除',
      QUERY: '查询'
    }
    return <Tag color={colorMap[type] || 'default'}>{textMap[type] || type}</Tag>
  }

  const getStatusTag = (status) => {
    return status === 'SUCCESS'
      ? <Tag color="success">成功</Tag>
      : <Tag color="error">失败</Tag>
  }

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      width: 80,
    },
    {
      title: '操作用户',
      dataIndex: 'username',
      width: 120,
    },
    {
      title: '操作模块',
      dataIndex: 'module',
      width: 120,
    },
    {
      title: '操作类型',
      dataIndex: 'operationType',
      width: 100,
      render: (type) => getOperationTypeTag(type),
    },
    {
      title: '操作描述',
      dataIndex: 'description',
      width: 200,
      ellipsis: true,
    },
    {
      title: '请求方法',
      dataIndex: 'requestMethod',
      width: 100,
      render: (method) => <Tag>{method}</Tag>,
    },
    {
      title: 'IP地址',
      dataIndex: 'ipAddress',
      width: 130,
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 80,
      render: (status) => getStatusTag(status),
    },
    {
      title: '执行时长',
      dataIndex: 'executeTime',
      width: 100,
      render: (time) => time ? `${time}ms` : '-',
    },
    {
      title: '操作时间',
      dataIndex: 'createTime',
      width: 180,
      render: (time) => time ? dayjs(time).format('YYYY-MM-DD HH:mm:ss') : '-',
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      fixed: 'right',
      render: (_, record) => (
        <Popconfirm
          title="确定要删除此日志吗？"
          onConfirm={() => handleDelete(record.id)}
          okText="确定"
          cancelText="取消"
        >
          <Button type="link" danger icon={<DeleteOutlined />} size="small">
            删除
          </Button>
        </Popconfirm>
      ),
    },
  ]

  return (
    <div style={{ padding: 24 }}>
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ margin: 0, marginBottom: 16 }}>操作日志</h2>

        <Space wrap style={{ marginBottom: 16 }}>
          <Search
            placeholder="搜索用户名"
            allowClear
            style={{ width: 200 }}
            onSearch={handleUsernameSearch}
            onChange={(e) => !e.target.value && setUsername('')}
          />

          <Select
            placeholder="选择模块"
            allowClear
            style={{ width: 150 }}
            value={module || undefined}
            onChange={handleModuleChange}
          >
            <Option value="用户管理">用户管理</Option>
            <Option value="角色管理">角色管理</Option>
            <Option value="服务器管理">服务器管理</Option>
            <Option value="索引管理">索引管理</Option>
            <Option value="数据导入">数据导入</Option>
            <Option value="数据导出">数据导出</Option>
          </Select>

          <Select
            placeholder="操作类型"
            allowClear
            style={{ width: 120 }}
            value={operationType || undefined}
            onChange={handleOperationTypeChange}
          >
            <Option value="CREATE">新增</Option>
            <Option value="UPDATE">修改</Option>
            <Option value="DELETE">删除</Option>
            <Option value="QUERY">查询</Option>
          </Select>

          <Button icon={<ReloadOutlined />} onClick={handleReset}>
            重置
          </Button>

          <Button
            type="primary"
            danger
            icon={<ScissorOutlined />}
            onClick={handleBatchDelete}
          >
            批量删除
          </Button>
        </Space>
      </div>

      <Table
        loading={loading}
        columns={columns}
        dataSource={logs}
        rowKey="id"
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条`,
          onChange: (p, ps) => {
            setPage(p)
            setPageSize(ps)
          },
        }}
        scroll={{ x: 1400 }}
      />
    </div>
  )
}

export default OperationLog