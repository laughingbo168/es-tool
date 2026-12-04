import React, { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Card, Button, Space, Input, InputNumber, DatePicker, Switch, Select, message } from 'antd'
import { indexCreateApi, esServerApi } from '../api'

// 别名预览组件
const AliasPreview = ({ prefix, startDate, endDate, interval, hasOther }) => {
  const [aliasList, setAliasList] = useState([])

  React.useEffect(() => {
    const generateAliases = () => {
      if (!startDate || !endDate || !interval) return []
      const result = []
      const start = new Date(startDate)
      const end = new Date(endDate)
      let current = new Date(start)
      while (current <= end) {
        const dateStr = current.toISOString().split('T')[0].replace(/-/g, '')
        result.push({
          index: `${prefix}-${dateStr}`,
          readAlias: `${prefix}-r-${dateStr}`,
          writeAlias: `${prefix}-w-${dateStr}`,
        })
        current.setDate(current.getDate() + parseInt(interval))
      }
      if (hasOther) {
        result.push({
          index: `${prefix}-other`,
          readAlias: `${prefix}-r-other`,
          writeAlias: `${prefix}-w-other`,
          isOther: true,
        })
      }
      return result
    }
    setAliasList(generateAliases())
  }, [prefix, startDate, endDate, interval, hasOther])

  const aliasTagStyle = {
    padding: '4px 12px',
    borderRadius: 4,
    fontSize: 12,
  }

  return (
    <div>
      <div style={{ marginBottom: 8, fontSize: 12, color: '#666' }}>将创建以下索引和别名：</div>
      <div style={{ maxHeight: 200, overflow: 'auto' }}>
        {aliasList.length === 0 && (
          <div style={{ color: '#999', textAlign: 'center', padding: 16 }}>请选择日期范围</div>
        )}
        {aliasList.map((item, idx) => (
          <div key={idx} style={{ marginBottom: 8, padding: 8, background: '#f9f9f9', borderRadius: 4 }}>
            <div style={{ fontWeight: 500, color: '#17233d', marginBottom: 4 }}>{item.index}</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
              <span
                style={{
                  ...aliasTagStyle,
                  background: '#e6f4ff',
                  color: '#1890ff',
                  border: '1px solid #91d5ff',
                }}
              >
                读: {item.readAlias}
              </span>
              <span
                style={{
                  ...aliasTagStyle,
                  background: '#f6ffed',
                  color: '#52c41a',
                  border: '1px solid #b7eb8f',
                }}
              >
                写: {item.writeAlias}
              </span>
            </div>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 12, color: '#666', fontSize: 12 }}>共 {aliasList.length} 个索引</div>
    </div>
  )
}

// 工具函数
const formatJson = (obj) => {
  return JSON.stringify(obj, null, 2)
    .replace(/"([^"]+)":/g, '<span style="color:#79b8ff">"$1"</span>:')
    .replace(/: "([^"]+)"/g, ': <span style="color:#9ecbff">"$1"</span>')
    .replace(/: (\d+\.?\d*)/g, ': <span style="color:#f9826c">$1</span>')
}

// 预览区域样式
const previewStyle = {
  background: '#17233d',
  borderRadius: 8,
  padding: 16,
  color: '#fff',
  fontFamily: "'Monaco', 'Menlo', monospace",
  fontSize: 12,
  lineHeight: 1.6,
  overflow: 'auto',
  maxHeight: 400,
  whiteSpace: 'pre-wrap',
}

// 配置项样式
const configItemStyle = {
  display: 'flex',
  alignItems: 'center',
  marginBottom: 12,
}

// 标签样式
const labelStyle = {
  width: 100,
  color: '#666',
  fontSize: 13,
}

// 索引创建组件
export default function IndexCreate() {
  const [selectedServer, setSelectedServer] = useState(null)
  const [selectedTemplate, setSelectedTemplate] = useState(null)
  const [config, setConfig] = useState({
    prefix: 'tiance',
    startDate: null,
    endDate: null,
    interval: 1,
    shards: 1,
    replicas: 0,
    hasOther: true,
    createSlice: false,
    sliceStart: 0,
    sliceEnd: 9,
  })
  const [preview, setPreview] = useState(null)
  const [commands, setCommands] = useState([])

  // 查询服务器列表
  const { data: serversData } = useQuery({
    queryKey: ['esServers'],
    queryFn: esServerApi.list,
  })
  const servers = serversData?.data || []

  // 生成预览
  const previewMutation = useMutation({
    mutationFn: (data) => indexCreateApi.preview({
      serverId: selectedServer,
      ...data,
    }),
    onSuccess: (res) => {
      setPreview(res.data.mapping)
      setCommands(res.data.commands || [])
    },
    onError: () => message.error('生成预览失败'),
  })

  // 执行创建
  const executeMutation = useMutation({
    mutationFn: (data) => indexCreateApi.execute({
      serverId: selectedServer,
      ...data,
    }),
    onSuccess: (res) => {
      message.success(`成功创建 ${res.data?.length || 0} 个索引`)
    },
    onError: () => message.error('创建失败'),
  })

  const generatePreview = () => {
    previewMutation.mutate({
      prefix: config.prefix,
      startDate: config.startDate,
      endDate: config.endDate,
      interval: config.interval,
      shards: config.shards,
      replicas: config.replicas,
      hasOther: config.hasOther,
      fields: selectedTemplate?.fields || [],
    })
  }

  const handleExecute = () => {
    executeMutation.mutate({
      prefix: config.prefix,
      startDate: config.startDate,
      endDate: config.endDate,
      interval: config.interval,
      shards: config.shards,
      replicas: config.replicas,
      hasOther: config.hasOther,
      fields: selectedTemplate?.fields || [],
    })
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
      <Card title="索引配置">
        <div style={configItemStyle}>
          <span style={labelStyle}>选择服务器</span>
          <Select
            placeholder="请选择服务器"
            style={{ flex: 1 }}
            value={selectedServer}
            onChange={(val) => {
              setSelectedServer(val)
              const server = servers.find(s => s.id === val)
              setConfig({ ...config, prefix: server?.name?.replace(/索引$/, '') || 'tiance' })
            }}
            options={servers.map(s => ({ label: s.name, value: s.id }))}
          />
        </div>
        <div style={configItemStyle}>
          <span style={labelStyle}>索引前缀</span>
          <Input
            style={{ flex: 1 }}
            value={config.prefix}
            onChange={e => setConfig({ ...config, prefix: e.target.value })}
          />
        </div>
        <div style={configItemStyle}>
          <span style={labelStyle}>日期范围</span>
          <Space>
            <DatePicker
              onChange={d => setConfig({ ...config, startDate: d ? d.format('YYYY-MM-DD') : null })}
            />
            <span>至</span>
            <DatePicker
              onChange={d => setConfig({ ...config, endDate: d ? d.format('YYYY-MM-DD') : null })}
            />
          </Space>
        </div>
        <div style={configItemStyle}>
          <span style={labelStyle}>创建间隔</span>
          <InputNumber
            min={1}
            value={config.interval}
            onChange={v => setConfig({ ...config, interval: v })}
          />
          <span style={{ marginLeft: 8 }}>天</span>
        </div>
        <div style={configItemStyle}>
          <span style={labelStyle}>分片数</span>
          <InputNumber
            min={1}
            max={20}
            value={config.shards}
            onChange={v => setConfig({ ...config, shards: v })}
          />
        </div>
        <div style={configItemStyle}>
          <span style={labelStyle}>副本数</span>
          <InputNumber
            min={0}
            max={5}
            value={config.replicas}
            onChange={v => setConfig({ ...config, replicas: v })}
          />
        </div>
        <div style={configItemStyle}>
          <span style={labelStyle}>包含other</span>
          <Switch
            checked={config.hasOther}
            onChange={v => setConfig({ ...config, hasOther: v })}
          />
        </div>
        <div style={configItemStyle}>
          <span style={labelStyle}>分片切片</span>
          <Switch
            checked={config.createSlice}
            onChange={v => setConfig({ ...config, createSlice: v })}
          />
        </div>
        {config.createSlice && (
          <div style={configItemStyle}>
            <span style={labelStyle}>切片范围</span>
            <Space>
              <InputNumber
                min={0}
                max={99}
                value={config.sliceStart}
                onChange={v => setConfig({ ...config, sliceStart: v })}
              />
              <span>至</span>
              <InputNumber
                min={0}
                max={99}
                value={config.sliceEnd}
                onChange={v => setConfig({ ...config, sliceEnd: v })}
              />
            </Space>
          </div>
        )}
        <div style={{ marginTop: 16 }}>
          <AliasPreview
            prefix={config.prefix}
            startDate={config.startDate}
            endDate={config.endDate}
            interval={config.interval}
            hasOther={config.hasOther}
          />
        </div>
      </Card>

      <Card
        title="预览"
        extra={
          <Space>
            <Button onClick={generatePreview} loading={previewMutation.isLoading}>
              生成Mapping
            </Button>
            <Button
              type="primary"
              onClick={handleExecute}
              loading={executeMutation.isLoading}
            >
              执行创建
            </Button>
          </Space>
        }
      >
        {preview ? (
          <div style={previewStyle} dangerouslySetInnerHTML={{ __html: formatJson(preview) }} />
        ) : (
          <div style={{ color: '#999', textAlign: 'center', padding: 40 }}>
            点击"生成Mapping"预览
          </div>
        )}
        {commands.length > 0 && (
          <div style={{ marginTop: 16 }}>
            <div style={{ fontWeight: 500, marginBottom: 8 }}>创建命令：</div>
            <pre
              style={{
                background: '#f5f5f5',
                padding: 12,
                borderRadius: 4,
                fontSize: 11,
                overflow: 'auto',
                maxHeight: 150,
              }}
            >
              {commands.join('\n')}
            </pre>
          </div>
        )}
      </Card>
    </div>
  )
}