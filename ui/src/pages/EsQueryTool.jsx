import React, { useState, useEffect, useRef, useMemo } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Select, Button, Space, Tag, message, Empty, AutoComplete, Table, Tabs, Card, Row, Col, Pagination, Segmented, Tooltip, Modal, Input } from 'antd'
import { SearchOutlined, EditOutlined, DeleteOutlined, CopyOutlined, ArrowLeftOutlined, ClockCircleOutlined, DatabaseOutlined, FileTextOutlined, TableOutlined, FullscreenOutlined, FullscreenExitOutlined } from '@ant-design/icons'
import Editor from '@monaco-editor/react'
import { esServerApi, esIndexApi, esQueryApi, queryHistoryApi, queryTemplateApi } from '../api'
import { ES_DSL_SCHEMA, getCompletions, getAllKeywords } from './esDslSchema'

const defaultDsl = `{
  "query": {
    "match_all": {}
  }
}`

const quickTemplates = [
  { label: 'match_all', dsl: '{"query":{"match_all":{}}}' },
  { label: 'term查询', dsl: '{"query":{"term":{"status":"active"}}}' },
  { label: '范围查询', dsl: '{"query":{"range":{"age":{"gte":18,"lte":65}}}}' },
  { label: '多条件查询', dsl: '{"query":{"bool":{"must":[{"match":{"title":"elasticsearch"}},{"range":{"timestamp":{"gte":"now-7d"}}}]}}}' },
  { label: '聚合查询', dsl: '{"aggs":{"status_count":{"terms":{"field":"status"}}},"size":0}' },
  { label: '分页查询', dsl: '{"from":0,"size":20,"query":{"match_all":{}},"sort":[{"@timestamp":"desc"}]}' },
]

// 所有关键字
const ALL_KEYWORDS = getAllKeywords()

// 上下文分析
function getCompletionsForContext(model, position, triggerCharacter) {
  const wordInfo = model.getWordUntilPosition(position)
  const range = {
    startLineNumber: position.lineNumber,
    endLineNumber: position.lineNumber,
    startColumn: wordInfo.startColumn,
    endColumn: wordInfo.endColumn,
  }
  const filterWord = wordInfo.word.toLowerCase()
  const fullText = model.getValue()
  const offset = model.getOffsetAt(position)
  const beforeOffset = offset - (filterWord ? filterWord.length : 0)
  const textBeforeCursor = fullText.substring(0, beforeOffset)
  const textAfterCursor = fullText.substring(beforeOffset)
  const context = analyzeJsonContext(textBeforeCursor, textAfterCursor)

  if (triggerCharacter === ' ' || triggerCharacter === '\n') {
    if (context.inRangeField && !context.isTimeField) {
      return Object.entries(getCompletions('range')).map(([key, value]) => ({
        label: key,
        insertText: `"${key}": ` + (value.snippet ? value.snippet.split('\n')[0].replace(/^\s*"[^"]+":\s*/, '').replace(/\$0/, '') : '$0'),
        detail: value.description,
        kind: 15,
        insertTextRules: 4,
        range,
      }))
    }
    if (context.isTimeField) {
      return Object.entries(ES_DSL_SCHEMA.time).map(([key, value]) => ({
        label: key,
        insertText: `"${key}"`,
        detail: value.description,
        kind: 15,
        insertTextRules: 4,
        range,
      }))
    }
    if (context.isOrderField) {
      return Object.entries(ES_DSL_SCHEMA.sort).filter(([key]) => key === 'asc' || key === 'desc').map(([key, value]) => ({
        label: key,
        insertText: `"${key}"`,
        detail: value.description,
        kind: 15,
        insertTextRules: 4,
        range,
      }))
    }
    if (context.isFieldValue) return []

    let layer = 'root'
    switch (context.parentKey) {
      case 'query': layer = 'query'; break
      case 'bool': case 'must': case 'should': case 'must_not': case 'filter':
        layer = context.inArray ? 'query' : 'bool'; break
      case 'aggs': case 'terms': case 'avg': case 'sum': case 'min': case 'max':
      case 'cardinality': case 'date_histogram': case 'nested': case 'global':
        layer = context.isFieldKey ? '' : 'aggs'; break
      case 'sort': layer = 'sort'; break
      default: layer = 'root'
    }
    if (layer && getCompletions(layer)) {
      return Object.entries(getCompletions(layer)).map(([key, value]) => ({
        label: key,
        insertText: value.snippet || `"${key}": $0`,
        detail: value.description,
        kind: 15,
        insertTextRules: 4,
        range,
      }))
    }
    return []
  }

  const filteredKeywords = filterWord
    ? ALL_KEYWORDS.filter(item => item.label.toLowerCase().includes(filterWord))
    : ALL_KEYWORDS.slice(0, 30)
  return filteredKeywords.map(item => ({
    label: item.label,
    insertText: item.snippet || `"${item.label}": $0`,
    detail: item.description || item.layer,
    kind: 15,
    insertTextRules: 4,
    range,
  }))
}

function analyzeJsonContext(textBefore, textAfter) {
  const result = { parentKey: null, inArray: false, isFieldKey: false, isFieldValue: false, inRangeField: false, isTimeField: false, isOrderField: false }
  const keyPattern = /"([^"]+)":\s*(\{?|\[?)/g
  let match, lastKey = null
  while ((match = keyPattern.exec(textBefore)) !== null) {
    const key = match[1], following = match[2]
    if (following === '{' || following === '[') {
      lastKey = key
      result.inArray = following === '['
    }
  }
  const lastQuote = textBefore.lastIndexOf('"')
  const lastColon = textBefore.lastIndexOf(':')
  const lastBrace = textBefore.lastIndexOf('{')
  const lastBracket = textBefore.lastIndexOf('[')
  if (lastQuote > lastColon && lastQuote > lastBrace && lastQuote > lastBracket) {
    result.isFieldValue = true
    if (lastKey && /^(gte|gt|lte|lt|since|from|to)$/i.test(lastKey)) {
      result.isTimeField = true
      result.inRangeField = true
    }
    return result
  }
  result.parentKey = lastKey
  if (textBefore.includes('"range":')) result.inRangeField = true
  if (lastKey === 'order') result.isOrderField = true
  if (lastKey === 'field') result.isFieldKey = true
  return result
}

function registerEsDslCompletion(monaco) {
  monaco.languages.registerCompletionItemProvider('json', {
    triggerCharacters: [' ', '\n'],
    provideCompletionItems: (model, position, context) => {
      const triggerCharacter = context.triggerCharacter || ''
      return { suggestions: getCompletionsForContext(model, position, triggerCharacter) }
    },
  })
  // 添加语法错误标记
  monaco.languages.json.jsonDefaults.setDiagnosticsOptions({
    validate: true,
    allowComments: false,
    schemas: [],
    enableSchemaRequest: false,
  })
}

export default function EsQueryTool() {
  const queryClient = useQueryClient()
  const [selectedServer, setSelectedServer] = useState(null)
  const [indexName, setIndexName] = useState('')
  const [dsl, setDsl] = useState(defaultDsl)
  const [dslError, setDslError] = useState(null)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [showResult, setShowResult] = useState(false)
  const [viewMode, setViewMode] = useState('json')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [fullscreen, setFullscreen] = useState(false)
  const editorRef = useRef(null)
  const [initFromUrl, setInitFromUrl] = useState({ historyId: null })
  const [saveTemplateModal, setSaveTemplateModal] = useState({ visible: false, name: '', category: 'common', tags: '' })

  // 从URL参数获取历史记录ID
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const historyId = params.get('historyId')
    if (historyId) {
      setInitFromUrl({ historyId: Number(historyId) })
    }
  }, [])

  // 服务器列表
  const { data: serversData } = useQuery({
    queryKey: ['esServers'],
    queryFn: esServerApi.list,
  })
  const servers = serversData?.data || []

  // 根据历史ID获取记录数据
  const { data: historyRecord } = useQuery({
    queryKey: ['queryHistoryRecord', initFromUrl.historyId],
    queryFn: () => initFromUrl.historyId ? queryHistoryApi.getById(initFromUrl.historyId) : null,
    enabled: !!initFromUrl.historyId,
  })

  // 模板列表
  const { data: templatesData, refetch: refetchTemplates } = useQuery({
    queryKey: ['queryTemplates'],
    queryFn: queryTemplateApi.list,
  })
  const dbTemplates = templatesData?.data || []

  // 服务器选择初始化（等待服务器和历史数据都加载完成）
  useEffect(() => {
    if (servers.length === 0) return
    if (selectedServer && selectedServer !== servers[0]?.id) return // 已经初始化过了

    if (initFromUrl.historyId && historyRecord?.data?.serverId) {
      setSelectedServer(historyRecord.data.serverId)
    } else if (!selectedServer) {
      setSelectedServer(servers[0].id)
    }
  }, [servers, historyRecord, initFromUrl.historyId])

  // DSL和索引从历史记录初始化
  useEffect(() => {
    if (!historyRecord?.data) return
    if (historyRecord.data.dsl) setDsl(historyRecord.data.dsl)
    if (historyRecord.data.indexName) setIndexName(historyRecord.data.indexName)
  }, [historyRecord])

  // 索引列表
  const { data: indicesData } = useQuery({
    queryKey: ['localIndices', selectedServer],
    queryFn: () => esIndexApi.list(selectedServer),
    enabled: !!selectedServer,
  })
  const indices = indicesData?.data || []
  const indexOptions = indices.map((idx) => ({ value: idx.name, label: idx.name }))

  // 提取字段用于表格列
  const tableColumns = useMemo(() => {
    if (!result?.hits?.hits?.length) return []
    const firstHit = result.hits.hits[0]?._source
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
  }, [result])

  // 表格数据
  const tableData = useMemo(() => {
    if (!result?.hits?.hits) return []
    const start = (currentPage - 1) * pageSize
    const end = start + pageSize
    return result.hits.hits.slice(start, end).map((hit, idx) => ({
      key: hit._id || idx,
      _id: hit._id,
      _score: hit._score,
      ...hit._source,
    }))
  }, [result, currentPage, pageSize])

  // 总数
  const totalHits = result?.hits?.total?.value || 0

  // 执行查询
  const handleQuery = async () => {
    if (!selectedServer) { message.warning('请先选择服务器'); return }
    if (!indexName.trim()) { message.warning('请输入索引名称'); return }

    // 验证DSL
    try {
      JSON.parse(dsl)
      setDslError(null)
    } catch (e) {
      setDslError(e.message)
      message.error('DSL格式错误')
      return
    }

    setLoading(true)
    try {
      const response = await esQueryApi.query(selectedServer, indexName.trim(), dsl)
      setResult(response.data)
      setShowResult(true)
      setCurrentPage(1)
      const server = servers.find((s) => s.id === selectedServer)
      await queryHistoryApi.save({
        serverId: selectedServer,
        serverName: server?.name,
        indexName: indexName.trim(),
        dsl,
        duration: response.data?.took,
        totalHits: response.data?.hits?.total?.value,
        createUser: 'admin',
      })
      queryClient.invalidateQueries({ queryKey: ['queryHistory'] })
    } catch (error) {
      message.error(error.message || '查询失败')
    } finally {
      setLoading(false)
    }
  }

  const handleFormat = () => {
    try {
      const parsed = JSON.parse(dsl)
      setDsl(JSON.stringify(parsed, null, 2))
      setDslError(null)
      message.success('格式化成功')
    } catch (e) {
      setDslError(e.message)
      message.error('JSON格式错误')
    }
  }

  const handleClear = () => {
    setDsl(defaultDsl)
    setResult(null)
    setShowResult(false)
    setDslError(null)
  }

  const handleUseTemplate = (template) => {
    try {
      const parsed = typeof template.dsl === 'string' ? JSON.parse(template.dsl) : template.dsl
      setDsl(JSON.stringify(parsed, null, 2))
    } catch (e) {
      setDsl(typeof template.dsl === 'string' ? template.dsl : JSON.stringify(template.dsl, null, 2))
    }
    if (showResult) setShowResult(false)
    setDslError(null)
  }

  const handleSaveTemplate = async () => {
    if (!saveTemplateModal.name.trim()) {
      message.warning('请输入模板名称')
      return
    }
    try {
      // 验证DSL
      JSON.parse(dsl)
      await queryTemplateApi.create({
        name: saveTemplateModal.name,
        category: saveTemplateModal.category,
        tags: saveTemplateModal.tags,
        dsl: dsl,
      })
      message.success('模板保存成功')
      setSaveTemplateModal({ visible: false, name: '', category: 'common', tags: '' })
      refetchTemplates()
    } catch (e) {
      message.error('保存失败: ' + (e.message || 'DSL格式错误'))
    }
  }

  const handleCopyResult = () => {
    if (result) {
      navigator.clipboard.writeText(JSON.stringify(result, null, 2))
      message.success('已复制到剪贴板')
    }
  }

  const handleBackToEditor = () => setShowResult(false)

  // 全屏结果内容
  const renderResultContent = (isFullscreen = false) => (
    <div style={{ flex: 1, minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', padding: isFullscreen ? 24 : 0 }}>
      {result ? (
        viewMode === 'table' ? (
          <>
            <div style={{ flex: 1, overflow: 'auto', padding: isFullscreen ? 16 : 0 }}>
              <Table
                columns={tableColumns}
                dataSource={tableData}
                rowKey="key"
                size="small"
                scroll={{ x: tableColumns.length * 150 }}
                pagination={false}
              />
            </div>
            <div style={{ padding: '8px 16px', borderTop: '1px solid #f0f0f0', display: 'flex', justifyContent: 'flex-end' }}>
              <Pagination
                current={currentPage}
                pageSize={pageSize}
                total={totalHits}
                onChange={(page, size) => { setCurrentPage(page); setPageSize(size) }}
                showSizeChanger
                showTotal={(total) => `共 ${total.toLocaleString()} 条`}
                pageSizeOptions={['10', '20', '50', '100']}
              />
            </div>
          </>
        ) : (
          <div style={{ flex: 1, overflow: 'hidden', padding: isFullscreen ? 16 : 0, minHeight: 0 }}>
            <Editor
              height="100%"
              defaultLanguage="json"
              value={JSON.stringify(result, null, 2)}
              theme="vs-light"
              options={{
                readOnly: true,
                minimap: { enabled: false },
                fontSize: 12,
                lineNumbers: 'on',
                scrollBeyondLastLine: false,
                automaticLayout: true,
                wordWrap: 'on',
                folding: true,
                foldingStrategy: 'indentation',
                renderLineHighlight: 'none',
                scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8 },
              }}
            />
          </div>
        )
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
          <Empty description="请先执行查询" />
        </div>
      )}
    </div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden', gap: 8, padding: 8, background: '#f0f2f5' }}>
      {/* 顶部工具栏 */}
      <div style={{ background: '#fff', borderRadius: 8, padding: '12px 16px', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <span style={{ fontWeight: 500 }}>服务器:</span>
          <Select
            value={selectedServer}
            onChange={(val) => { setSelectedServer(val); setIndexName(''); setResult(null); setShowResult(false) }}
            placeholder="选择服务器"
            style={{ width: 200 }}
            options={servers.map((s) => ({ label: s.name, value: s.id }))}
          />
          <span style={{ fontWeight: 500 }}>索引:</span>
          <AutoComplete
            value={indexName}
            onChange={(val) => setIndexName(val)}
            options={indexOptions}
            placeholder="输入或选择索引名称"
            style={{ width: 280 }}
            onKeyDown={(e) => e.key === 'Enter' && handleQuery()}
            filterOption={(input, option) => option.label.toLowerCase().includes(input.toLowerCase())}
          />
          <Button type="primary" icon={<SearchOutlined />} onClick={handleQuery} loading={loading}>执行查询</Button>
          {selectedServer && <Tag color="success">已连接</Tag>}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
          <Button icon={<EditOutlined />} onClick={handleFormat} size="small">格式化</Button>
          <Button icon={<DeleteOutlined />} onClick={handleClear} size="small">清空</Button>
          <Button icon={<CopyOutlined />} onClick={() => setSaveTemplateModal(m => ({ ...m, visible: true }))} size="small">保存模板</Button>
          {showResult && <Button icon={<ArrowLeftOutlined />} onClick={handleBackToEditor} size="small">返回编辑</Button>}
          <span style={{ color: '#666', fontSize: 13, marginLeft: 8 }}>快速模板:</span>
          {[...dbTemplates, ...quickTemplates].map((tpl, idx) => (
            <Tag key={tpl.id || `default-${idx}`} color="blue" style={{ cursor: 'pointer', padding: '2px 10px', margin: 0 }} onClick={() => handleUseTemplate(tpl)}>{tpl.name || tpl.label}</Tag>
          ))}
        </div>
      </div>

      {/* 主内容区 */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8, minHeight: 0, overflow: 'hidden' }}>
        {/* DSL编辑器 */}
        <div style={{ background: '#fff', borderRadius: 8, flex: showResult ? 1 : '1 1 0', minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', transition: 'all 0.3s' }}>
          <div style={{ padding: '8px 16px', borderBottom: '1px solid #f0f0f0', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 500, color: '#333' }}>DSL查询编辑器</span>
            {dslError && <Tag color="error">语法错误</Tag>}
          </div>
          <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
            <Editor
              ref={editorRef}
              height="100%"
              defaultLanguage="json"
              value={dsl}
              onChange={(value) => { setDsl(value || ''); try { JSON.parse(value || ''); setDslError(null) } catch (e) { setDslError(e.message) } }}
              theme="vs-light"
              beforeMount={(monaco) => registerEsDslCompletion(monaco)}
              options={{
                minimap: { enabled: false },
                fontSize: 13,
                lineNumbers: 'on',
                scrollBeyondLastLine: false,
                automaticLayout: true,
                wordWrap: 'on',
                padding: { top: 8 },
                quickSuggestions: true,
                suggestOnTriggerCharacters: true,
              }}
            />
          </div>
        </div>

        {/* 查询结果 */}
        {showResult && (
          <div style={{ background: '#fff', borderRadius: 8, flex: 1, minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', transition: 'all 0.3s' }}>
            {/* 结果头部 */}
            <div style={{ padding: '8px 16px', borderBottom: '1px solid #f0f0f0', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Space>
                <span style={{ fontWeight: 500, color: '#333' }}>查询结果</span>
                {result && (
                  <>
                    <Tag icon={<ClockCircleOutlined />}>{result.took}ms</Tag>
                    <Tag icon={<DatabaseOutlined />}>总数: {totalHits.toLocaleString()}</Tag>
                    <Tag>最大得分: {result.hits?.max_score}</Tag>
                  </>
                )}
              </Space>
              <Space>
                <Segmented
                  value={viewMode}
                  onChange={setViewMode}
                  options={[
                    { value: 'table', icon: <TableOutlined />, label: '表格' },
                    { value: 'json', icon: <FileTextOutlined />, label: 'JSON' },
                  ]}
                />
                <Tooltip title={fullscreen ? '退出全屏' : '全屏'}>
                  <Button size="small" icon={fullscreen ? <FullscreenExitOutlined /> : <FullscreenOutlined />} onClick={() => setFullscreen(!fullscreen)} />
                </Tooltip>
                <Button size="small" icon={<CopyOutlined />} onClick={handleCopyResult}>复制</Button>
              </Space>
            </div>

            {/* 结果内容 */}
            <div style={{ flex: 1, minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              {renderResultContent()}
            </div>
          </div>
        )}
      </div>

      {/* 全屏结果 - 工具栏和内容在一行 */}
      <Modal
        title={
          <Space>
            <span>查询结果</span>
            {result && (
              <>
                <Tag icon={<ClockCircleOutlined />}>{result.took}ms</Tag>
                <Tag icon={<DatabaseOutlined />}>总数: {totalHits.toLocaleString()}</Tag>
                <Tag>最大得分: {result.hits?.max_score}</Tag>
              </>
            )}
          </Space>
        }
        open={fullscreen}
        onCancel={() => setFullscreen(false)}
        footer={null}
        width="95vw"
        style={{ top: 20 }}
        bodyStyle={{ padding: 0, height: 'calc(95vh - 120px)' }}
      >
        <div style={{ display: 'flex', height: '100%' }}>
          {/* 工具栏 */}
          <div style={{ width: 200, padding: 16, borderRight: '1px solid #f0f0f0', background: '#fafafa', display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <div style={{ fontWeight: 500, marginBottom: 8 }}>视图切换</div>
              <Segmented
                vertical
                value={viewMode}
                onChange={setViewMode}
                options={[
                  { value: 'table', icon: <TableOutlined />, label: '表格视图' },
                  { value: 'json', icon: <FileTextOutlined />, label: 'JSON视图' },
                ]}
              />
            </div>
            <div style={{ marginTop: 'auto' }}>
              <Button block icon={<CopyOutlined />} onClick={handleCopyResult}>复制结果</Button>
              <Button block icon={<FullscreenExitOutlined />} onClick={() => setFullscreen(false)} style={{ marginTop: 8 }}>退出全屏</Button>
            </div>
          </div>
          {/* 结果内容 */}
          <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            {renderResultContent(true)}
          </div>
        </div>
      </Modal>

      {/* 保存模板弹窗 */}
      <Modal
        title="保存为模板"
        open={saveTemplateModal.visible}
        onOk={handleSaveTemplate}
        onCancel={() => setSaveTemplateModal(m => ({ ...m, visible: false }))}
        okText="保存"
        cancelText="取消"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <span style={{ color: '#666' }}>模板名称: </span>
            <Input
              value={saveTemplateModal.name}
              onChange={(e) => setSaveTemplateModal(m => ({ ...m, name: e.target.value }))}
              placeholder="请输入模板名称"
              style={{ marginTop: 4 }}
            />
          </div>
          <div>
            <span style={{ color: '#666' }}>分类: </span>
            <Select
              value={saveTemplateModal.category}
              onChange={(val) => setSaveTemplateModal(m => ({ ...m, category: val }))}
              style={{ width: '100%', marginTop: 4 }}
              options={[
                { value: 'common', label: '常用查询' },
                { value: 'logs', label: '日志分析' },
                { value: 'monitor', label: '监控指标' },
                { value: 'user', label: '用户行为' },
              ]}
            />
          </div>
          <div>
            <span style={{ color: '#666' }}>标签: </span>
            <Input
              value={saveTemplateModal.tags}
              onChange={(e) => setSaveTemplateModal(m => ({ ...m, tags: e.target.value }))}
              placeholder="多个标签用逗号分隔"
              style={{ marginTop: 4 }}
            />
          </div>
        </div>
      </Modal>
    </div>
  )
}