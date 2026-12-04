import React, { useState, useEffect, useMemo } from 'react'
import { Select, Button, Space, Tag, message, Card, Row, Col, Input, AutoComplete, Tooltip, Divider, Table, Spin, Typography, Modal, Tabs } from 'antd'
import { SearchOutlined, DatabaseOutlined, FileTextOutlined, FieldBinaryOutlined, ThunderboltOutlined, ClearOutlined } from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import Editor from '@monaco-editor/react'
import { esServerApi, esQueryApi } from '../api'

const { Text, Title } = Typography

export default function QuickSearch() {
  const [selectedServer, setSelectedServer] = useState(null)
  const [indexInput, setIndexInput] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(null)
  const [selectedField, setSelectedField] = useState(null)
  const [searchContent, setSearchContent] = useState('')
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [queryUrl, setQueryUrl] = useState('')
  const [fieldModalVisible, setFieldModalVisible] = useState(false)
  const [fieldModalIndex, setFieldModalIndex] = useState(null)
  const [fieldModalField, setFieldModalField] = useState(null)
  const [viewMode, setViewMode] = useState('json')

  // 服务器列表
  const { data: serversData } = useQuery({
    queryKey: ['esServers'],
    queryFn: esServerApi.list,
  })
  const servers = serversData?.data || []

  // 自动选择第一个服务器
  useEffect(() => {
    if (servers.length > 0 && !selectedServer) {
      setSelectedServer(servers[0].id)
    }
  }, [servers])

  // 获取当前服务器信息
  const currentServer = useMemo(() => {
    return servers.find(s => s.id === selectedServer)
  }, [servers, selectedServer])

  // 索引列表
  const { data: indicesData, isLoading: indicesLoading } = useQuery({
    queryKey: ['esIndices', selectedServer],
    queryFn: () => esQueryApi.getIndices(selectedServer),
    enabled: !!selectedServer,
  })
  const indices = useMemo(() => [...(indicesData?.data || [])].sort((left, right) =>
    (left.name || '').localeCompare(right.name || '')
  ), [indicesData])

  // 计算共同前缀
  const commonPrefix = useMemo(() => {
    if (!indices || indices.length === 0) return ''
    const names = indices.map(idx => idx.name).filter(Boolean)
    if (names.length === 0) return ''
    if (names.length === 1) return names[0]

    let prefix = names[0]
    for (let i = 1; i < names.length; i++) {
      const name = names[i]
      let j = 0
      while (j < prefix.length && j < name.length && prefix[j] === name[j]) {
        j++
      }
      prefix = prefix.substring(0, j)
      if (prefix === '') break
    }
    return prefix
  }, [indices])

  // 索引选项
  const indexOptions = useMemo(() => {
    if (!indices) return []
    return indices.map(idx => ({
      value: idx.name,
      label: idx.name,
    }))
  }, [indices])

  // 用查询索引表达式为字段选择器定位一个实际索引（索引列表已按名称排序）
  const resolveFieldModalIndex = () => {
    const expression = (selectedIndex || indexInput || '').trim()
    if (!expression) return null

    const pattern = `^${expression
      .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
      .replace(/\*/g, '.*')}$`
    const matcher = new RegExp(pattern)
    return indices.find(index => matcher.test(index.name || ''))?.name || null
  }

  const handleOpenFieldSelector = () => {
    const matchedIndex = resolveFieldModalIndex()
    if (matchedIndex) {
      setFieldModalIndex(matchedIndex)
    }
    setFieldModalField(null)
    setFieldModalVisible(true)
  }

  // 字段列表
  const { data: indexDetail } = useQuery({
    queryKey: ['indexDetail', selectedServer, selectedIndex],
    queryFn: () => esQueryApi.getIndexDetail(selectedServer, selectedIndex),
    enabled: !!selectedServer && !!selectedIndex,
  })

  // 弹框索引的字段列表
  const { data: modalIndexDetail } = useQuery({
    queryKey: ['modalIndexDetail', selectedServer, fieldModalIndex],
    queryFn: () => esQueryApi.getIndexDetail(selectedServer, fieldModalIndex),
    enabled: !!selectedServer && !!fieldModalIndex,
  })

  // 提取字段列表
  const fieldOptions = useMemo(() => {
    if (!indexDetail?.data?.mappings) return []
    const fields = []
    const extractFields = (mapping, prefix = '') => {
      if (!mapping) return
      const properties = mapping.properties || mapping
      if (properties && typeof properties === 'object') {
        Object.keys(properties).forEach(key => {
          const field = properties[key]
          const fieldName = prefix ? `${prefix}.${key}` : key
          if (field.type) {
            fields.push({ label: `${fieldName} (${field.type})`, value: fieldName, type: field.type })
          }
          if (field.properties) {
            extractFields(field.properties, fieldName)
          }
        })
      }
    }
    extractFields(indexDetail.data.mappings)
    return fields
  }, [indexDetail])

  // 弹框索引的字段选项
  const modalFieldOptions = useMemo(() => {
    if (!modalIndexDetail?.data?.mappings) return []
    const fields = []
    const extractFields = (mapping, prefix = '') => {
      if (!mapping) return
      const properties = mapping.properties || mapping
      if (properties && typeof properties === 'object') {
        Object.keys(properties).forEach(key => {
          const field = properties[key]
          const fieldName = prefix ? `${prefix}.${key}` : key
          if (field.type) {
            fields.push({ label: `${fieldName} (${field.type})`, value: fieldName, type: field.type })
          }
          if (field.properties) {
            extractFields(field.properties, fieldName)
          }
        })
      }
    }
    extractFields(modalIndexDetail.data.mappings)
    return fields
  }, [modalIndexDetail])

  // 自动构建查询URL
  useEffect(() => {
    if (!currentServer || !selectedIndex || !selectedField || !searchContent) {
      setQueryUrl('')
      return
    }

    const scheme = currentServer.scheme || 'http'
    const host = currentServer.hostList?.split(',')[0]?.split(':')[0] || ''
    const port = currentServer.hostList?.includes(':')
      ? parseInt(currentServer.hostList?.split(',')[0]?.split(':')[1]) || 9200
      : 9200

    const q = `${selectedField}:${searchContent}`
    const url = `${scheme}://${host}:${port}/${selectedIndex}/_search?q=${encodeURIComponent(q)}`
    setQueryUrl(url)
  }, [currentServer, selectedIndex, selectedField, searchContent])

  // 执行查询
  const handleQuery = async () => {
    if (!selectedServer) { message.warning('请选择服务器'); return }
    if (!selectedIndex) { message.warning('请选择或输入索引'); return }
    if (!selectedField) { message.warning('请选择字段'); return }
    if (!searchContent.trim()) { message.warning('请输入查询内容'); return }

    setLoading(true)
    setResults(null)

    try {
      const dsl = {
        query: {
          match: {
            [selectedField]: searchContent.trim()
          }
        },
        highlight: {
          fields: {
            [selectedField]: {}
          }
        }
      }

      const response = await esQueryApi.query(selectedServer, selectedIndex, JSON.stringify(dsl))
      setResults(response.data)

      try {
        const { queryHistoryApi } = await import('../api')
        await queryHistoryApi.save({
          serverId: selectedServer,
          serverName: currentServer?.name,
          indexName: selectedIndex,
          dsl: JSON.stringify(dsl),
          duration: response.data?.took,
          totalHits: response.data?.hits?.total?.value,
          createUser: 'admin',
        })
      } catch (e) {
        console.error('保存历史失败:', e)
      }
    } catch (error) {
      message.error(error.message || '查询失败')
    } finally {
      setLoading(false)
    }
  }

  // 表格列
  const tableColumns = useMemo(() => {
    if (!results?.hits?.hits?.length) return []
    const firstHit = results.hits.hits[0]?._source
    if (!firstHit) return []
    return Object.keys(firstHit).map(key => ({
      title: key,
      dataIndex: key,
      key,
      ellipsis: true,
      width: 150,
      render: (text) => {
        if (text === null || text === undefined) return '-'
        if (typeof text === 'object') return JSON.stringify(text)
        return String(text)
      }
    }))
  }, [results])

  // 表格数据
  const tableData = useMemo(() => {
    if (!results?.hits?.hits) return []
    return results.hits.hits.map((hit, idx) => ({
      key: hit._id || idx,
      _id: hit._id,
      ...hit._source,
    }))
  }, [results])

  // 清空
  const handleClear = () => {
    setSelectedIndex(null)
    setIndexInput('')
    setSelectedField(null)
    setSearchContent('')
    setResults(null)
    setQueryUrl('')
  }

  return (
    <div style={{ padding: 0, maxWidth: 1400, margin: '0 auto' }}>
      {/* 标题 */}
      <div style={{ marginBottom: 20 }}>
        <Title level={4} style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
          <ThunderboltOutlined style={{ color: '#1890ff' }} />
          ES快速搜索
        </Title>
      </div>

      {/* 查询条件区域 */}
      <Card
        size="small"
        style={{ marginBottom: 16, borderRadius: 8 }}
        styles={{ body: { padding: 20 } }}
      >
        {/* 第一行：服务器 + 索引 */}
        <Row gutter={[20, 16]}>
          <Col xs={24} sm={24} md={8}>
            <div style={{ marginBottom: 6 }}>
              <Space>
                <DatabaseOutlined style={{ color: '#1890ff' }} />
                <Text strong>服务器</Text>
              </Space>
            </div>
            <Select
              value={selectedServer}
              onChange={(val) => { setSelectedServer(val); setSelectedIndex(null); setSelectedField(null); setIndexInput('') }}
              placeholder="请选择服务器"
              style={{ width: '100%' }}
              options={servers.map(s => ({ label: s.name, value: s.id }))}
              showSearch
              filterOption={(input, option) =>
                option.label.toLowerCase().includes(input.toLowerCase())
              }
            />
          </Col>

          <Col xs={24} sm={24} md={8}>
            <div style={{ marginBottom: 6 }}>
              <Space>
                <FileTextOutlined style={{ color: '#52c41a' }} />
                <Text strong>索引</Text>
                {commonPrefix && (
                  <Tag color="blue">{commonPrefix}*</Tag>
                )}
              </Space>
            </div>
            <AutoComplete
              value={indexInput || selectedIndex}
              onChange={(val) => { setIndexInput(val); setSelectedIndex(val) }}
              onSelect={(val) => { setSelectedIndex(val); setIndexInput(val); setSelectedField(null) }}
              options={indexOptions}
              placeholder={indicesLoading ? '加载中...' : '输入或选择索引'}
              style={{ width: '100%' }}
              filterOption={(input, option) =>
                option.label.toLowerCase().includes(input.toLowerCase())
              }
              allowClear
            />
          </Col>

          <Col xs={24} sm={24} md={8}>
            <div style={{ marginBottom: 6 }}>
              <Space>
                <FieldBinaryOutlined style={{ color: '#fa8c16' }} />
                <Text strong>字段</Text>
              </Space>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Input
                value={selectedField}
                onChange={(e) => setSelectedField(e.target.value)}
                placeholder="输入字段名"
                style={{ flex: 1 }}
                allowClear
              />
              <Button onClick={handleOpenFieldSelector}>选择</Button>
            </div>
          </Col>
        </Row>

        {/* 第二行：查询内容 + 按钮 */}
        <Row gutter={[20, 16]} style={{ marginTop: 4 }}>
          <Col xs={24} sm={24} md={16}>
            <div style={{ marginBottom: 6 }}>
              <Space>
                <SearchOutlined style={{ color: '#eb2f96' }} />
                <Text strong>查询内容</Text>
              </Space>
            </div>
            <Input
              value={searchContent}
              onChange={(e) => setSearchContent(e.target.value)}
              placeholder="输入查询内容后按回车或点击查询按钮"
              onPressEnter={handleQuery}
              allowClear
              size="large"
              style={{ width: '100%' }}
            />
          </Col>

          <Col xs={12} sm={12} md={4}>
            <div style={{ marginBottom: 6 }}>&nbsp;</div>
            <Button
              type="primary"
              icon={<SearchOutlined />}
              onClick={handleQuery}
              loading={loading}
              size="large"
              block
            >
              查询
            </Button>
          </Col>

          <Col xs={12} sm={12} md={4}>
            <div style={{ marginBottom: 6 }}>&nbsp;</div>
            <Button
              icon={<ClearOutlined />}
              onClick={handleClear}
              size="large"
              block
            >
              清空
            </Button>
          </Col>
        </Row>

        {/* 查询URL预览 */}
        {queryUrl && (
          <>
            <Divider style={{ margin: '16px 0 12px' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <Text type="secondary" style={{ fontSize: 12 }}>查询URL:</Text>
              <Tooltip title={queryUrl}>
                <Text
                  copyable={{ text: queryUrl }}
                  style={{
                    fontFamily: 'monospace',
                    fontSize: 12,
                    background: '#f5f5f5',
                    padding: '2px 8px',
                    borderRadius: 4,
                    maxWidth: '100%',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    display: 'inline-block'
                  }}
                >
                  {queryUrl}
                </Text>
              </Tooltip>
            </div>
          </>
        )}
      </Card>

      {/* 加载状态 */}
      {loading && (
        <Card style={{ textAlign: 'center', padding: 60 }}>
          <Spin size="large" />
          <div style={{ marginTop: 16 }}>
            <Text>正在查询，请稍候...</Text>
          </div>
        </Card>
      )}

      {/* 查询结果 */}
      {!loading && results && (
        <Card
          size="small"
          style={{ borderRadius: 8 }}
          styles={{ body: { padding: 0 } }}
        >
          {/* 结果头部 */}
          <div style={{
            padding: '12px 16px',
            borderBottom: '1px solid #f0f0f0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: '#fafafa'
          }}>
            <Space>
              <Text strong>查询结果</Text>
              <Tag color="green">{results.took}ms</Tag>
              <Tag color="blue">总数: {results.hits?.total?.value?.toLocaleString() || 0}</Tag>
            </Space>
            <Space>
              <Text type="secondary" style={{ fontSize: 12 }}>
                显示 {results.hits?.hits?.length || 0} 条
              </Text>
            </Space>
          </div>

          <Tabs
            activeKey={viewMode}
            onChange={setViewMode}
            items={[
              {
                key: 'json',
                label: 'JSON',
                children: (
                  <div style={{ padding: 16, maxHeight: 500, overflow: 'auto' }}>
                    <Editor
                      height={450}
                      defaultLanguage="json"
                      value={JSON.stringify(results, null, 2)}
                      theme="vs-light"
                      options={{
                        readOnly: true,
                        minimap: { enabled: false },
                        fontSize: 12,
                        lineNumbers: 'on',
                        scrollBeyondLastLine: false,
                        automaticLayout: true,
                        wordWrap: 'on',
                      }}
                    />
                  </div>
                ),
              },
              {
                key: 'table',
                label: '表格',
                children: (
                  <div style={{ maxHeight: 500, overflow: 'auto' }}>
                    <Table
                      columns={tableColumns}
                      dataSource={tableData}
                      rowKey="key"
                      size="small"
                      scroll={{ x: tableColumns.length * 150 }}
                      pagination={{
                        pageSize: 20,
                        showSizeChanger: true,
                        showTotal: (total) => `共 ${total} 条`,
                        pageSizeOptions: ['10', '20', '50', '100'],
                      }}
                      locale={{ emptyText: '暂无数据' }}
                    />
                  </div>
                ),
              },
            ]}
          />
        </Card>
      )}

      {/* 空状态 */}
      {!loading && !results && (
        <Card style={{ textAlign: 'center', padding: 80, borderRadius: 8 }}>
          <ThunderboltOutlined style={{ fontSize: 64, color: '#e6e6e6', marginBottom: 16 }} />
          <div style={{ marginBottom: 8 }}>
            <Text strong style={{ fontSize: 16 }}>快速搜索</Text>
          </div>
          <div>
            <Text type="secondary">选择服务器、索引、字段，输入查询内容开始搜索</Text>
          </div>
          <div style={{ marginTop: 8 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>
              支持模糊搜索索引名称，例如: tiance-*, tiance-2024-*
            </Text>
          </div>
        </Card>
      )}

      {/* 字段选择弹窗 */}
      <Modal
        title="选择字段"
        open={fieldModalVisible}
        onCancel={() => setFieldModalVisible(false)}
        onOk={() => {
          if (fieldModalField) {
            setSelectedField(fieldModalField)
          }
          setFieldModalVisible(false)
        }}
        okText="确定"
        cancelText="取消"
        width={600}
      >
        <div style={{ marginBottom: 16 }}>
          <Text type="secondary">选择索引后加载字段列表</Text>
        </div>
        <Row gutter={[12, 12]}>
          <Col span={12}>
            <Select
              value={fieldModalIndex}
              onChange={(val) => { setFieldModalIndex(val); setFieldModalField(null) }}
              placeholder="选择索引"
              style={{ width: '100%' }}
              options={indexOptions}
              showSearch
              filterOption={(input, option) =>
                option.label.toLowerCase().includes(input.toLowerCase())
              }
            />
          </Col>
          <Col span={12}>
            <Select
              value={fieldModalField}
              onChange={setFieldModalField}
              placeholder="选择字段"
              style={{ width: '100%' }}
              options={modalFieldOptions}
              showSearch
              filterOption={(input, option) =>
                option.label.toLowerCase().includes(input.toLowerCase())
              }
              disabled={!fieldModalIndex}
            />
          </Col>
        </Row>
      </Modal>
    </div>
  )
}
