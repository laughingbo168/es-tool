import axios from 'axios'

const api = axios.create({
  baseURL: '/estool',
  timeout: 30000,
})

// 请求拦截器
api.interceptors.request.use(
  (config) => {
    console.log(`[API] ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`, config.data || '')
    const token = localStorage.getItem('token')
    const username = localStorage.getItem('username')
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`
    }
    if (username) {
      config.headers['X-Username'] = username
    }
    return config
  },
  (error) => Promise.reject(error)
)

// 响应拦截器
api.interceptors.response.use(
  (response) => {
    console.log(`[API Response] ${response.status}`, response.data)
    return response.data
  },
  (error) => {
    console.error('[API Error]', error.config?.method?.toUpperCase(), error.config?.url, error.response?.status, error.response?.data)
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/estool/login'
    }
    return Promise.reject(error)
  }
)

// ES服务器相关
export const esServerApi = {
  list: () => api.get('/es/servers'),
  getById: (id) => api.get(`/es/servers/${id}`),
  create: (data) => api.post('/es/servers', data),
  update: (id, data) => api.put(`/es/servers/${id}`, data),
  delete: (id) => api.delete(`/es/servers/${id}`),
  testConnection: (id) => api.post(`/es/servers/${id}/test`),
  search: (name) => api.get('/es/servers/search', { params: { name } }),
}

// ES查询相关
export const esQueryApi = {
  query: (serverId, index, dsl) => api.post(`/es/${serverId}/query`, { index, dsl }),
  getIndices: (serverId) => api.get(`/es/${serverId}/indices`),
  getIndexDetail: (serverId, indexName) => api.get(`/es/${serverId}/indices/${encodeURIComponent(indexName)}`),
  getIndexAliases: (serverId, indexName) => api.get(`/es/${serverId}/indices/${indexName}/aliases`),
  operateIndex: (serverId, indexName, data) => api.post(`/es/${serverId}/indices/${encodeURIComponent(indexName)}/operations`, data),
  addAlias: (serverId, indexName, alias) => api.post(`/es/${serverId}/indices/${encodeURIComponent(indexName)}/aliases`, { alias }),
  removeAlias: (serverId, indexName, alias) => api.delete(`/es/${serverId}/indices/${encodeURIComponent(indexName)}/aliases/${encodeURIComponent(alias)}`),
  getClusterHealth: (serverId) => api.get(`/es/${serverId}/cluster/health`),
  getClusterNodes: (serverId) => api.get(`/es/${serverId}/cluster/nodes`),
  getClusterStats: (serverId) => api.get(`/es/${serverId}/cluster/stats`),
  deleteIndex: (serverId, indexName) => api.delete(`/es/${serverId}/indices/${encodeURIComponent(indexName)}`),
  batchDeleteIndices: (serverId, indices) => api.delete(`/es/${serverId}/indices`, { data: { indices } }),
}

// 查询历史相关
export const queryHistoryApi = {
  list: (params) => api.get('/es/query-history', { params }),
  recent: () => api.get('/es/query-history/recent'),
  getById: (id) => api.get(`/es/query-history/${id}`),
  save: (data) => api.post('/es/query-history', data),
  delete: (id) => api.delete(`/es/query-history/${id}`),
  deleteBefore: (date) => api.delete('/es/query-history/before', { params: { date } }),
  deleteBeforeDays: (days) => api.delete('/es/query-history/before-days', { params: { days } }),
}

// ES索引相关
export const esIndexApi = {
  list: (serverId, name) => api.get('/indices', { params: { serverId, name } }),
  refresh: (serverId) => api.post('/indices/refresh', null, { params: { serverId } }),
  load: (serverId) => api.post('/indices/load', null, { params: { serverId } }),
}

// 数据导出相关
export const dataExportApi = {
  exportJson: (params) => api.post('/data/export/json', null, { params }),
  exportCsv: (params) => api.post('/data/export/csv', null, { params }),
  exportSql: (params) => api.post('/data/export/sql', null, { params }),
  preview: (params) => api.get('/data/export/preview', { params }),
}

// 数据导入相关
export const dataImportApi = {
  parse: (data) => api.post('/data/import/parse', data),
  execute: (serverId, indexName, data) => api.post(`/data/import/execute?serverId=${serverId}&indexName=${indexName}`, data),
}

export const dataTaskApi = {
  list: (params) => api.get('/data/tasks', { params }),
  get: (id) => api.get(`/data/tasks/${id}`),
  cancel: (id) => api.post(`/data/tasks/${id}/cancel`),
  retry: (id) => api.post(`/data/tasks/${id}/retry`),
  download: (id) => api.get(`/data/tasks/${id}/download`, { responseType: 'blob' }),
}

// 查询模板相关
export const queryTemplateApi = {
  list: () => api.get('/es/templates'),
  listByCategory: (category) => api.get(`/es/templates/category/${category}`),
  getById: (id) => api.get(`/es/templates/${id}`),
  create: (data) => api.post('/es/templates', data),
  update: (id, data) => api.put(`/es/templates/${id}`, data),
  delete: (id) => api.delete(`/es/templates/${id}`),
}

// DSL生成相关
export const dslGeneratorApi = {
  getFields: (serverId, indexName) => api.get(`/dsl/fields/${serverId}/${indexName}`),
  getOperators: () => api.get('/dsl/operators'),
  generate: (data) => api.post('/dsl/generate', data),
}

// 索引模板相关
export const indexTemplateApi = {
  list: (name, groupId, ungrouped) => api.get('/templates', { params: { name, groupId, ungrouped } }),
  getById: (id) => api.get(`/templates/${id}`),
  create: (data) => api.post('/templates', data),
  batchCreate: (data) => api.post('/templates/batch', data),
  update: (id, data) => api.put(`/templates/${id}`, data),
  delete: (id) => api.delete(`/templates/${id}`),
}

// 索引模板分组相关
export const indexTemplateGroupApi = {
  list: () => api.get('/template-groups'),
  create: (data) => api.post('/template-groups', data),
  update: (id, data) => api.put(`/template-groups/${id}`, data),
  delete: (id) => api.delete(`/template-groups/${id}`),
}

// 索引模板场景相关
export const indexTemplateScenarioApi = {
  list: () => api.get('/template-scenarios'),
  get: (id) => api.get(`/template-scenarios/${id}`),
  create: (data) => api.post('/template-scenarios', data),
  update: (id, data) => api.put(`/template-scenarios/${id}`, data),
  copy: (id) => api.post(`/template-scenarios/${id}/copy`),
  changeStatus: (id, status) => api.post(`/template-scenarios/${id}/status`, { status }),
  delete: (id) => api.delete(`/template-scenarios/${id}`),
  preview: (id, data) => api.post(`/template-scenarios/${id}/preview`, data),
  execute: (id, data) => api.post(`/template-scenarios/${id}/execute`, data),
}

// 索引创建相关
export const indexCreateApi = {
  preview: (data) => api.post('/indices/create/preview', data),
  execute: (data) => api.post('/indices/create/execute', data),
  parseMapping: (mappingJson) => api.post('/indices/create/parse', mappingJson),
  getLogs: (params) => api.get('/indices/create/logs', { params }),
  getLog: (id) => api.get(`/indices/create/logs/${id}`),
  cancel: (id) => api.post(`/indices/create/logs/${id}/cancel`),
  rollback: (id) => api.post(`/indices/create/logs/${id}/rollback`),
  getRecentLogs: (limit) => api.get('/indices/create/logs/recent', { params: { limit } }),
}

// 系统管理相关
export const systemApi = {
  getUsers: (params) => api.get('/system/user/list', { params }),
  getAllRoles: () => api.get('/system/role/all'),
  createUser: (data) => api.post('/system/user', data),
  updateUser: (data) => api.post('/system/user', data),
  deleteUser: (id) => api.delete(`/system/user/${id}`),
  resetPassword: (id) => api.post(`/system/user/${id}/reset-password`),
  getRoles: (params) => api.get('/system/role/list', { params }),
  createRole: (data) => api.post('/system/role', data),
  updateRole: (data) => api.post('/system/role', data),
  deleteRole: (id) => api.delete(`/system/role/${id}`),
  getLogs: (params) => api.get('/system/operation-log/list', { params }),
  deleteLog: (id) => api.delete(`/system/operation-log/${id}`),
  clearLogs: () => api.delete('/system/operation-log/clear'),
  batchDeleteLogs: (data) => api.delete('/system/operation-log/batch-delete', { data }),
}

export const authApi = {
  changePassword: (data) => api.post('/auth/change-password', data),
}

export default api
