import React, { useState } from 'react'
import { Form, Input, Button, Card, message } from 'antd'
import { UserOutlined, LockOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import './Login.css'

export default function Login() {
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const onFinish = async (values) => {
    setLoading(true)
    try {
      const response = await fetch('/estool/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })
      const data = await response.json()
      if (data.code === 200) {
        // 保存用户信息到 localStorage
        localStorage.setItem('token', data.data.token)
        localStorage.setItem('username', data.data.username)
        localStorage.setItem('role', data.data.role)
        localStorage.setItem('roleName', data.data.roleName || '普通用户')
        if (data.data.realName) {
          localStorage.setItem('realName', data.data.realName)
        }
        if (data.data.roleId) {
          localStorage.setItem('roleId', data.data.roleId)
        }
        // 保存菜单权限
        if (data.data.menuPermissions) {
          localStorage.setItem('menuPermissions', data.data.menuPermissions)
        }
        
        message.success(`欢迎，${data.data.roleName || data.data.username}！`)
        navigate('/')
      } else {
        message.error(data.message || '用户名或密码错误')
      }
    } catch (error) {
      message.error('登录失败，请检查服务器连接')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-container">
      <Card className="login-card" bordered={false}>
        <div className="login-header">
          <h1>ES管理平台</h1>
          <p>Elasticsearch 索引管理工具</p>
        </div>
        <Form
          name="login"
          onFinish={onFinish}
          autoComplete="off"
          size="large"
        >
          <Form.Item
            name="username"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input
              prefix={<UserOutlined />}
              placeholder="用户名"
            />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="密码"
            />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              block
            >
              登录
            </Button>
          </Form.Item>
        </Form>
        <p className="login-account-hint">需要账户请联系张华波</p>
      </Card>
    </div>
  )
}
