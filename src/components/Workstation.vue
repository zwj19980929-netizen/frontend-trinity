<template>
  <div class="dashboard-layout">

    <div class="layout-main">
      <div class="terminal-wrapper">
        <div class="terminal-header">
          <div class="traffic-lights">
            <span class="dot red"></span><span class="dot yellow"></span><span class="dot green"></span>
          </div>
          <span class="title">TERMINAL://{{ store.projectName || '未连接' }}</span>
        </div>
        <div class="terminal-body">
          <TerminalLog
            :currentChapter="currentChapter"
            :totalChapters="dynamicTotalChapters"
          />
        </div>
      </div>
    </div>

    <div class="layout-sidebar">

      <div class="glass-panel control-cluster">
        <div class="cluster-header">
           <div class="stat-block">
             <span class="label">SESSION TOKENS</span>
             <span class="value">{{ tokenCount.toLocaleString() }}</span>
           </div>
           <div class="live-tag"><span class="pulse"></span> 在线</div>
        </div>
        <div class="divider"></div>
        <div class="cluster-actions">
           <ControlPanel />
        </div>
      </div>

      <div class="glass-panel intervention-card special-card">
        <div class="card-header-gold">
          <h3>⚡ 上帝模式 (God Mode)</h3>
        </div>
        <div class="input-area">
          <textarea
            v-model="instruction"
            @keypress.enter.prevent="handleInstruction"
            class="god-textarea"
            placeholder="在此输入指令，强制干预剧情走向..."
          ></textarea>
          <div class="action-bar-god">
             <span class="key-hint-gold">按 <b>Enter</b> 降下神谕</span>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useProjectStore } from '@/stores/project'
import { projectApi } from '@/api'
import TerminalLog from '@/components/TerminalLog.vue'
import ControlPanel from '@/components/ControlPanel.vue'
import { useDialogStore } from '@/stores/dialog'

const store = useProjectStore()
const dialog = useDialogStore()
const instruction = ref('')
const currentChapter = ref(0)
const tokenCount = ref(0)

// 🔥 新增：用于存储从后端获取的项目总章数
const dynamicTotalChapters = ref(20)

let stateTimer = null

const handleInstruction = async () => {
  if(!instruction.value.trim() || !store.projectId) return
  const text = instruction.value.trim()
  try {
      await projectApi.generate(store.projectId, text)
      instruction.value = ''
      dialog.show("指令已发送至核心引擎: " + text, "神谕降临")
  } catch(e) {
    dialog.show("发送失败", "错误")
  }
}

const fetchState = async () => {
  if (!store.projectId) return
  try {
    const res = await projectApi.getState(store.projectId)
    currentChapter.value = res.data.current_chapter
    tokenCount.value = res.data.total_tokens

    // 🔥 获取后端返回的 total_chapters
    if (res.data.total_chapters) {
        dynamicTotalChapters.value = res.data.total_chapters
    }
  } catch (e) { }
}

onMounted(() => {
  fetchState()
  stateTimer = setInterval(fetchState, 5000)
})

onUnmounted(() => clearInterval(stateTimer))
</script>

<style scoped>
/* 🔥 核心修复：改回 Row 布局 */
.dashboard-layout {
  display: flex;
  flex-direction: row; /* 左右排列 */
  height: 100%;
  gap: 24px;
  padding: 24px;
  box-sizing: border-box;
  background: #fff; /* 或者透明，取决于你想要的效果 */
}

/* 左侧：自适应宽度 */
.layout-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

/* 终端容器 */
.terminal-wrapper {
  flex: 1;
  background: #FFFFFF;
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 10px 40px rgba(0,0,0,0.05);
  border: 1px solid rgba(0,0,0,0.06);
  overflow: hidden;
}

.terminal-header { height: 48px; background: #F9FAFB; display: flex; align-items: center; padding: 0 24px; border-bottom: 1px solid #F3F4F6; }
.traffic-lights { display: flex; gap: 8px; margin-right: 16px; }
.dot { width: 10px; height: 10px; border-radius: 50%; }
.red { background: #FF5F57; } .yellow { background: #FEBC2E; } .green { background: #28C840; }
.title { color: #374151; font-family: 'Menlo', monospace; font-size: 0.85rem; font-weight: 600; }
.terminal-body { flex: 1; padding: 0; overflow: hidden; position: relative; }

/* 右侧：固定宽度侧边栏 */
.layout-sidebar {
  width: 360px; /* 固定宽度，防止太扁 */
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

/* 普通玻璃卡片 */
.glass-panel {
  background: #fff; /* 简化背景，不再用玻璃拟态，因为现在背景是白的 */
  border: 1px solid #e5e7eb;
  border-radius: 16px;
  display: flex; flex-direction: column;
  box-shadow: 0 4px 6px rgba(0,0,0,0.02);
}

.control-cluster { padding: 0; }
.cluster-header { padding: 24px; display: flex; justify-content: space-between; align-items: flex-start; }
.stat-block { display: flex; flex-direction: column; }
.stat-block .label { font-size: 0.7rem; color: #666; font-weight: 700; letter-spacing: 0.05em; margin-bottom: 6px; }
.stat-block .value { font-size: 2rem; font-weight: 800; color: #111; line-height: 1; }
.live-tag { display: flex; align-items: center; gap: 6px; font-size: 0.7rem; font-weight: 700; color: #059669; background: rgba(16, 185, 129, 0.1); padding: 4px 10px; border-radius: 20px; height: 24px; }
.pulse { width: 6px; height: 6px; background: #10B981; border-radius: 50%; box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.3); }
.divider { height: 1px; background: rgba(0,0,0,0.05); width: 100%; }
.cluster-actions { padding: 20px; }
:deep(.card) { padding: 0 !important; box-shadow: none !important; border: none !important; background: transparent !important; }

/* 上帝模式卡片 */
.special-card {
  flex: 1;
  overflow: hidden;
  background: linear-gradient(135deg, #fff 0%, #fffbeb 100%);
  border: 1px solid rgba(245, 158, 11, 0.3);
  box-shadow: 0 10px 30px rgba(245, 158, 11, 0.05);
}

.card-header-gold {
  padding: 16px 20px;
  background: rgba(254, 243, 199, 0.4);
  border-bottom: 1px solid rgba(245, 158, 11, 0.1);
}
.card-header-gold h3 {
  font-size: 0.85rem;
  font-weight: 700;
  color: #B45309;
  text-transform: uppercase;
  margin: 0;
  display: flex; align-items: center; gap: 8px;
}

.input-area { flex: 1; display: flex; flex-direction: column; padding: 16px; }

.god-textarea {
  flex: 1; width: 100%;
  background: #FFF;
  border: 1px solid rgba(245, 158, 11, 0.2);
  border-radius: 12px;
  padding: 16px; resize: none; outline: none;
  font-size: 0.95rem; line-height: 1.6; color: #4B5563;
  transition: all 0.2s;
  box-shadow: inset 0 2px 4px rgba(0,0,0,0.01);
}
.god-textarea:focus {
  background: #FFF;
  border-color: rgba(245, 158, 11, 0.5);
  box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.1);
  color: #111;
}

.action-bar-god { margin-top: 12px; text-align: right; }
.key-hint-gold {
  font-size: 0.75rem;
  color: #92400E;
  background: rgba(245, 158, 11, 0.1);
  padding: 4px 10px; border-radius: 6px;
  font-weight: 600;
}
</style>