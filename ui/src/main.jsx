import React, { useState, useEffect, useCallback } from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ConfigProvider } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import App from './App'
import { getThemeConfig, loadTheme } from './theme'
import './index.css'

// Monaco Editor worker 配置
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'
import jsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker'
import { loader } from '@monaco-editor/react'
loader.config({ paths: { vs: '/estool/monaco-editor/vs' } })
window.MonacoEnvironment = {
  getWorker(_, label) {
    if (label === 'json') return new jsonWorker()
    return new editorWorker()
  },
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

// 路由守卫组件
const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem('token')
  if (!token) {
    return <Navigate to="/login" replace />
  }
  return children
}

// 主题组件 - 监听 localStorage 变化
const ThemeProvider = ({ children }) => {
  const [themeKey, setThemeKey] = useState(() => loadTheme())

  const handleStorageChange = useCallback((e) => {
    if (e.key === 'theme' && e.newValue) {
      setThemeKey(e.newValue)
    }
  }, [])

  useEffect(() => {
    // 监听其他标签页的主题变化
    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [handleStorageChange])

  const themeConfig = getThemeConfig(themeKey)

  return (
    <ConfigProvider theme={{ token: themeConfig.token }}>
      {children}
    </ConfigProvider>
  )
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <BrowserRouter basename="/estool">
          <Routes>
            <Route path="/login" element={<App />} />
            <Route
              path="/*"
              element={
                <PrivateRoute>
                  <App />
                </PrivateRoute>
              }
            />
          </Routes>
        </BrowserRouter>
      </ThemeProvider>
    </QueryClientProvider>
  </React.StrictMode>
)
