<template>
  <div class="editor-container">

    <div class="chapter-sidebar">
      <div class="sidebar-header">
        <span class="header-title">章节大纲</span>
        <span class="count-badge">{{ displayChapters.length }}</span>
      </div>

      <div class="chapter-list">
        <div v-if="displayChapters.length === 0" class="empty-state">
          等待生成...
        </div>

        <div
          v-for="chap in displayChapters"
          :key="chap.chapter_num"
          class="chapter-item"
          :class="{ active: activeNum === chap.chapter_num, streaming: chap.isStreaming }"
          @click="selectChapter(chap)"
        >
          <div class="item-inner">
            <span class="chap-num">CH.{{ chap.chapter_num }}</span>
            <span class="chap-title" :title="chap.title">
              {{ chap.title }}
              <span v-if="chap.isStreaming" class="pulse-dot-small"></span>
            </span>
          </div>
        </div>
      </div>
    </div>

    <div class="main-editor-area">
      <div class="editor-toolbar">
        <div class="toolbar-left">
          <span class="status-text" v-if="store.isStreaming && activeNum === streamingChapterNum">
            <span class="pulse-dot"></span> 正在接收信号...
          </span>
          <span class="status-text" v-else-if="activeNum">
            正在阅读: 第 {{ activeNum }} 章
          </span>
        </div>

        <div class="toolbar-right">
          <button class="tool-btn" @click="handleExport('docx')" title="导出为 Word">
            📥 导出 Docx
          </button>

          <div class="divider-v"></div>

          <button
            v-if="activeNum > 0 && !store.isStreaming"
            @click="handleRewrite"
            class="tool-btn btn-danger"
            title="删除本章及之后所有内容重新生成"
          >
            ↺ 重写后续
          </button>
          <div class="divider-v"></div>
          <button class="tool-btn" @click="handleAiAssist('expand')" :disabled="store.isStreaming">✨ 扩写</button>
          <button class="tool-btn" @click="handleAiAssist('polish')" :disabled="store.isStreaming">🪄 润色</button>
        </div>
      </div>

      <textarea
        ref="editorRef"
        class="text-input"
        :value="displayContent"
        @input="handleInput"
        :placeholder="store.isStreaming ? '正在接收来自平行宇宙的信号...' : '选择左侧章节开始阅读或编辑...'"
        :disabled="isReadOnly"
      ></textarea>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { useProjectStore } from '@/stores/project'
import { projectApi } from '@/api'
import { useDialogStore } from '@/stores/dialog'

const store = useProjectStore()
const dialog = useDialogStore()

const chapters = ref([])
const activeNum = ref(0)
const editorRef = ref(null)

// 本地编辑缓存 (防止用户修改了内容还没保存就切走了)
// Key: chapter_num, Value: content
const localEdits = ref({})

// 正在生成的章节号 (从日志或逻辑推断，通常是最后一章+1)
const streamingChapterNum = computed(() => {
  if (!store.isStreaming) return null
  // 如果现有章节列表非空，猜测下一章就是 max + 1
  if (chapters.value.length > 0) {
    return chapters.value[chapters.value.length - 1].chapter_num + 1
  }
  return 1
})

// 🔥 核心逻辑：构造显示列表
// 如果正在生成，手动把“第 N+1 章”加到列表里，让用户能看到也能点
const displayChapters = computed(() => {
  const list = [...chapters.value]

  if (store.isStreaming && streamingChapterNum.value) {
    // 检查列表里是否已经有了这一章 (防止重复)
    const exists = list.find(c => c.chapter_num === streamingChapterNum.value)
    if (!exists) {
      list.push({
        chapter_num: streamingChapterNum.value,
        title: "正在生成中...",
        content: "",
        isStreaming: true // 标记位
      })
    }
  }
  return list
})

// 🔥 核心逻辑：当前编辑器显示什么？
const displayContent = computed(() => {
  // 情况1：正在查看“正在生成”的那一章
  if (store.isStreaming && activeNum.value === streamingChapterNum.value) {
    return store.streamContent
  }

  // 情况2：查看已存在的章节 (优先显示本地修改过的，没有则显示数据库的)
  if (activeNum.value) {
    if (localEdits.value[activeNum.value] !== undefined) {
      return localEdits.value[activeNum.value]
    }
    const target = chapters.value.find(c => c.chapter_num === activeNum.value)
    return target ? target.content : ""
  }

  return ""
})

// 是否只读 (生成时，只能看流，不能改流；看旧章节可以改)
const isReadOnly = computed(() => {
  if (store.isStreaming && activeNum.value === streamingChapterNum.value) return true
  if (!activeNum.value) return true
  return false
})

// 处理输入 (支持修改旧章节)
const handleInput = (e) => {
  if (isReadOnly.value) return
  localEdits.value[activeNum.value] = e.target.value
}

// 获取章节列表
const fetchChapters = async () => {
  if (!store.projectId) return
  try {
    const res = await projectApi.getChapters(store.projectId)
    chapters.value = res.data
    return res.data
  } catch(e) {}
}

// 切换章节
const selectChapter = (chap) => {
  activeNum.value = chap.chapter_num
}

// 自动刷新逻辑 (SSE 结束信号)
watch(() => store.needRefresh, async () => {
  const newChapters = await fetchChapters()

  // 生成结束后，自动选中最新那一章
  if (newChapters && newChapters.length > 0) {
    const lastChapter = newChapters[newChapters.length - 1]
    activeNum.value = lastChapter.chapter_num

    // 清空流式缓存，因为它已经存入数据库了
    // 此时 displayContent 会自动切换到读取 chapters 数据
  }
})

// 监听流式状态：开始生成时，自动跳到新章节
watch(() => store.isStreaming, (isStreaming) => {
  if (isStreaming) {
    if (streamingChapterNum.value) {
      activeNum.value = streamingChapterNum.value
    }
    // 开启自动滚动
    nextTick(autoScrollStream)
  }
})

// 流式滚动
const autoScrollStream = () => {
    if (!store.isStreaming) return
    // 只有当用户正在看正在生成的这一章时，才自动滚动
    if (activeNum.value === streamingChapterNum.value && editorRef.value) {
        editorRef.value.scrollTop = editorRef.value.scrollHeight
    }
    requestAnimationFrame(autoScrollStream)
}

// 导出
const handleExport = async (format) => {
  if (!store.projectId) return
  if (chapters.value.length === 0) return dialog.show("暂无章节可导出", "提示")

  try {
    const res = await projectApi.export(store.projectId, format)
    const blob = new Blob([res.data], {
      type: format === 'docx'
        ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        : 'text/plain'
    })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `${store.projectName}.${format}`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
    dialog.show("导出成功！", "Success")
  } catch (e) {
    dialog.show("导出失败", "Error")
  }
}

// 回滚
const handleRewrite = async () => {
  if (!store.projectId || !activeNum.value) return
  const confirmMsg = `⚠️ 警告：确定要重写 [第 ${activeNum.value} 章] 吗？\n\n此操作将【永久删除】第 ${activeNum.value} 章及之后所有内容。`
  const isConfirmed = await dialog.confirm(confirmMsg, "高风险操作")
  if (isConfirmed) {
    try {
      await projectApi.rollback(store.projectId, activeNum.value)
      dialog.show(`已回滚。请前往“工作台”点击“继续生成”。`, "回滚成功")
      activeNum.value = 0
      fetchChapters()
    } catch(e) {
      dialog.show("回滚失败: " + e.message, "Error")
    }
  }
}

// AI 辅助
const handleAiAssist = async (action) => {
  if (!store.projectId) return
  const textarea = editorRef.value
  if (!textarea) return

  const start = textarea.selectionStart
  const end = textarea.selectionEnd
  const selectedText = displayContent.value.substring(start, end)

  if (!selectedText || selectedText.trim().length === 0) {
    dialog.show("请先用鼠标【选中】一段你想要处理的文字！", "操作提示")
    return
  }

  const contextStart = Math.max(0, start - 500)
  const contextText = displayContent.value.substring(contextStart, start)

  // 临时替换显示
  const before = displayContent.value.substring(0, start)
  const after = displayContent.value.substring(end)

  // 注意：这里需要直接修改 localEdits 才能更新视图
  localEdits.value[activeNum.value] = before + "【🤖 AI 正在处理...】" + after

  try {
    const res = await projectApi.assist({
      project_id: store.projectId,
      text: selectedText,
      action: action,
      context: contextText
    })
    const newText = res.data.result
    localEdits.value[activeNum.value] = before + newText + after

  } catch (e) {
    // 恢复
    localEdits.value[activeNum.value] = before + selectedText + after
    dialog.show("AI 处理失败: " + (e.response?.data?.detail || e.message), "Error")
  }
}

onMounted(() => {
  fetchChapters()
})
</script>

<style scoped>
.editor-container {
  display: flex;
  height: 100%;
  width: 100%;
  background: #fff;
}

.chapter-sidebar {
  width: 280px;
  border-right: 1px solid #E5E7EB;
  display: flex;
  flex-direction: column;
  background: #FAFAFA;
  flex-shrink: 0;
}

.sidebar-header {
  padding: 16px 20px;
  border-bottom: 1px solid #E5E7EB;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fff;
}

.header-title { font-weight: 700; color: #374151; font-size: 0.95rem; }
.count-badge { background: #F3F4F6; color: #6B7280; font-size: 0.75rem; padding: 2px 8px; border-radius: 12px; font-weight: 600; border: 1px solid #E5E7EB; }

.chapter-list {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.empty-state { padding: 40px 20px; text-align: center; color: #9CA3AF; font-size: 0.85rem; }

.chapter-item {
  padding: 12px 14px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  border: 1px solid transparent;
  background: #fff;
  box-shadow: 0 1px 2px rgba(0,0,0,0.02);
}

.chapter-item:hover {
  background: #F9FAFB;
  border-color: #E5E7EB;
  transform: translateX(2px);
}

.chapter-item.active {
  background: #EFF6FF;
  border-color: #BFDBFE;
  box-shadow: 0 2px 4px rgba(37, 99, 235, 0.05);
}

/* 流式生成中的章节样式 */
.chapter-item.streaming {
  border-left: 3px solid #2563EB;
  background: #F0F9FF;
}

.item-inner {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.chapter-item.active .chap-num { color: #2563EB; }
.chapter-item.active .chap-title { color: #1E40AF; font-weight: 600; }

.chap-num { display: block; font-size: 0.7rem; color: #9CA3AF; font-weight: 600; letter-spacing: 0.5px; }
.chap-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.9rem;
  color: #374151;
  font-weight: 500;
  line-height: 1.4;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 小绿点动画 */
.pulse-dot-small {
  width: 6px; height: 6px; background: #10B981; border-radius: 50%;
  animation: pulse 1s infinite;
  flex-shrink: 0;
}

.main-editor-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.editor-toolbar {
  height: 56px;
  border-bottom: 1px solid #E5E7EB;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 20px;
  background: #FFF;
}

.status-text { font-size: 0.85rem; color: #6B7280; font-weight: 500; display: flex; align-items: center; gap: 6px; }
.pulse-dot {
  width: 8px; height: 8px; background: #2563EB; border-radius: 50%;
  animation: pulse 1.5s infinite;
}
@keyframes pulse { 0% { box-shadow: 0 0 0 0 rgba(37, 99, 235, 0.4); } 70% { box-shadow: 0 0 0 6px rgba(37, 99, 235, 0); } 100% { box-shadow: 0 0 0 0 rgba(37, 99, 235, 0); } }

.toolbar-right { display: flex; align-items: center; gap: 8px; }

.tool-btn {
  padding: 6px 12px;
  background: #fff;
  border: 1px solid #E5E7EB;
  border-radius: 6px;
  font-size: 0.85rem;
  color: #374151;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 1px 2px rgba(0,0,0,0.02);
}
.tool-btn:hover { background: #F9FAFB; border-color: #D1D5DB; }
.tool-btn:disabled { opacity: 0.5; cursor: not-allowed; }

.btn-danger { color: #DC2626; background: #FEF2F2; border-color: #FECACA; }
.btn-danger:hover { background: #FEE2E2; border-color: #FCA5A5; }

.divider-v { width: 1px; height: 20px; background: #E5E7EB; margin: 0 8px; }

.text-input {
  flex: 1;
  border: none;
  resize: none;
  outline: none;
  padding: 40px;
  font-size: 1.1rem;
  line-height: 1.8;
  color: #111827;
  font-family: 'Georgia', 'Times New Roman', serif;
  background: #FFF;
  width: 100%;
}

.text-input:disabled { background: #F9FAFB; cursor: not-allowed; }
</style>