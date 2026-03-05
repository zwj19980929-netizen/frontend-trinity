<template>
  <div class="studio-wrapper">
    <div class="sidebar-col">
      <div class="col-header">
        <h3>章节大纲</h3>
        <span class="badge">{{ chapters.length }} 章</span>
      </div>
      <div class="chapter-list">
        <div v-if="chapters.length === 0" class="empty-tip">
          暂无生成内容<br>请前往仪表盘启动生成
        </div>
        <div
          v-for="chap in chapters" :key="chap.chapter_num"
          class="chapter-card"
          :class="{ active: activeNum === chap.chapter_num }"
          @click="selectChapter(chap)"
        >
          <div class="card-top">
            <span class="chap-idx">Chapter {{ chap.chapter_num }}</span>
          </div>
          <div class="card-title">{{ chap.title }}</div>
        </div>
      </div>
    </div>

    <div class="editor-col">
      <div class="editor-toolbar">
        <button class="tool-btn" title="保存功能暂未开放">💾 保存</button>
        <div class="spacer"></div>

        <button
          v-if="activeNum > 0"
          @click="handleRewrite"
          class="tool-btn danger-btn"
        >
          ↺ 重写本章及后续
        </button>

        <button class="tool-btn" @click="handleAiAssist('expand')">✨ AI 扩写</button>
        <button class="tool-btn" @click="handleAiAssist('polish')">🪄 AI 润色</button>
      </div>

      <textarea
        ref="editorRef"
        class="main-editor"
        v-model="currentContent"
        placeholder="在此处开始创作，或点击左侧章节查看 AI 生成的内容..."
      ></textarea>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useProjectStore } from '@/stores/project'
import { projectApi } from '@/api'
import { useDialogStore } from '@/stores/dialog' // 🔥 引入

const store = useProjectStore()
const dialog = useDialogStore() // 🔥 初始化
const chapters = ref([])
const activeNum = ref(0)
const currentContent = ref("")
const editorRef = ref(null)
let timer = null

const fetchChapters = async () => {
  if (!store.projectId) return
  try {
    const res = await projectApi.getChapters(store.projectId)
    if (res.data.length !== chapters.value.length) {
      const isFirstLoad = chapters.value.length === 0
      chapters.value = res.data

      if (activeNum.value > 0) {
        const target = chapters.value.find(c => c.chapter_num === activeNum.value)
        if(target && target.content !== currentContent.value) {
           // 简单起见，如果用户正在打字，暂时不覆盖
        }
      } else if (isFirstLoad && chapters.value.length > 0) {
        selectChapter(chapters.value[chapters.value.length - 1])
      }
    }
  } catch(e) {}
}

const selectChapter = (chap) => {
  activeNum.value = chap.chapter_num
  const target = chapters.value.find(c => c.chapter_num === chap.chapter_num)
  if (target) {
    currentContent.value = target.content || ""
  }
}

const handleRewrite = async () => {
  if (!store.projectId || !activeNum.value) return
  const confirmMsg = `⚠️ 警告：确定要重写 [第 ${activeNum.value} 章] 吗？\n\n此操作将【永久删除】第 ${activeNum.value} 章以及它之后的所有章节，并从这里重新开始生成。\n此操作无法撤销！`
  const isConfirmed = await dialog.confirm(confirmMsg, "高风险：回滚重写")
  if (isConfirmed) {
    try {
      await projectApi.rollback(store.projectId, activeNum.value)
      dialog.show(`已回滚至第 ${activeNum.value} 章之前。请前往仪表盘点击“继续生成”。`, "回滚成功")
      activeNum.value = 0
      currentContent.value = ""
      chapters.value = []
      fetchChapters()
    } catch(e) {
      dialog.show("回滚失败: " + e.message, "Error")
    }
  }
}

const handleAiAssist = async (action) => {
  if (!store.projectId) return
  const textarea = editorRef.value
  if (!textarea) return

  // 1. 获取选中文字
  const start = textarea.selectionStart
  const end = textarea.selectionEnd
  const selectedText = currentContent.value.substring(start, end)

  if (!selectedText || selectedText.trim().length === 0) {
    // 🔥 替换 alert
    dialog.show("请先用鼠标【选中】一段你想要处理的文字！", "操作提示")
    return
  }

  // 2. 获取上下文 (选区之前的 500 个字符)
  const contextStart = Math.max(0, start - 500)
  const contextText = currentContent.value.substring(contextStart, start)

  // 3. UI 反馈
  const originalSelection = selectedText
  const before = currentContent.value.substring(0, start)
  const after = currentContent.value.substring(end)
  currentContent.value = before + "【🤖 AI 正在处理...】" + after

  try {
    const res = await projectApi.assist({
      project_id: store.projectId,
      text: selectedText,
      action: action,
      context: contextText
    })

    const newText = res.data.result

    // 4. 替换回去
    currentContent.value = before + newText + after

    const target = chapters.value.find(c => c.chapter_num === activeNum.value)
    if(target) target.content = currentContent.value

  } catch (e) {
    currentContent.value = before + originalSelection + after
    // 🔥 替换 alert
    dialog.show("AI 罢工了: " + (e.response?.data?.detail || e.message), "处理失败")
  }
}

onMounted(() => {
  fetchChapters()
  timer = setInterval(fetchChapters, 5000)
})

onUnmounted(() => {
  clearInterval(timer)
})
</script>

<style scoped>
.studio-wrapper { display: flex; gap: 20px; height: 100%; }

.sidebar-col { width: 280px; background: #fff; border-radius: 16px; display: flex; flex-direction: column; flex-shrink: 0; box-shadow: 0 2px 8px rgba(0,0,0,0.03); }
.col-header { padding: 20px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #f0f0f0; }
.col-header h3 { font-size: 1rem; font-weight: 700; margin: 0; }
.badge { background: #f0f0f0; padding: 2px 8px; border-radius: 10px; font-size: 0.75rem; color: #666; }

.chapter-list { flex: 1; overflow-y: auto; padding: 12px; display: flex; flex-direction: column; gap: 8px; }
.chapter-list::-webkit-scrollbar { display: none; }
.empty-tip { text-align: center; color: #999; font-size: 0.8rem; margin-top: 40px; line-height: 1.6; }

.chapter-card { padding: 12px 16px; border-radius: 10px; cursor: pointer; transition: all 0.2s; border: 1px solid transparent; background: #f9f9f9; }
.chapter-card:hover { background: #efefef; }
.chapter-card.active { background: #000; color: #fff; box-shadow: 0 4px 12px rgba(0,0,0,0.15); }
.chapter-card.active .chap-idx { color: rgba(255,255,255,0.6); }

.chap-idx { font-size: 0.7rem; color: #999; text-transform: uppercase; font-weight: 700; letter-spacing: 0.5px; margin-bottom: 4px; display: block; }
.card-title { font-size: 0.9rem; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.editor-col { flex: 1; background: #fff; border-radius: 16px; display: flex; flex-direction: column; box-shadow: 0 2px 8px rgba(0,0,0,0.03); }
.editor-toolbar { padding: 12px 24px; border-bottom: 1px solid #f0f0f0; display: flex; gap: 10px; align-items: center; }
.spacer { flex: 1; }
.tool-btn { border: none; background: #f5f5f5; padding: 6px 12px; border-radius: 6px; font-size: 0.85rem; cursor: pointer; color: #333; transition: all 0.2s; }
.tool-btn:hover { background: #e0e0e0; }

.danger-btn { background: #FEF2F2; color: #EF4444; }
.danger-btn:hover { background: #FEE2E2; color: #B91C1C; }

.main-editor { flex: 1; border: none; padding: 40px 60px; font-size: 1.1rem; line-height: 1.8; color: #333; resize: none; outline: none; font-family: 'Georgia', serif; }
</style>