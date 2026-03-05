<template>
  <div class="meta-minimal">

    <div class="divider"></div>

    <div class="meta-header">
      <span class="label">PROJECT ID</span>
      <span class="value-mono">#{{ store.projectId || 'N/A' }}</span>
    </div>

    <div class="meta-row" v-if="keywordsList.length">
      <div class="tags-container">
        <span v-for="(tag, i) in keywordsList.slice(0, 3)" :key="i" class="mini-tag">
          {{ tag }}
        </span>
        <span v-if="keywordsList.length > 3" class="mini-tag">+{{ keywordsList.length - 3 }}</span>
      </div>
    </div>

    <div class="meta-row style-row" :title="projectStyle">
      <span class="label">STYLE MATRIX</span>
      <p class="style-text">
        {{ projectStyle || 'Waiting for initialization...' }}
      </p>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useProjectStore } from '@/stores/project'
import { projectApi } from '@/api'

const store = useProjectStore()
const rawKeywords = ref("")
const projectStyle = ref("")

// 将关键词字符串拆分为数组
const keywordsList = computed(() => {
  if (!rawKeywords.value) return []
  return rawKeywords.value.split(/[,，、]/).filter(k => k.trim())
})

const fetchMeta = async () => {
  if (!store.projectId) return
  try {
    const res = await projectApi.getDetails(store.projectId)
    rawKeywords.value = res.data.keywords
    projectStyle.value = res.data.style_desc
  } catch(e) {
    // 允许静默失败，不打扰用户
  }
}

// 挂载时获取一次
onMounted(fetchMeta)
// 监听项目ID变化，切换项目时自动刷新
watch(() => store.projectId, fetchMeta)
</script>

<style scoped>
.meta-minimal {
  /* 🔥 核心：自动占据上方剩余空间，从而把自己推到最底部 */
  margin-top: auto;

  padding-top: 10px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  font-family: 'Inter', sans-serif;
  width: 100%; /* 确保占满宽度 */
}

/* 顶部细分割线 */
.divider {
  height: 1px;
  background: rgba(0,0,0,0.06);
  width: 100%;
  margin-bottom: 4px;
}

/* 标题行样式 */
.meta-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.label {
  font-size: 0.65rem;
  font-weight: 700;
  color: #999;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.value-mono {
  font-family: 'Monaco', monospace;
  color: #666;
  font-size: 0.75rem;
}

/* 标签容器 */
.tags-container {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

/* 迷你标签样式 */
.mini-tag {
  font-size: 0.7rem;
  padding: 3px 8px;
  border-radius: 6px;
  /* 极淡的背景，融入侧边栏 */
  background: rgba(0, 0, 0, 0.04);
  color: #555;
  border: 1px solid rgba(0,0,0,0.02);
  white-space: nowrap;
}

/* 文风区域 */
.style-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.style-text {
  font-size: 0.75rem;
  color: #777;
  line-height: 1.5;

  /* 限制只显示 3 行，超出省略，保持整洁 */
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;

  cursor: help; /* 鼠标放上去显示完整 */
  transition: color 0.2s;
}

.style-text:hover {
  color: #333;
}
</style>