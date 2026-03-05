<template>
  <div class="control-actions">

    <button
      @click="handleGenerate"
      :disabled="isGenerating"
      class="btn-compact primary-action"
    >
      <span class="icon-box">{{ isGenerating ? '⏳' : '✨' }}</span>
      <span class="label">{{ isGenerating ? '生成中...' : '继续生成' }}</span>
    </button>

    <button @click="handleViewStory" class="btn-compact primary-action">
      <span class="icon-box">📖</span>
      <span class="label">查看正文</span>
    </button>

    <button @click="handleReset" class="btn-compact danger-action">
      <span class="icon-box">🗑️</span>
      <span class="label">重置项目</span>
    </button>

  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useProjectStore } from '@/stores/project'
import { useDialogStore } from '@/stores/dialog'
import { projectApi } from '@/api'

const store = useProjectStore()
const dialog = useDialogStore()
const isGenerating = ref(false)

// 🔥 核心修复：处理参数类型
const handleGenerate = async (customInst) => {
  // 1. 检查项目ID
  if (!store.projectId) {
    dialog.show('请先在右上角新建或加载一个项目。', '无活动项目')
    return
  }

  // 2. 🔥 关键修复：防止 Vue 把事件对象(Event)当成指令传给后端
  // 如果 customInst 是字符串（比如来自上帝模式的调用），就用它；
  // 如果是事件对象（点击按钮触发）或 undefined，就变成空字符串。
  const instruction = (typeof customInst === 'string') ? customInst : ""

  isGenerating.value = true
  try {
    // 3. 调用 API
    await projectApi.generate(store.projectId, instruction)

    // 给一点延迟动画
    setTimeout(() => { isGenerating.value = false }, 3000)

  } catch (e) {
    console.error(e) // 打印错误方便调试
    dialog.show("生成请求失败: " + (e.response?.data?.detail || e.message), "系统错误")
    isGenerating.value = false
  }
}

const handleViewStory = async () => {
  if (!store.projectId) return
  try {
    const res = await projectApi.getStory(store.projectId)
    console.log("=== 正文内容 ===")
    console.log(res.data.content)

    // 简单的弹窗提示，或者你可以只在控制台看
    dialog.show("正文内容已输出到浏览器控制台 (F12)，或请前往【创作室】查看完整排版。", "获取成功")
  } catch(e) {
    dialog.show("获取正文失败", "错误")
  }
}

const handleReset = async () => {
  const isConfirmed = await dialog.confirm('确定要清除本地项目记录吗？此操作无法撤销。', '高风险操作')

  if(isConfirmed) {
    store.resetProject()
    location.reload()
  }
}
</script>

<style scoped>
.control-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
}

.btn-compact {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 36px;
  border-radius: 18px;
  border: 1px solid transparent;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  background: #FFFFFF;
  box-shadow: 0 2px 6px rgba(0,0,0,0.02);
  color: #555;
}

.btn-compact .icon-box {
  font-size: 0.95rem;
  line-height: 1;
  display: flex;
  align-items: center;
}

.btn-compact:active {
  transform: scale(0.96);
}

.primary-action {
  color: #333;
  border: 1px solid rgba(0,0,0,0.08);
}

.primary-action:hover {
  background: #111;
  color: #fff;
  border-color: #111;
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
  transform: translateY(-1px);
}

.danger-action {
  color: #EF4444;
  border: 1px solid transparent;
  background: transparent;
  box-shadow: none;
}

.danger-action:hover {
  background: #FEF2F2;
  border-color: rgba(239, 68, 68, 0.2);
  color: #B91C1C;
}

.btn-compact:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none !important;
  background: #F3F4F6 !important;
  color: #AAA !important;
  border-color: transparent !important;
}
</style>