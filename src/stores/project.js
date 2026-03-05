import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useProjectStore = defineStore('project', () => {
  const projectId = ref(localStorage.getItem('trinity_project_id') || null)
  const projectName = ref(localStorage.getItem('trinity_project_name') || '未命名项目')
  const isMinimalMode = ref(localStorage.getItem('trinity_theme_mode') === 'minimal')

  // 🔥 新增：实时日志列表 & 流式内容缓存
  const realtimeLogs = ref([])
  const streamContent = ref('') // 正在生成的这一段文字
  const isStreaming = ref(false)
  const needRefresh = ref(0) // 用于通知组件刷新的信号

const defaultSettings = {
    architect_model_id: null,
    writer_model_id: null,
    author_model_id: null, // 🔥 新增：默认作者分析模型
    temperature: 0.8,
    contextWindow: 10,
    targetWordCount: 2000,
    totalChapters: 20,
    narrativeView: 'third',
    autoSave: true
  }

  const savedSettings = JSON.parse(localStorage.getItem('trinity_ai_settings') || '{}')
  const aiSettings = ref({ ...defaultSettings, ...savedSettings })

  if (isMinimalMode.value) {
    document.body.classList.add('minimal-mode')
  }

  function setProject(id, name) {
    projectId.value = id
    projectName.value = name
    localStorage.setItem('trinity_project_id', id)
    localStorage.setItem('trinity_project_name', name)

    // 切换项目时清空日志
    realtimeLogs.value = []
    streamContent.value = ''
  }

  function toggleTheme() {
    isMinimalMode.value = !isMinimalMode.value
    if (isMinimalMode.value) {
      document.body.classList.add('minimal-mode')
      localStorage.setItem('trinity_theme_mode', 'minimal')
    } else {
      document.body.classList.remove('minimal-mode')
      localStorage.setItem('trinity_theme_mode', 'dream')
    }
  }

  function updateSettings(newSettings) {
    aiSettings.value = { ...aiSettings.value, ...newSettings }
    localStorage.setItem('trinity_ai_settings', JSON.stringify(aiSettings.value))
  }

  function resetProject() {
    projectId.value = null
    projectName.value = null
    realtimeLogs.value = []
    localStorage.removeItem('trinity_project_id')
    localStorage.removeItem('trinity_project_name')
  }

  // 🔥 新增 Actions
  function addLog(log) {
    realtimeLogs.value.push(log)
    // 限制长度，防止前端卡顿
    if (realtimeLogs.value.length > 200) {
        realtimeLogs.value.shift()
    }
  }

  function appendStreamContent(chunk) {
    streamContent.value += chunk
  }

  function setStreamingStatus(status) {
    isStreaming.value = status
    if (!status) streamContent.value = '' // 结束后清空暂存区
  }

  function refreshChapters() {
      needRefresh.value++
  }

  return {
    projectId,
    projectName,
    isMinimalMode,
    aiSettings,
    realtimeLogs,   // 导出
    streamContent,  // 导出
    isStreaming,    // 导出
    needRefresh,    // 导出
    setProject,
    toggleTheme,
    updateSettings,
    resetProject,
    addLog,
    appendStreamContent,
    setStreamingStatus,
    refreshChapters
  }
})