<template>
  <div class="terminal-content">

    <div class="monitor-header">
      <div class="monitor-left">
        <span class="monitor-label">当前生成进度</span>
        <div class="progress-track-thick">
          <div class="progress-fill-thick" :style="{ width: progressPercent + '%' }"></div>
        </div>
      </div>
      <div class="monitor-right">
        <span class="big-percent">{{ progressPercent.toFixed(0) }}<small>%</small></span>
      </div>
    </div>

    <div class="terminal-scroll" ref="logContainer">
      <div v-if="logs.length === 0" class="log-line empty">
         > 系统待机中，等待神经链接信号...
      </div>

      <div v-for="(log, index) in logs" :key="index" class="log-line">
        <span class="ts">{{ log.time }}</span>
        <span class="msg" :style="{ color: getLogColor(log.level) }">{{ log.msg }}</span>
      </div>

      <div v-if="store.isStreaming" class="log-line">
        <span class="ts">...</span>
        <span class="msg cursor-blink">_</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted } from 'vue'
import { useProjectStore } from '@/stores/project'
import { projectApi } from '@/api'

const props = defineProps(['currentChapter', 'totalChapters'])
const store = useProjectStore()
const logContainer = ref(null)
const progressPercent = ref(0)

// 🔥 核心修改：直接从 Store 获取实时日志，不再轮询后端
const logs = computed(() => store.realtimeLogs)

const getLogColor = (level) => {
  if (level === 'AI_THOUGHT') return '#D97706' // 橙色：思考
  if (level === 'ERROR') return '#EF4444'     // 红色：错误
  if (level === 'SUCCESS') return '#059669'   // 绿色：成功
  return '#374151'                            // 深灰：普通日志
}

// 自动滚动到底部
const scrollToBottom = () => {
  nextTick(() => {
    if (logContainer.value) {
      logContainer.value.scrollTop = logContainer.value.scrollHeight
    }
  })
}

// 监听日志变化，自动滚动
watch(logs, () => {
  scrollToBottom()
}, { deep: true })

// 监听进度
watch(() => props.currentChapter, (newVal) => {
  const max = props.totalChapters || 20
  progressPercent.value = Math.min((newVal / max) * 100, 100)
}, { immediate: true })

onMounted(() => {
  scrollToBottom()
})
</script>

<style scoped>
.terminal-content {
    display: flex;
    flex-direction: column;
    height: 100%;
    background: transparent;
    padding: 24px;
}

/* 监控头部 */
.monitor-header {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 24px;
  padding-bottom: 24px;
  border-bottom: 1px solid #F3F4F6;
}

.monitor-left {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.monitor-label {
  font-size: 0.85rem;
  color: #6B7280;
  font-weight: 600;
}

/* 进度条轨道 */
.progress-track-thick {
  height: 12px;
  background: #F3F4F6;
  border-radius: 6px;
  overflow: hidden;
  width: 100%;
}

/* 进度填充 */
.progress-fill-thick {
  height: 100%;
  background: #3B82F6; /* 科技蓝 */
  border-radius: 6px;
  transition: width 0.5s cubic-bezier(0.4, 0, 0.2, 1);
}

.monitor-right {
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 百分比数字 */
.big-percent {
  font-size: 2.5rem;
  font-weight: 800;
  color: #111;
  line-height: 1;
  font-family: 'Inter', sans-serif;
  letter-spacing: -1px;
}
.big-percent small {
  font-size: 1rem;
  color: #9CA3AF;
  font-weight: 600;
  margin-left: 2px;
}

/* 日志滚动区域 */
.terminal-scroll {
    flex: 1;
    overflow-y: auto;
    font-family: 'Menlo', 'Monaco', monospace;
    padding-right: 10px;
}
.terminal-scroll::-webkit-scrollbar { width: 4px; }
.terminal-scroll::-webkit-scrollbar-thumb { background: #E5E7EB; border-radius: 4px; }

.log-line {
  font-size: 0.85rem;
  margin-bottom: 10px;
  line-height: 1.6;
  display: flex;
  gap: 12px;
}
.log-line.empty { color: #9CA3AF; font-style: italic; }

.ts {
  color: #6B7280;
  flex-shrink: 0;
  font-size: 0.75rem;
  padding-top: 2px;
  font-family: 'Monaco', monospace;
  font-weight: 500;
}

.msg { word-break: break-all; font-weight: 500; }

.cursor-blink {
  animation: blink 1s infinite;
  font-weight: bold;
  color: #2563EB;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0; }
}
</style>