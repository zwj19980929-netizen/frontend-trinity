<template>
  <div class="app-container">

    <header class="top-nav">
      <div class="nav-left">
        <button class="btn-back" @click="goBack">
          <span class="icon">🔙</span> 书架
        </button>
        <span class="divider">/</span>
        <h1 class="project-title">{{ store.projectName || '加载中...' }}</h1>
      </div>

      <div class="nav-tabs">
        <button
          class="tab-btn"
          :class="{ active: currentTab === 'write' }"
          @click="currentTab = 'write'"
        >
          <span class="tab-icon">✍️</span> 创作
        </button>
        <button
          class="tab-btn"
          :class="{ active: currentTab === 'console' }"
          @click="currentTab = 'console'"
        >
          <span class="tab-icon">🕹️</span> 工作台
        </button>
        <button
          class="tab-btn"
          :class="{ active: currentTab === 'wiki' }"
          @click="currentTab = 'wiki'"
        >
          <span class="tab-icon">📖</span> 设定
        </button>
      </div>

      <div class="nav-right">
        <div class="status-indicator" :class="{ online: isConnected, offline: !isConnected }">
          {{ isConnected ? 'System Online' : 'Connecting...' }}
        </div>
      </div>
    </header>

    <main class="main-body">
      <transition name="fade-slide" mode="out-in">
        <div v-if="currentTab === 'write'" class="view-container" key="write">
          <Editor />
        </div>
        <div v-else-if="currentTab === 'wiki'" class="view-container" key="wiki">
          <WikiPanel />
        </div>
        <div v-else-if="currentTab === 'console'" class="view-container" key="console">
          <Workstation />
        </div>
      </transition>
    </main>

  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useProjectStore } from '@/stores/project'
import { projectApi } from '@/api'

import Workstation from '@/components/Workstation.vue'
import Editor from '@/components/Editor.vue'
import WikiPanel from '@/views/Wiki.vue'

const router = useRouter()
const route = useRoute()
const store = useProjectStore()

const currentTab = ref('console')
const isConnected = ref(false)
let eventSource = null

const goBack = () => {
  router.push('/')
}

// 🔥 核心：建立 SSE 连接
const setupSSE = (projectId) => {
  if (eventSource) eventSource.close()

  // 连接到后端 SSE 接口
  eventSource = new EventSource(`http://127.0.0.1:8000/project/${projectId}/connect`)

  eventSource.onopen = () => {
    console.log("SSE Connected")
    isConnected.value = true
  }

  eventSource.onerror = () => {
    console.log("SSE Error, retrying...")
    isConnected.value = false
  }

  // 1. 监听日志事件
  eventSource.addEventListener("log", (e) => {
    const data = JSON.parse(e.data)
    // 把日志存入 store (我们需要在 store 里加个 action)
    store.addLog(data)
  })

  // 2. 监听流式正文片段
  eventSource.addEventListener("stream_chunk", (e) => {
    const data = JSON.parse(e.data)
    store.appendStreamContent(data.chunk)
  })

  // 3. 监听开始/结束
  eventSource.addEventListener("stream_start", (e) => {
    store.setStreamingStatus(true)
  })

  eventSource.addEventListener("stream_end", (e) => {
    store.setStreamingStatus(false)
    // 结束后刷新一下章节列表
    store.refreshChapters()
  })
}

const initProject = async () => {
  const id = route.params.id
  if (id) {
    store.setProject(id, store.projectName || '加载中...')
    setupSSE(id) // 启动连接

    try {
      const res = await projectApi.getDetails(id)
      store.setProject(id, res.data.name)
    } catch (e) {
      console.error("加载项目失败", e)
      store.setProject(id, '项目加载失败')
    }
  } else {
    router.push('/')
  }
}

onMounted(() => {
  initProject()
})

onUnmounted(() => {
  if (eventSource) eventSource.close()
})

watch(() => route.params.id, (newId) => {
  if(newId) initProject()
})
</script>

<style scoped>
.app-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #f3f4f6;
  overflow: hidden;
}

.top-nav {
  height: 64px;
  background: #fff;
  border-bottom: 1px solid #e5e7eb;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 24px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.03);
  z-index: 10;
  flex-shrink: 0;
}

.nav-left { display: flex; align-items: center; gap: 16px; min-width: 200px; }

.btn-back {
  background: #f3f4f6;
  border: 1px solid transparent;
  padding: 8px 16px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 0.9rem;
  font-weight: 600;
  color: #374151;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 6px;
}
.btn-back:hover { background: #e5e7eb; border-color: #d1d5db; color: #000; }
.btn-back .icon { font-size: 1rem; }

.divider { color: #d1d5db; font-size: 1.2rem; font-weight: 300; }
.project-title { font-size: 1.1rem; margin: 0; font-weight: 700; color: #111; letter-spacing: -0.5px; }

.nav-tabs {
  display: flex;
  background: #f3f4f6;
  padding: 4px;
  border-radius: 12px;
  gap: 4px;
}

.tab-btn {
  background: transparent;
  border: none;
  padding: 8px 24px;
  border-radius: 8px;
  font-size: 0.9rem;
  font-weight: 500;
  color: #6b7280;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 8px;
}

.tab-btn:hover { color: #374151; background: rgba(0,0,0,0.03); }

.tab-btn.active {
  background: #fff;
  color: #000;
  font-weight: 600;
  box-shadow: 0 2px 5px rgba(0,0,0,0.05);
}

.tab-icon { font-size: 1.1rem; }

.nav-right { min-width: 200px; display: flex; justify-content: flex-end; }

/* 状态指示器样式 */
.status-indicator {
  font-size: 0.75rem;
  font-weight: 600;
  padding: 4px 10px; border-radius: 20px;
  display: flex; align-items: center; gap: 6px;
  transition: all 0.3s;
}
.status-indicator.online {
  color: #10b981;
  background: rgba(16, 185, 129, 0.1);
}
.status-indicator.online::before {
  content: ''; display: block; width: 6px; height: 6px; background: #10b981; border-radius: 50%;
  box-shadow: 0 0 0 2px rgba(16,185,129,0.2);
}

.status-indicator.offline {
  color: #F59E0B;
  background: rgba(245, 158, 11, 0.1);
}
.status-indicator.offline::before {
  content: ''; display: block; width: 6px; height: 6px; background: #F59E0B; border-radius: 50%;
  animation: blink 1s infinite;
}

@keyframes blink { 50% { opacity: 0.5; } }

.main-body {
  flex: 1;
  display: flex;
  overflow: hidden;
  padding: 20px;
}

.view-container {
  width: 100%;
  height: 100%;
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 4px 6px rgba(0,0,0,0.02);
  border: 1px solid rgba(0,0,0,0.05);
  overflow: hidden;
}

.fade-slide-enter-active, .fade-slide-leave-active { transition: all 0.25s ease; }
.fade-slide-enter-from { opacity: 0; transform: translateY(10px); }
.fade-slide-leave-to { opacity: 0; transform: translateY(-10px); }
</style>