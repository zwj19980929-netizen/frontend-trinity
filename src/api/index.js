// src/api/index.js
import axios from 'axios'
import router from '@/router'

const api = axios.create({
  baseURL: 'http://127.0.0.1:8000',
  timeout: 30000
})

api.interceptors.request.use(
  config => {
    const token = localStorage.getItem('trinity_auth_token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  },
  error => Promise.reject(error)
)

api.interceptors.response.use(
  res => res,
  err => {
    if (err.response && err.response.status === 401) {
      localStorage.removeItem('trinity_auth_token')
      router.push('/login')
    }
    return Promise.reject(err)
  }
)

export const authApi = {
  login: (username, password) => {
    const formData = new FormData()
    formData.append('username', username)
    formData.append('password', password)
    return api.post('/auth/token', formData)
  },
  sendCode: (email) => api.post('/auth/send-code', { email: email }),
  register: (data) => api.post('/auth/register', data),
  updateProfile: (data) => api.post('/auth/update-profile', data),
  changePassword: (data) => api.post('/auth/change-password', data),

  // 🔥 新增：忘记密码相关
  sendForgotPasswordCode: (email) => api.post('/auth/forgot-password/send-code', { email }),
  resetPassword: (data) => api.post('/auth/forgot-password/reset', data)
}

export const imageApi = {
  upload: (formData) => api.post('/images/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  list: (category) => api.get('/images/list', { params: { category } })
}

export const styleRefApi = {
  add: (data) => api.post('/style-ref/add', data),
  list: () => api.get('/style-ref/list'),
  delete: (id) => api.delete(`/style-ref/${id}`)
}

export const projectApi = {
  create: (data) => api.post('/project/create', data),
  list: () => api.get('/project/list'),
  delete: (id) => api.delete(`/project/${id}`),
  generate: (projectId, instruction) => api.post('/project/generate', { project_id: projectId, human_instruction: instruction }),
  rollback: (projectId, chapterNum) => api.post('/project/rollback', { project_id: projectId, target_chapter: chapterNum }),
  getLogs: (projectId) => api.get(`/project/${projectId}/logs`),
  getStory: (projectId) => api.get(`/project/${projectId}/story`),
  getChapters: (projectId) => api.get(`/project/${projectId}/chapters`),
  getDetails: (projectId) => api.get(`/project/${projectId}/details`),
  getState: (projectId) => api.get(`/project/${projectId}/state`),
  addCharacter: (data) => api.post('/project/character/add', data),
  updateCharacter: (data) => api.post('/project/character/update', data),
  assist: (data) => api.post('/project/assist', data),
  export: (projectId, format) => api.get(`/project/${projectId}/export`, {
    params: { format },
    responseType: 'blob'
  }),
}

export const settingsApi = {
  // LLM Credentials
  getCredentials: () => api.get('/settings/credentials'),
  saveCredential: (data) => api.post('/settings/credentials', data),
  deleteCredential: (id) => api.delete(`/settings/credentials/${id}`),
  updateCredential: (id, data) => api.put(`/settings/credentials/${id}`, data),
  activateCredential: (id) => api.post(`/settings/credentials/${id}/activate`),
  testConnection: (data) => api.post('/settings/test-connection', data),

  // Preferences
  getPreferences: () => api.get('/settings/preferences'),
  savePreferences: (data) => api.put('/settings/preferences', data),

  // RAG Configs
  getRagConfigs: () => api.get('/settings/rag-config'),
  createRagConfig: (data) => api.post('/settings/rag-config', data),
  updateRagConfig: (id, data) => api.put(`/settings/rag-config/${id}`, data),
  deleteRagConfig: (id) => api.delete(`/settings/rag-config/${id}`),
  activateRagConfig: (id) => api.post(`/settings/rag-config/${id}/activate`),
  testRagConnection: (data) => api.post('/settings/rag-config/test', data)
}

export const authorPresetApi = {
  add: (name) => api.post('/author-presets/add', { author_name: name }),
  retry: (id) => api.post(`/author-presets/${id}/retry`),
  update: (id, profile) => api.put(`/author-presets/${id}`, { style_profile: profile }),
  list: () => api.get('/author-presets/list'),
  delete: (id) => api.delete(`/author-presets/${id}`),

  // 例章相关
  getSamples: (authorId) => api.get(`/author-presets/${authorId}/samples`),
  addSample: (data) => api.post('/author-presets/samples/add', data),
  generateSample: (authorId) => api.post('/author-presets/samples/generate', { author_preset_id: authorId }),
  deleteSample: (sampleId) => api.delete(`/author-presets/samples/${sampleId}`)
}