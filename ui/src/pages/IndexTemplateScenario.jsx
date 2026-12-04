import React, { useMemo, useState } from 'react'
import { Button, Card, Checkbox, DatePicker, Descriptions, Drawer, Form, Input, Modal, Popconfirm, Popover, Select, Space, Table, Tag, Tooltip, message } from 'antd'
import { CopyOutlined, DeleteOutlined, DownOutlined, EditOutlined, PlayCircleOutlined, PlusOutlined, PoweroffOutlined, UpOutlined } from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import dayjs from 'dayjs'
import { esServerApi, indexTemplateApi, indexTemplateGroupApi, indexTemplateScenarioApi } from '../api'

const typeLabel = { array: '日期数组', one: '单索引', num: '切片', month: '月度' }

function IndexDetailTooltip({ indices }) {
  return <Tooltip
    placement="topLeft"
    mouseEnterDelay={0.15}
    getPopupContainer={() => document.body}
    styles={{ body: { width: 'min(760px, calc(100vw - 32px))', maxWidth: 'none' } }}
    title={<div>
      <div style={{ marginBottom: 8, fontWeight: 500 }}>待创建索引（{indices.length} 个）</div>
      <div style={{ maxHeight: 360, overflowY: 'auto', paddingRight: 8 }}>
        {indices.map(item => <div key={item.name} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', padding: '5px 0', borderBottom: '1px solid rgba(255,255,255,.14)' }}>
          <Tag color={item.type === 'other' ? 'orange' : item.type === 'num' ? 'purple' : 'blue'}>{item.type === 'other' ? '兜底' : item.type === 'num' ? '切片' : item.type === 'month' ? '月度' : item.type === 'date' ? '日期' : '单索引'}</Tag>
          <code style={{ flex: 1, whiteSpace: 'normal', overflowWrap: 'anywhere', wordBreak: 'break-word' }}>{item.name}</code>
        </div>)}
      </div>
    </div>}
  >
    <Button type="link" size="small" style={{ padding: 0 }}>{indices.length}</Button>
  </Tooltip>
}

function AliasDetailTooltip({ aliases }) {
  return <Tooltip
    placement="topLeft"
    mouseEnterDelay={0.15}
    getPopupContainer={() => document.body}
    styles={{ body: { width: 'min(860px, calc(100vw - 32px))', maxWidth: 'none' } }}
    title={<div>
      <div style={{ marginBottom: 8, fontWeight: 500 }}>待创建别名（{aliases.length} 个）</div>
      <div style={{ maxHeight: 360, overflowY: 'auto', paddingRight: 8 }}>
        {aliases.map(item => <div key={`${item.alias}-${item.index}`} style={{ display: 'grid', gridTemplateColumns: '52px minmax(0, 1fr) minmax(0, 1fr)', gap: 8, alignItems: 'flex-start', padding: '5px 0', borderBottom: '1px solid rgba(255,255,255,.14)' }}>
          <Tag color={item.type === 'read' ? 'green' : 'blue'}>{item.type === 'read' ? '读' : '写'}</Tag>
          <code style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}>{item.alias}</code>
          <code style={{ opacity: .78, overflowWrap: 'anywhere', wordBreak: 'break-word' }}>→ {item.index}</code>
        </div>)}
      </div>
    </div>}
  >
    <Button type="link" size="small" style={{ padding: 0 }}>{aliases.length}</Button>
  </Tooltip>
}

function ScenarioEditor({ open, scenario, templates, groups, onClose }) {
  const [form] = Form.useForm()
  const queryClient = useQueryClient()
  const [templateIds, setTemplateIds] = useState([])
  const [templateToAdd, setTemplateToAdd] = useState([])
  const [templateSelectorOpen, setTemplateSelectorOpen] = useState(false)
  const [templateSearch, setTemplateSearch] = useState('')

  React.useEffect(() => {
    if (!open) return
    form.setFieldsValue({ name: scenario?.name || '', description: scenario?.description || '', status: scenario?.status || 'enabled' })
    setTemplateIds(scenario?.templateIds || [])
    setTemplateToAdd([])
    setTemplateSelectorOpen(false)
    setTemplateSearch('')
  }, [open, scenario, form])

  const saveMutation = useMutation({
    mutationFn: (values) => scenario?.id ? indexTemplateScenarioApi.update(scenario.id, values) : indexTemplateScenarioApi.create(values),
    onSuccess: () => { message.success('模板场景已保存'); queryClient.invalidateQueries({ queryKey: ['templateScenarios'] }); onClose() },
    onError: (e) => message.error(e.response?.data?.message || e.message || '保存失败'),
  })
  const selected = templateIds.map(id => templates.find(t => t.id === id)).filter(Boolean)
  const move = (id, direction) => {
    const index = templateIds.indexOf(id); const target = index + direction
    if (target < 0 || target >= templateIds.length) return
    const ids = [...templateIds]; [ids[index], ids[target]] = [ids[target], ids[index]]; setTemplateIds(ids)
  }
  const addTemplate = () => {
    if (!templateToAdd.length) return
    setTemplateIds(current => [...current, ...templateToAdd.filter(id => !current.includes(id))])
    setTemplateToAdd([])
    setTemplateSelectorOpen(false)
  }
  const templateGroups = [
    ...groups.map(group => ({ name: group.status === 'disabled' ? `${group.name}（停用）` : group.name, templates: templates.filter(template => template.groupId === group.id) })).filter(group => group.templates.length),
    ...(templates.some(template => !template.groupId) ? [{ name: '未分组', templates: templates.filter(template => !template.groupId) }] : []),
  ]
  const isTemplateMatched = (template) => {
    const keyword = templateSearch.trim().toLowerCase()
    return !keyword || template.name.toLowerCase().includes(keyword) || (template.indexName || '').toLowerCase().includes(keyword)
  }
  const toggleTemplateGroup = (groupTemplates, checked) => {
    const availableIds = groupTemplates.filter(template => !templateIds.includes(template.id)).map(template => template.id)
    setTemplateToAdd(current => checked
      ? [...new Set([...current, ...availableIds])]
      : current.filter(id => !availableIds.includes(id)))
  }
  return <Drawer title={scenario ? '编辑模板场景' : '新建模板场景'} open={open} onClose={onClose} width={760}
    extra={<Button type="primary" loading={saveMutation.isPending} onClick={() => form.validateFields().then(values => saveMutation.mutate({ ...values, templateIds }))}>保存</Button>}>
    <Form form={form} layout="vertical">
      <Form.Item name="name" label="场景名称" rules={[{ required: true, message: '请输入场景名称' }]}><Input /></Form.Item>
      <Form.Item label="已选模板" required style={{ marginBottom: 16 }}>
      <Card size="small" title={<span style={{ color: '#7b8ca6', fontWeight: 400 }}>{selected.length} 个模板，按以下顺序执行</span>}
        extra={<Button type="primary" size="small" onClick={() => setTemplateSelectorOpen(true)}>选择模板</Button>}>
        <Table pagination={false} size="small" rowKey="id" dataSource={selected} locale={{ emptyText: '请从上方添加索引模板' }} columns={[
          { title: '顺序', width: 70, render: (_, __, index) => index + 1 },
          { title: '模板', dataIndex: 'name' },
          { title: '索引名称', dataIndex: 'indexName', ellipsis: true },
          { title: '创建规则', render: (_, row) => `${typeLabel[row.indexType] || row.indexType}${row.indexType === 'array' ? ` / ${row.dateInterval || 30} 天` : row.indexType === 'num' ? ` / ${row.sliceStart ?? 0}-${row.sliceEnd ?? 9}` : ''}` },
          { title: '操作', width: 150, render: (_, row) => <Space size={4}>
            <Tooltip title="上移"><Button size="small" type="text" icon={<UpOutlined />} onClick={() => move(row.id, -1)} /></Tooltip>
            <Tooltip title="下移"><Button size="small" type="text" icon={<DownOutlined />} onClick={() => move(row.id, 1)} /></Tooltip>
            <Tooltip title="移除"><Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={() => setTemplateIds(current => current.filter(id => id !== row.id))} /></Tooltip>
          </Space> },
        ]} />
      </Card>
      </Form.Item>
      <Form.Item name="status" label="状态" style={{ marginTop: 16 }}><Select options={[{ value: 'enabled', label: '启用' }, { value: 'disabled', label: '停用' }]} /></Form.Item>
      <Form.Item name="description" label="说明"><Input.TextArea rows={2} /></Form.Item>
    </Form>
    <Modal title="选择索引模板" open={templateSelectorOpen} width={760} onCancel={() => { setTemplateSelectorOpen(false); setTemplateToAdd([]); setTemplateSearch('') }}
      footer={<Space><Button onClick={() => { setTemplateSelectorOpen(false); setTemplateToAdd([]) }}>取消</Button><Button type="primary" disabled={!templateToAdd.length} onClick={addTemplate}>{templateToAdd.length ? `添加 ${templateToAdd.length} 个模板` : '添加模板'}</Button></Space>}>
      <div style={{ marginBottom: 14, color: '#7b8ca6' }}>支持按模板组选择和批量添加；已加入场景的模板不可再次选择。</div>
      <Input.Search value={templateSearch} onChange={event => setTemplateSearch(event.target.value)} placeholder="搜索模板名称或索引名称" allowClear style={{ marginBottom: 12 }} />
      <div style={{ maxHeight: 400, overflowY: 'auto', paddingRight: 4 }}>
        {templateGroups.map(group => {
          const groupTemplates = group.templates.filter(isTemplateMatched)
          if (!groupTemplates.length) return null
          const availableTemplates = groupTemplates.filter(template => !templateIds.includes(template.id))
          const selectedCount = availableTemplates.filter(template => templateToAdd.includes(template.id)).length
          return <div key={group.name} style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', padding: '8px 10px', background: '#f6f8fc', borderRadius: 6, color: '#5e708b', fontWeight: 600 }}>
              <Checkbox disabled={!availableTemplates.length} checked={availableTemplates.length > 0 && selectedCount === availableTemplates.length} indeterminate={selectedCount > 0 && selectedCount < availableTemplates.length} onChange={event => toggleTemplateGroup(groupTemplates, event.target.checked)}>{group.name}</Checkbox>
              <span style={{ marginLeft: 'auto', fontSize: 12, fontWeight: 400 }}>{selectedCount}/{availableTemplates.length} 可添加</span>
            </div>
            {groupTemplates.map(template => {
              const alreadyAdded = templateIds.includes(template.id)
              return <div key={template.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderBottom: '1px solid #edf1f6', opacity: alreadyAdded ? .52 : 1 }}>
                <Checkbox disabled={alreadyAdded} checked={templateToAdd.includes(template.id)} onChange={event => setTemplateToAdd(current => event.target.checked ? [...current, template.id] : current.filter(id => id !== template.id))} />
                <div style={{ flex: 1, minWidth: 0 }}><div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{template.name}</div><div style={{ marginTop: 2, color: '#8291a7', fontSize: 12 }}>{template.indexName || '-'} / {typeLabel[template.indexType] || template.indexType}</div></div>
                {alreadyAdded && <Tag>已添加</Tag>}
              </div>
            })}
          </div>
        })}
      </div>
    </Modal>
  </Drawer>
}

function ExecuteScenario({ scenario, open, onClose }) {
  const [form] = Form.useForm(); const [preview, setPreview] = useState(null); const queryClient = useQueryClient()
  const { data: serverResponse } = useQuery({ queryKey: ['esServers'], queryFn: esServerApi.list, enabled: open })
  const servers = serverResponse?.data || []
  const request = () => form.validateFields().then(values => ({ serverId: values.serverId, indexPrefix: values.indexPrefix || '', startDate: values.dateRange[0].format('YYYYMMDD'), endDate: values.dateRange[1].format('YYYYMMDD') }))
  const previewMutation = useMutation({ mutationFn: (data) => indexTemplateScenarioApi.preview(scenario.id, data), onSuccess: res => setPreview(res.data), onError: e => message.error(e.response?.data?.message || '预览失败') })
  const executeMutation = useMutation({ mutationFn: (data) => indexTemplateScenarioApi.execute(scenario.id, data), onSuccess: res => { message.success(`已提交 ${res.data.logs?.length || 0} 个模板创建任务`); queryClient.invalidateQueries({ queryKey: ['indexCreateLogs'] }); onClose() }, onError: e => message.error(e.response?.data?.message || '执行提交失败') })
  return <Modal title={`执行场景：${scenario?.name || ''}`} open={open} onCancel={onClose} width={980} footer={<Space><Button onClick={onClose}>取消</Button><Button onClick={() => request().then(previewMutation.mutate)} loading={previewMutation.isPending}>生成预览</Button><Button type="primary" disabled={!preview} loading={executeMutation.isPending} onClick={() => request().then(executeMutation.mutate)}>确认执行</Button></Space>}>
    <Form form={form} layout="vertical" initialValues={{ dateRange: [dayjs(), dayjs()] }}>
      <Space align="start" style={{ width: '100%' }}>
        <Form.Item name="serverId" label="目标 ES 服务器" rules={[{ required: true, message: '请选择目标 ES 服务器' }]}><Select style={{ width: 260 }} options={servers.map(s => ({ value: s.id, label: s.name }))} /></Form.Item>
        <Form.Item name="indexPrefix" label="索引前缀"><Input style={{ width: 260 }} placeholder="如：tiance-loan-dev-" /></Form.Item>
        <Form.Item name="dateRange" label="开始时间 / 结束时间" rules={[{ required: true, message: '请选择日期范围' }]}><DatePicker.RangePicker format="YYYY-MM-DD" /></Form.Item>
      </Space>
    </Form>
    {preview && <>
      <Descriptions size="small" bordered column={3}><Descriptions.Item label="模板数">{preview.templates?.length || 0}</Descriptions.Item><Descriptions.Item label="待创建索引">{preview.totalIndices}</Descriptions.Item><Descriptions.Item label="待创建别名">{preview.totalAliases}</Descriptions.Item></Descriptions>
      <Table style={{ marginTop: 16 }} size="small" rowKey="templateId" pagination={false} scroll={{ y: 300 }} dataSource={preview.templates} columns={[
        { title: '模板', dataIndex: 'templateName' }, { title: '类型', dataIndex: 'indexType', render: v => typeLabel[v] || v },
        { title: '索引数', render: (_, row) => <IndexDetailTooltip indices={row.preview?.indices || []} /> },
        { title: '别名数', render: (_, row) => <AliasDetailTooltip aliases={row.preview?.aliases || []} /> },
      ]} />
    </>}
  </Modal>
}

export default function IndexTemplateScenario() {
  const queryClient = useQueryClient(); const [editing, setEditing] = useState(null); const [editorOpen, setEditorOpen] = useState(false); const [executing, setExecuting] = useState(null)
  const { data: scenarioResponse, isLoading } = useQuery({ queryKey: ['templateScenarios'], queryFn: indexTemplateScenarioApi.list })
  const { data: templateResponse } = useQuery({ queryKey: ['indexTemplates'], queryFn: indexTemplateApi.list })
  const { data: groupResponse } = useQuery({ queryKey: ['indexTemplateGroups'], queryFn: indexTemplateGroupApi.list })
  const scenarios = scenarioResponse?.data || []; const templates = templateResponse?.data || []; const groups = groupResponse?.data || []
  const updateStatus = useMutation({ mutationFn: ({ id, status }) => indexTemplateScenarioApi.changeStatus(id, status), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['templateScenarios'] }) })
  const remove = useMutation({ mutationFn: indexTemplateScenarioApi.delete, onSuccess: () => { message.success('场景已删除'); queryClient.invalidateQueries({ queryKey: ['templateScenarios'] }) } })
  const copy = useMutation({ mutationFn: indexTemplateScenarioApi.copy, onSuccess: () => { message.success('已创建场景副本'); queryClient.invalidateQueries({ queryKey: ['templateScenarios'] }) } })
  const columns = useMemo(() => [
    { title: '场景名称', dataIndex: 'name', render: (v, row) => <Space><b>{v}</b>{row.status === 'enabled' ? <Tag color="green">启用</Tag> : <Tag>停用</Tag>}</Space> },
    {
      title: '模板',
      width: 120,
      render: (_, row) => {
        const scenarioTemplates = row.templates || []
        return <Popover
          trigger="click"
          placement="bottomLeft"
          title={`模板列表（${scenarioTemplates.length}）`}
          getPopupContainer={() => document.body}
          content={<Table size="small" rowKey="id" pagination={false} scroll={{ y: 260 }} style={{ width: 460 }} dataSource={scenarioTemplates} columns={[
            { title: '模板名称', dataIndex: 'name', ellipsis: true },
            { title: '索引名称', dataIndex: 'indexName', ellipsis: true },
            { title: '类型', dataIndex: 'indexType', width: 100, render: value => typeLabel[value] || value || '-' },
          ]} />}
        >
          <Button type="link" size="small" style={{ padding: 0 }}>{scenarioTemplates.length} 个模板</Button>
        </Popover>
      },
    },
    { title: '说明', dataIndex: 'description', ellipsis: true }, { title: '更新时间', dataIndex: 'updateTime' },
    { title: '操作', width: 190, fixed: 'right', render: (_, row) => <Space size={4}>
      <Tooltip title="执行"><Button type="text" size="small" icon={<PlayCircleOutlined />} disabled={row.status !== 'enabled'} onClick={() => setExecuting(row)} /></Tooltip>
      <Tooltip title="编辑"><Button type="text" size="small" icon={<EditOutlined />} onClick={() => { setEditing(row); setEditorOpen(true) }} /></Tooltip>
      <Tooltip title="复制"><Button type="text" size="small" icon={<CopyOutlined />} onClick={() => copy.mutate(row.id)} /></Tooltip>
      <Tooltip title={row.status === 'enabled' ? '停用' : '启用'}><Button type="text" size="small" icon={<PoweroffOutlined />} onClick={() => updateStatus.mutate({ id: row.id, status: row.status === 'enabled' ? 'disabled' : 'enabled' })} /></Tooltip>
      <Popconfirm title="删除后不可恢复，确认删除？" onConfirm={() => remove.mutate(row.id)}><Tooltip title="删除"><Button type="text" size="small" danger icon={<DeleteOutlined />} /></Tooltip></Popconfirm>
    </Space> },
  ], [copy, remove, updateStatus])
  return <div style={{ padding: '0 8px' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}><div><h2 style={{ margin: 0 }}>模板场景</h2><p style={{ margin: '8px 0 0', color: '#666' }}>组合多个已有索引模板；执行时选择 ES 服务器、索引前缀和日期范围。</p></div><Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditing(null); setEditorOpen(true) }}>新建场景</Button></div>
    <Card><Table loading={isLoading} rowKey="id" dataSource={scenarios} columns={columns} scroll={{ x: 1180 }} pagination={{ pageSize: 10 }} /></Card>
    <ScenarioEditor open={editorOpen} scenario={editing} templates={templates} groups={groups} onClose={() => setEditorOpen(false)} />
    <ExecuteScenario scenario={executing} open={!!executing} onClose={() => setExecuting(null)} />
  </div>
}
