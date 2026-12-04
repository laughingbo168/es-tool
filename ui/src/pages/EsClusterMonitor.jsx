import React, { useState, useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Select, Button, Space, Statistic, Row, Col, Badge, Table, Tag } from 'antd'
import { SyncOutlined, CheckCircleFilled, CloseCircleFilled } from '@ant-design/icons'
import * as echarts from 'echarts'
import { esServerApi, esQueryApi } from '../api'

export default function EsClusterMonitor() {
  const [selectedServer, setSelectedServer] = useState(null)
  const qpsChartRef = useRef(null)
  const memoryChartRef = useRef(null)

  // 查询服务器列表
  const { data: serversData } = useQuery({
    queryKey: ['esServers'],
    queryFn: esServerApi.list,
  })
  const servers = serversData?.data || []

  // 集群健康状态
  const { data: healthData, refetch: refetchHealth } = useQuery({
    queryKey: ['clusterHealth', selectedServer],
    queryFn: () => esQueryApi.getClusterHealth(selectedServer),
    enabled: !!selectedServer,
  })
  const health = healthData?.data || {}
  const { data: nodesData, refetch: refetchNodes } = useQuery({
    queryKey: ['clusterNodes', selectedServer],
    queryFn: () => esQueryApi.getClusterNodes(selectedServer),
    enabled: !!selectedServer,
  })
  const { data: statsData, refetch: refetchStats } = useQuery({
    queryKey: ['clusterStats', selectedServer],
    queryFn: () => esQueryApi.getClusterStats(selectedServer),
    enabled: !!selectedServer,
  })
  const stats = statsData?.data || {}
  const nodeData = (nodesData?.data || []).map((node) => ({
    name: node.name || '-', ip: node.ip || '-', role: node.role || '-', status: 'online',
    heap: node.heapPercent || '-', memory: node.ramPercent || '-', disk: node.diskAvail || '-',
    load: node.load || '-', segmentsMemory: node.segmentsMemory || '-',
  }))
  const totalDocCount = stats.indices?.docs?.count ?? 0
  const storageBytes = stats.indices?.store?.size_in_bytes ?? 0
  const formatBytes = (value) => {
    if (!value) return '0 B'
    const units = ['B', 'KB', 'MB', 'GB', 'TB']
    const unit = Math.min(Math.floor(Math.log(value) / Math.log(1024)), units.length - 1)
    return `${(value / 1024 ** unit).toFixed(unit ? 1 : 0)} ${units[unit]}`
  }

  // 初始化图表
  useEffect(() => {
    if (!selectedServer) return

    // QPS趋势图
    if (qpsChartRef.current) {
      echarts.getInstanceByDom(qpsChartRef.current)?.dispose()
      const chart = echarts.init(qpsChartRef.current)
      chart.setOption({
        title: { text: 'QPS趋势（未接入指标采集）', left: 20, top: 10, textStyle: { fontSize: 14 } },
        tooltip: { trigger: 'axis' },
        legend: { data: ['查询', '写入'], top: 10, right: 20 },
        grid: { left: 50, right: 20, top: 50, bottom: 30 },
        xAxis: { type: 'category', data: [] },
        yAxis: { type: 'value', name: 'QPS' },
        series: [
          { name: '查询', type: 'line', smooth: true, data: [] },
          { name: '写入', type: 'line', smooth: true, data: [] },
        ],
      })
    }

    // 内存使用率图
    if (memoryChartRef.current) {
      echarts.getInstanceByDom(memoryChartRef.current)?.dispose()
      const chart = echarts.init(memoryChartRef.current)
      chart.setOption({
        title: { text: '节点内存使用率', left: 20, top: 10, textStyle: { fontSize: 14 } },
        tooltip: { trigger: 'axis' },
        grid: { left: 50, right: 20, top: 50, bottom: 30 },
        xAxis: { type: 'category', data: nodeData.map(node => node.name) },
        yAxis: { type: 'value', name: '%', max: 100 },
        series: [{ name: '内存', type: 'bar', data: nodeData.map(node => Number.parseInt(node.memory, 10) || 0), itemStyle: { color: '#126bfb' } }],
      })
    }
  }, [selectedServer, nodesData])

  const nodeColumns = [
    { title: '节点名称', dataIndex: 'name', width: 180 },
    { title: 'IP', dataIndex: 'ip', width: 130 },
    { title: '角色', dataIndex: 'role', width: 100 },
    {
      title: '状态',
      dataIndex: 'status',
      width: 80,
      render: (val) => (
        <Badge status={val === 'online' ? 'success' : 'error'} text={val === 'online' ? '在线' : '离线'} />
      ),
    },
    { title: 'Heap', dataIndex: 'heap', width: 80, render: value => value === '-' ? '-' : `${value}%` },
    { title: '内存', dataIndex: 'memory', width: 80, render: value => value === '-' ? '-' : `${value}%` },
    { title: '可用磁盘', dataIndex: 'disk', width: 100 },
    { title: '负载', dataIndex: 'load', width: 100 },
  ]

  const getHealthStatusColor = (status) => {
    switch (status) {
      case 'green': return 'success'
      case 'yellow': return 'warning'
      case 'red': return 'error'
      default: return 'default'
    }
  }

  return (
    <div style={{ padding: 0 }}>
      <div style={{ marginBottom: 16 }}>
        <Space>
          <Select
            value={selectedServer}
            onChange={setSelectedServer}
            placeholder="请选择服务器"
            style={{ width: 200 }}
            options={servers.map((s) => ({ label: s.name, value: s.id }))}
          />
          <Button icon={<SyncOutlined />} disabled={!selectedServer} onClick={() => Promise.all([refetchHealth(), refetchNodes(), refetchStats()])}>
            刷新
          </Button>
        </Space>
      </div>

      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <div style={{ background: '#fff', padding: 20, borderRadius: 8 }}>
            <div style={{ color: '#666', marginBottom: 8 }}>集群健康状态</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {health.status === 'green' ? (
                <CheckCircleFilled style={{ fontSize: 24, color: '#07c790' }} />
              ) : (
                <CloseCircleFilled style={{ fontSize: 24, color: '#ef4444' }} />
              )}
              <span style={{ fontSize: 24, fontWeight: 600, textTransform: 'capitalize' }}>
                {health.status || 'green'}
              </span>
            </div>
          </div>
        </Col>
        <Col span={6}>
          <div style={{ background: '#fff', padding: 20, borderRadius: 8 }}>
            <Statistic title="总文档数" value={totalDocCount} suffix="条" />
          </div>
        </Col>
        <Col span={6}>
          <div style={{ background: '#fff', padding: 20, borderRadius: 8 }}>
            <Statistic title="当前QPS" value="未接入" suffix="指标采集" valueStyle={{ color: '#8a98ae' }} />
          </div>
        </Col>
        <Col span={6}>
          <div style={{ background: '#fff', padding: 20, borderRadius: 8 }}>
            <Statistic title="索引存储" value={formatBytes(storageBytes)} />
          </div>
        </Col>
      </Row>

      {/* 图表 */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={12}>
          <div style={{ background: '#fff', padding: 16, borderRadius: 8, height: 280 }}>
            <div ref={qpsChartRef} style={{ width: '100%', height: 250 }} />
          </div>
        </Col>
        <Col span={12}>
          <div style={{ background: '#fff', padding: 16, borderRadius: 8, height: 280 }}>
            <div ref={memoryChartRef} style={{ width: '100%', height: 250 }} />
          </div>
        </Col>
      </Row>

      {/* 节点列表 */}
      <div style={{ background: '#fff', padding: 16, borderRadius: 8 }}>
        <div style={{ fontWeight: 500, marginBottom: 16 }}>节点列表</div>
        <Table
          columns={nodeColumns}
          dataSource={nodeData}
          rowKey="name"
          pagination={false}
          locale={{ emptyText: selectedServer ? '未获取到节点信息' : '请选择服务器' }}
        />
      </div>
    </div>
  )
}
