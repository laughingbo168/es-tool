import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Layout, Menu, Avatar, Dropdown, Space, Radio, message, Modal, Form, Input } from 'antd'
import {
  DatabaseOutlined,
  SearchOutlined,
  FileTextOutlined,
  ClusterOutlined,
  HistoryOutlined,
  ImportOutlined,
  ExportOutlined,
  BookOutlined,
  AppstoreOutlined,
  ToolOutlined,
  UserOutlined,
  SettingOutlined,
  LogoutOutlined,
  PlusOutlined,
  UploadOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  BgColorsOutlined,
  ThunderboltOutlined,
  KeyOutlined,
} from '@ant-design/icons'

const { Header, Sider, Content } = Layout

// 页面组件
import Login from './pages/Login'
import EsServerManage from './pages/EsServerManage'
import EsQueryTool from './pages/EsQueryTool'
import QuickSearch from './pages/QuickSearch'
import IndexList from './pages/IndexList'
import IndexTemplateManage from './pages/IndexTemplateManage'
import IndexCreateManage from './pages/IndexCreateManage'
import IndexImport from './pages/IndexImport'
import IndexCreateLog from './pages/IndexCreateLog'
import IndexTemplateScenario from './pages/IndexTemplateScenario'
import EsClusterMonitor from './pages/EsClusterMonitor'
import EsQueryHistory from './pages/EsQueryHistory'
import EsDataImport from './pages/EsDataImport'
import EsDataExport from './pages/EsDataExport'
import EsDataTaskCenter from './pages/EsDataTaskCenter'
import EsDslRef from './pages/EsDslRef'
import EsTemplates from './pages/EsTemplates'
import DslGenerator from './pages/DslGenerator'
import UserManage from './pages/UserManage'
import RoleManage from './pages/RoleManage'
import OperationLog from './pages/OperationLog'

// 主题配置
import { themes, saveTheme, loadTheme } from './theme'
import { authApi } from './api'

// 用户菜单
const userMenuItems = [
  { key: 'change-password', icon: <KeyOutlined />, label: '修改密码' },
  { key: 'theme', icon: <BgColorsOutlined />, label: '切换主题' },
  { type: 'divider' },
  { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', danger: true },
]

function App() {
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [openKeys, setOpenKeys] = useState([])
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [loading, setLoading] = useState(true)
  const [currentTheme, setCurrentTheme] = useState('default')
  const [themeModalVisible, setThemeModalVisible] = useState(false)
  const [passwordModalVisible, setPasswordModalVisible] = useState(false)
  const [passwordSubmitting, setPasswordSubmitting] = useState(false)
  const [userInfo, setUserInfo] = useState({ username: '', roleName: '' })
  const [passwordForm] = Form.useForm()

  useEffect(() => {
    // 检查登录状态
    const token = localStorage.getItem('token')
    setIsLoggedIn(!!token)
    if (token) {
      setUserInfo({
        username: localStorage.getItem('username') || '管理员',
        roleName: localStorage.getItem('roleName') || '普通用户'
      })
    }
    // 加载保存的主题
    setCurrentTheme(loadTheme())
    setLoading(false)
  }, [])

  const handleMenuClick = ({ key }) => {
    if (key === 'theme') {
      setThemeModalVisible(true)
    } else {
      navigate(key)
    }
  }

  const handleUserMenuClick = ({ key }) => {
    if (key === 'logout') {
      localStorage.removeItem('token')
      localStorage.removeItem('username')
      localStorage.removeItem('role')
      localStorage.removeItem('roleName')
      localStorage.removeItem('realName')
      localStorage.removeItem('roleId')
      localStorage.removeItem('menuPermissions')
      setIsLoggedIn(false)
      setUserInfo({ username: '', roleName: '' })
      navigate('/login')
    } else if (key === 'theme') {
      setThemeModalVisible(true)
    } else if (key === 'change-password') {
      passwordForm.resetFields()
      setPasswordModalVisible(true)
    }
  }

  const handleOpenChange = (keys) => {
    setOpenKeys(keys)
  }

  const handleThemeChange = (themeKey) => {
    setCurrentTheme(themeKey)
    saveTheme(themeKey)
    message.success(`主题已切换为: ${themes[themeKey].name}`)
    setThemeModalVisible(false)
  }

  const handleChangePassword = async () => {
    try {
      const values = await passwordForm.validateFields()
      setPasswordSubmitting(true)
      const result = await authApi.changePassword({
        username: userInfo.username,
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      })
      if (result.code !== 200) {
        message.error(result.message || '密码修改失败')
        return
      }
      message.success(result.message || '密码修改成功，请重新登录')
      setPasswordModalVisible(false)
      ;['token', 'username', 'role', 'roleName', 'realName', 'roleId', 'menuPermissions'].forEach((key) => localStorage.removeItem(key))
      setIsLoggedIn(false)
      setUserInfo({ username: '', roleName: '' })
      navigate('/login')
    } finally {
      setPasswordSubmitting(false)
    }
  }

  // 登录页面
  if (location.pathname === '/login') {
    if (isLoggedIn) {
      navigate('/')
      return null
    }
    return <Login />
  }

  // 未登录则跳转到登录页
  if (!loading && !isLoggedIn) {
    navigate('/login')
    return null
  }

  const renderContent = () => {
    const path = location.pathname
    switch (true) {
      case path === '/server' || path === '/server/manage': return <EsServerManage />
      case path === '/monitor' || path === '/cluster': return <EsClusterMonitor />
      case path === '/index/list' || path === '/index' || path === '/index/': return <IndexList />
      case path === '/index/template': return <IndexTemplateManage />
      case path === '/index/create': return <IndexCreateManage />
      case path === '/index/scenario': return <IndexTemplateScenario />
      case path === '/index/import': return <IndexImport />
      case path === '/index/logs': return <IndexCreateLog />
      case path === '/query': return <EsQueryTool />
      case path === '/quick-search': return <QuickSearch />
      case path === '/dsl-generator': return <DslGenerator />
      case path === '/dsl-ref': return <EsDslRef />
      case path === '/templates': return <EsTemplates />
      case path === '/history': return <EsQueryHistory />
      case path === '/import' || path === '/data/import': return <EsDataImport />
      case path === '/export' || path === '/data/export': return <EsDataExport />
      case path === '/data/tasks': return <EsDataTaskCenter />
      case path === '/system/user': return <UserManage />
      case path === '/system/role': return <RoleManage />
      case path === '/system/log': return <OperationLog />
      default: return <EsServerManage />
    }
  }

  // 所有菜单项（完整列表）
  const allMenuItems = [
    {
      key: '/quick-search',
      icon: <ThunderboltOutlined />,
      label: '快速搜索',
    },
    {
      key: 'cluster',
      icon: <ClusterOutlined />,
      label: '集群管理',
      children: [
        { key: '/server', icon: <DatabaseOutlined />, label: '服务器管理' },
        { key: '/monitor', icon: <ClusterOutlined />, label: '集群监控' },
      ],
    },
    {
      key: 'index',
      icon: <FileTextOutlined />,
      label: '索引管理',
      children: [
        { key: '/index/list', icon: <FileTextOutlined />, label: '索引列表' },
        { key: '/index/template', icon: <AppstoreOutlined />, label: '索引模版' },
        { key: '/index/scenario', icon: <AppstoreOutlined />, label: '模板场景' },
        { key: '/index/create', icon: <PlusOutlined />, label: '索引创建' },
        { key: '/index/import', icon: <UploadOutlined />, label: '批量导入' },
        { key: '/index/logs', icon: <HistoryOutlined />, label: '创建日志' },
      ],
    },
    {
      key: 'dsl',
      icon: <SearchOutlined />,
      label: 'DSL工具',
      children: [
        { key: '/query', icon: <SearchOutlined />, label: 'DSL查询' },
        { key: '/dsl-generator', icon: <ToolOutlined />, label: 'DSL生成器' },
        { key: '/dsl-ref', icon: <BookOutlined />, label: '语法参考' },
        { key: '/templates', icon: <AppstoreOutlined />, label: '快捷模板' },
      ],
    },
    {
      key: 'data',
      icon: <HistoryOutlined />,
      label: '数据管理',
      children: [
        { key: '/history', icon: <HistoryOutlined />, label: '查询历史' },
        { key: '/import', icon: <ImportOutlined />, label: '数据导入' },
        { key: '/export', icon: <ExportOutlined />, label: '数据导出' },
        { key: '/data/tasks', icon: <HistoryOutlined />, label: '任务中心' },
      ],
    },
    {
      key: 'system',
      icon: <SettingOutlined />,
      label: '系统管理',
      children: [
        { key: '/system/user', icon: <UserOutlined />, label: '用户管理' },
        { key: '/system/role', icon: <SettingOutlined />, label: '角色管理' },
        { key: '/system/log', icon: <HistoryOutlined />, label: '操作日志' },
      ],
    },
  ]

  // 根据用户权限过滤菜单
  const filterMenusByPermission = (menus, permissions) => {
    if (!permissions || permissions.length === 0) {
      return []
    }
    
    return menus.map(menu => {
      // 如果有子菜单
      if (menu.children && menu.children.length > 0) {
        // 过滤子菜单
        const filteredChildren = menu.children.filter(child => 
          permissions.includes(child.key)
        )
        
        // 如果有子菜单有权限，则返回带过滤后子菜单的父菜单
        if (filteredChildren.length > 0) {
          return {
            ...menu,
            children: filteredChildren
          }
        }
        return null // 没有子菜单有权限，返回null
      }
      
      // 没有子菜单，直接检查是否有权限
      return permissions.includes(menu.key) ? menu : null
    }).filter(item => item !== null) // 过滤掉null项
  }

  // 获取当前用户的菜单
  const menuItems = React.useMemo(() => {
    const userRole = localStorage.getItem('role')
    
    console.log('当前用户角色:', userRole)
    
    // 超级管理员显示所有菜单
    if (userRole === 'SUPER_ADMIN') {
      console.log('超级管理员，显示所有菜单')
      return allMenuItems
    }
    
    // 普通用户根据角色权限显示菜单
    const roleId = localStorage.getItem('roleId')
    console.log('角色ID:', roleId)
    
    if (!roleId) {
      console.log('没有角色ID，返回空菜单')
      return []
    }
    
    // 从 localStorage 中获取角色的菜单权限（需要在登录时保存）
    const menuPermissionsStr = localStorage.getItem('menuPermissions') || '[]'
    console.log('菜单权限字符串:', menuPermissionsStr)
    
    const menuPermissions = JSON.parse(menuPermissionsStr)
    console.log('解析后的菜单权限:', menuPermissions)
    
    if (menuPermissions.length === 0) {
      console.log('菜单权限为空，返回空菜单')
      return []
    }
    
    const filteredMenus = filterMenusByPermission(allMenuItems, menuPermissions)
    console.log('过滤后的菜单:', filteredMenus)
    
    return filteredMenus
  }, [userInfo])

  const isDarkTheme = currentTheme === 'dark'

  return (
    <Layout style={{ minHeight: '100vh', background: isDarkTheme ? '#000' : undefined }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        trigger={null}
        width={220}
        collapsedWidth={64}
        theme={isDarkTheme ? 'dark' : 'light'}
        style={{
          overflow: 'hidden',
          height: '100vh',
          position: 'fixed',
          left: 0,
          top: 0,
          bottom: 0,
          borderRight: isDarkTheme ? '1px solid #303030' : '1px solid #f0f0f0',
        }}
      >
        {/* Logo区域 */}
        <div
          style={{
            height: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'space-between',
            padding: collapsed ? '0' : '0 16px',
            borderBottom: isDarkTheme ? '1px solid #303030' : '1px solid #f0f0f0',
          }}
        >
          <span
            style={{
              fontSize: collapsed ? 16 : 18,
              fontWeight: 'bold',
              color: themes[currentTheme].token.colorPrimary,
            }}
          >
            {collapsed ? 'ES' : 'ES管理平台'}
          </span>
          <div
            onClick={() => setCollapsed(!collapsed)}
            style={{
              cursor: 'pointer',
              fontSize: 16,
              color: isDarkTheme ? '#a6a6a6' : '#666',
              padding: 4,
            }}
          >
            {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          </div>
        </div>

        {/* 菜单区域 */}
        <div style={{ overflow: 'auto', paddingTop: 8 }}>
          <Menu
            mode="inline"
            selectedKeys={[location.pathname]}
            openKeys={openKeys}
            onOpenChange={handleOpenChange}
            onClick={handleMenuClick}
            theme={isDarkTheme ? 'dark' : 'light'}
            inlineCollapsed={collapsed}
            style={{ border: 'none' }}
            items={menuItems}
          />
        </div>
      </Sider>

      <Layout style={{ marginLeft: collapsed ? 64 : 220, transition: 'margin-left 0.2s', background: isDarkTheme ? '#000' : undefined }}>
        <Header
          style={{
            padding: '0 24px',
            background: isDarkTheme ? '#141414' : '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            borderBottom: isDarkTheme ? '1px solid #303030' : '1px solid #f0f0f0',
            height: 64,
            color: isDarkTheme ? '#e8e8e8' : undefined,
          }}
        >
          <Space size={16}>
            <Dropdown
              menu={{ items: userMenuItems, onClick: handleUserMenuClick }}
              placement="bottomRight"
            >
              <Space style={{ cursor: 'pointer', color: isDarkTheme ? '#e8e8e8' : undefined }}>
                <Avatar size="small" icon={<UserOutlined />} />
                <div style={{ display: 'flex', flexDirection: 'column', lineHeight: '1.2' }}>
                  <span style={{ fontSize: 13, fontWeight: 500 }}>{userInfo.username}</span>
                  <span style={{ fontSize: 11, opacity: 0.7 }}>{userInfo.roleName}</span>
                </div>
              </Space>
            </Dropdown>
          </Space>
        </Header>

        <Content style={{ margin: 16, minHeight: 280 }}>
          {renderContent()}
        </Content>
      </Layout>

      {/* 主题切换弹窗 */}
      <Modal
        title="切换主题"
        open={themeModalVisible}
        onCancel={() => setThemeModalVisible(false)}
        footer={null}
        width={400}
      >
        <Radio.Group
          value={currentTheme}
          onChange={(e) => handleThemeChange(e.target.value)}
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          {Object.entries(themes).map(([key, theme]) => (
            <Radio key={key} value={key} style={{ fontSize: 14 }}>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
              }}>
                <span style={{
                  width: 16,
                  height: 16,
                  borderRadius: 4,
                  background: theme.token.colorPrimary,
                  display: 'inline-block',
                }} />
                {theme.name}
                {currentTheme === key && <span style={{ color: '#52c41a', fontSize: 12 }}>(当前)</span>}
              </span>
            </Radio>
          ))}
        </Radio.Group>
      </Modal>

      <Modal
        title="修改密码"
        open={passwordModalVisible}
        onCancel={() => setPasswordModalVisible(false)}
        onOk={handleChangePassword}
        confirmLoading={passwordSubmitting}
        okText="确认修改"
        cancelText="取消"
        destroyOnClose
      >
        <Form form={passwordForm} layout="vertical">
          <Form.Item name="currentPassword" label="当前密码" rules={[{ required: true, message: '请输入当前密码' }]}>
            <Input.Password autoComplete="current-password" placeholder="请输入当前密码" />
          </Form.Item>
          <Form.Item name="newPassword" label="新密码" rules={[{ required: true, min: 8, message: '新密码至少为 8 位' }]}>
            <Input.Password autoComplete="new-password" placeholder="至少 8 位" />
          </Form.Item>
          <Form.Item
            name="confirmPassword"
            label="确认新密码"
            dependencies={['newPassword']}
            rules={[
              { required: true, message: '请再次输入新密码' },
              ({ getFieldValue }) => ({ validator: (_, value) => !value || getFieldValue('newPassword') === value ? Promise.resolve() : Promise.reject(new Error('两次输入的新密码不一致')) }),
            ]}
          >
            <Input.Password autoComplete="new-password" placeholder="请再次输入新密码" />
          </Form.Item>
        </Form>
      </Modal>
    </Layout>
  )
}

export default App
