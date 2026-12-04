import React, { useState, useEffect } from 'react'
import { Table, Button, Modal, Form, Input, Space, Popconfirm, message, Tag, Tree, Tooltip } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, MenuOutlined } from '@ant-design/icons'
import { systemApi } from '../api'

// 菜单配置
const menuTreeData = [
  {
    title: '快速搜索',
    key: '/quick-search',
  },
  {
    title: '集群管理',
    key: '/cluster',
    children: [
      { title: '服务器管理', key: '/server' },
      { title: '集群监控', key: '/monitor' },
    ],
  },
  {
    title: '索引管理',
    key: '/index',
    children: [
      { title: '索引列表', key: '/index/list' },
      { title: '索引模版', key: '/index/template' },
      { title: '模板场景', key: '/index/scenario' },
      { title: '索引创建', key: '/index/create' },
      { title: '批量导入', key: '/index/import' },
      { title: '创建日志', key: '/index/logs' },
    ],
  },
  {
    title: 'DSL工具',
    key: '/dsl',
    children: [
      { title: 'DSL查询', key: '/query' },
      { title: 'DSL生成器', key: '/dsl-generator' },
      { title: '语法参考', key: '/dsl-ref' },
      { title: '快捷模板', key: '/templates' },
    ],
  },
  {
    title: '数据管理',
    key: '/data',
    children: [
      { title: '查询历史', key: '/history' },
      { title: '数据导入', key: '/import' },
      { title: '数据导出', key: '/export' },
      { title: '任务中心', key: '/data/tasks' },
    ],
  },
  {
    title: '系统管理',
    key: '/system',
    children: [
      { title: '用户管理', key: '/system/user' },
      { title: '角色管理', key: '/system/role' },
      { title: '操作日志', key: '/system/log' },
    ],
  },
]

function RoleManage() {
  const [loading, setLoading] = useState(false)
  const [roles, setRoles] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingRole, setEditingRole] = useState(null)
  const [permissionModalVisible, setPermissionModalVisible] = useState(false)
  const [selectedPermissions, setSelectedPermissions] = useState([])
  const [form] = Form.useForm()

  useEffect(() => {
    fetchRoles()
  }, [page, pageSize])

  const fetchRoles = async () => {
    setLoading(true)
    try {
      const res = await systemApi.getRoles({ page: page - 1, size: pageSize })
      if (res.code === 200) {
        setRoles(res.data.content)
        setTotal(res.data.totalElements)
      }
    } catch (error) {
      message.error('获取角色列表失败')
    }
    setLoading(false)
  }

  const handleAdd = () => {
    setEditingRole(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (record) => {
    setEditingRole(record)
    form.setFieldsValue(record)
    setModalVisible(true)
  }

  const handleDelete = async (id) => {
    try {
      const res = await systemApi.deleteRole(id)
      if (res.code === 200) {
        message.success('删除成功')
        fetchRoles()
      }
    } catch (error) {
      message.error('删除失败')
    }
  }

  const handleConfigPermission = (record) => {
    setEditingRole(record)
    setSelectedPermissions(record.menuPermissions || [])
    setPermissionModalVisible(true)
  }

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields()
      const roleData = editingRole ? { ...values, id: editingRole.id } : values

      const res = editingRole ? await systemApi.updateRole(roleData) : await systemApi.createRole(roleData)
      if (res.code === 200) {
        message.success(editingRole ? '更新成功' : '添加成功')
        setModalVisible(false)
        fetchRoles()
      }
    } catch (error) {
      message.error(editingRole ? '更新失败' : '添加失败')
    }
  }

  const handleSubmitPermissions = async () => {
    try {
      const roleData = {
        ...editingRole,
        menuPermissions: selectedPermissions
      }

      const res = await systemApi.updateRole(roleData)
      if (res.code === 200) {
        message.success('权限配置成功')
        setPermissionModalVisible(false)
        fetchRoles()
      }
    } catch (error) {
      message.error('权限配置失败')
    }
  }

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      width: 80,
    },
    {
      title: '角色编码',
      dataIndex: 'roleCode',
      width: 150,
    },
    {
      title: '角色名称',
      dataIndex: 'roleName',
      width: 150,
    },
    {
      title: '描述',
      dataIndex: 'description',
      width: 150,
    },
    {
      title: '菜单权限',
      dataIndex: 'menuPermissions',
      width: 150,
      render: (permissions) => {
        if (!permissions || permissions.length === 0) {
          return <Tag>未配置</Tag>
        }
        
        // 构建菜单树显示
        const buildMenuTree = (treeData, selectedKeys) => {
          const result = []
          treeData.forEach((node, index) => {
            if (selectedKeys.includes(node.key)) {
              result.push(
                <div 
                  key={node.key} 
                  style={{ 
                    padding: '6px 12px',
                    marginBottom: 4,
                    background: 'rgba(24, 144, 255, 0.1)',
                    borderRadius: 4,
                    borderLeft: '3px solid #1890ff'
                  }}
                >
                  <span style={{ color: '#fff', fontWeight: 500, fontSize: 13 }}>{node.title}</span>
                </div>
              )
            }
            if (node.children) {
              node.children.forEach(child => {
                if (selectedKeys.includes(child.key)) {
                  result.push(
                    <div 
                      key={child.key} 
                      style={{ 
                        padding: '4px 12px 4px 28px',
                        marginBottom: 2,
                        background: 'rgba(24, 144, 255, 0.05)',
                        borderRadius: 4,
                        borderLeft: '2px solid #52c41a'
                      }}
                    >
                      <span style={{ color: '#d9d9d9', fontSize: 12 }}>└─ {child.title}</span>
                    </div>
                  )
                }
              })
            }
          })
          return result
        }
        
        return (
          <Tooltip
            title={
              <div style={{ 
                maxHeight: 400, 
                overflow: 'auto',
                padding: '12px 8px',
                minWidth: 250
              }}>
                <div style={{ 
                  color: '#fff', 
                  fontSize: 14, 
                  fontWeight: 600, 
                  marginBottom: 12,
                  paddingBottom: 8,
                  borderBottom: '1px solid rgba(255, 255, 255, 0.2)'
                }}>
                  📋 已配置菜单权限 ({permissions.length})
                </div>
                {buildMenuTree(menuTreeData, permissions)}
              </div>
            }
            overlayStyle={{ 
              maxWidth: 500,
              background: 'linear-gradient(135deg, #1f1f1f 0%, #262626 100%)',
              borderRadius: 8,
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)'
            }}
          >
            <div style={{ 
              display: 'inline-flex', 
              alignItems: 'center',
              padding: '4px 12px',
              background: 'linear-gradient(135deg, #e6f7ff 0%, #bae7ff 100%)',
              borderRadius: 16,
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              border: '1px solid #91d5ff'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'linear-gradient(135deg, #bae7ff 0%, #91d5ff 100%)'
              e.currentTarget.style.boxShadow = '0 2px 8px rgba(24, 144, 255, 0.3)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'linear-gradient(135deg, #e6f7ff 0%, #bae7ff 100%)'
              e.currentTarget.style.boxShadow = 'none'
            }}
            >
              <MenuOutlined style={{ fontSize: 14, color: '#1890ff' }} />
              <span style={{ marginLeft: 6, color: '#1890ff', fontWeight: 500, fontSize: 13 }}>
                {permissions.length}个菜单
              </span>
            </div>
          </Tooltip>
        )
      },
    },
    {
      title: '操作',
      key: 'action',
      width: 250,
      fixed: 'right',
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Button
            type="link"
            onClick={() => handleConfigPermission(record)}
          >
            配置权限
          </Button>
          <Popconfirm
            title="确定要删除此角色吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div style={{ padding: 24 }}>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0 }}>角色管理</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          新增角色
        </Button>
      </div>

      <Table
        loading={loading}
        columns={columns}
        dataSource={roles}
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
        scroll={{ x: 1200 }}
      />

      <Modal
        title={editingRole ? '编辑角色' : '新增角色'}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => setModalVisible(false)}
        width={600}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="roleCode"
            label="角色编码"
            rules={[{ required: true, message: '请输入角色编码' }]}
          >
            <Input placeholder="请输入角色编码" disabled={!!editingRole} />
          </Form.Item>

          <Form.Item
            name="roleName"
            label="角色名称"
            rules={[{ required: true, message: '请输入角色名称' }]}
          >
            <Input placeholder="请输入角色名称" />
          </Form.Item>

          <Form.Item name="description" label="描述">
            <Input.TextArea rows={3} placeholder="请输入描述" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={`配置权限 - ${editingRole?.roleName}`}
        open={permissionModalVisible}
        onOk={handleSubmitPermissions}
        onCancel={() => setPermissionModalVisible(false)}
        width={700}
      >
        <div style={{ maxHeight: '500px', overflow: 'auto' }}>
          <Tree
            checkable
            checkedKeys={selectedPermissions}
            onCheck={(checkedKeys) => setSelectedPermissions(checkedKeys)}
            treeData={menuTreeData}
            defaultExpandAll
            showLine
          />
        </div>
      </Modal>
    </div>
  )
}

export default RoleManage
