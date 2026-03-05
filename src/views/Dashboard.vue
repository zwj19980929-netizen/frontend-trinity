<template>
  <div class="dashboard-container">

    <div class="header">
      <div class="brand">
        <h1>TrinityAI <span>Writer</span></h1>
        <p class="subtitle">您的灵感书架</p>
      </div>
    </div>

    <div class="main-content">
      <div v-if="loading" class="loading-state">
        <div class="spinner"></div>
        <p>正在整理书架...</p>
      </div>

      <div v-else class="project-grid">

        <div class="project-card create-card" @click="openCreateModal">
          <div class="plus-icon">+</div>
          <h3>新建作品</h3>
          <p>开启一个新的世界</p>
        </div>

        <div
          v-for="project in projects"
          :key="project.id"
          class="project-card book-card"
          @click="openProject(project.id)"
        >
          <div class="delete-layer">
            <button class="btn-delete" @click.stop="handleDelete(project.id, project.name)" title="删除此书">
              🗑️
            </button>
          </div>

          <div class="card-cover">
            <div class="book-spine"></div>
            <div class="cover-content">
              <h3 :title="project.name">{{ project.name }}</h3>

              <div class="tags-wrapper">
                 <span v-for="(tag, idx) in getTags(project.keywords)" :key="idx" class="book-tag">
                   {{ tag }}
                 </span>
                 <span v-if="!project.keywords" class="no-tag">无标签</span>
              </div>

              <span class="date">{{ formatDate(project.created_at) }}</span>
            </div>
          </div>
          <div class="card-footer">
            <span class="status-dot"></span> 连载中
          </div>
        </div>

      </div>
    </div>

    <div v-if="showCreateModal" class="modal-mask">
      <div class="modal-box">
        <h3>✨ 新建项目</h3>
        <div class="form-item">
          <label>项目名称</label>
          <input v-model="form.name" placeholder="例如：赛博朋克2077前传" class="modal-input">
        </div>

        <div class="form-item">
          <div class="label-row">
            <label>核心关键词 (按回车添加)</label>
            <span class="limit-tip" :class="{full: tags.length >= 5}">{{ tags.length }}/5</span>
          </div>
          <div class="tag-input-container" :class="{ focused: isInputFocused }" @click="focusTagInput">
            <span v-for="(tag, index) in tags" :key="index" class="input-tag">
              {{ tag }}
              <i class="close-icon" @click.stop="removeTag(index)">×</i>
            </span>
            <input
              v-if="tags.length < 5"
              ref="tagInputRef"
              v-model="currentTag"
              class="tag-inner-input"
              placeholder="输入关键词..."
              @keydown.enter.prevent="addTag"
              @keydown.delete="handleBackspace"
              @focus="isInputFocused = true"
              @blur="isInputFocused = false"
            >
          </div>
        </div>

        <div class="form-item">
          <label>预计总章数</label>
          <div class="input-suffix">
            <input type="number" v-model="form.total_chapters" class="modal-input">
            <span class="suffix">章</span>
          </div>
          <div class="tip-text">这决定了进度条的计算方式。</div>
        </div>

        <div class="form-item">
          <label>文风设定来源</label>
          <div class="style-source-tabs">
            <div
              class="source-tab"
              :class="{ active: styleSource === 'preset' }"
              @click="styleSource = 'preset'"
            >
              ✒️ 名家模仿
            </div>
            <div
              class="source-tab"
              :class="{ active: styleSource === 'ref' }"
              @click="styleSource = 'ref'"
            >
              📜 样章投喂
            </div>
          </div>
        </div>

        <div v-if="styleSource === 'preset'" class="form-item fade-in">
          <label>选择一位导师 (From Author Library)</label>
          <select v-model="selectedAuthorId" class="modal-input input-clean" @change="onAuthorSelect">
            <option :value="null">-- 请选择 --</option>
            <option v-for="a in authorPresets" :key="a.id" :value="a.id">{{ a.author_name }}</option>
          </select>
          <div class="tip-text" v-if="selectedAuthorId">
            已加载 {{ authorPresets.find(a => a.id === selectedAuthorId)?.author_name }} 的风格画像。
          </div>
        </div>

        <div v-if="styleSource === 'ref'" class="form-item fade-in">
          <div class="label-row">
            <label>文风参考 (可选)</label>
            <span class="link-btn" @click="showStyleModal = true">+ 投喂新样章</span>
          </div>
          <select v-model="form.style_ref_id" class="modal-input input-clean">
            <option :value="null">不使用参考 (AI 自由发挥)</option>
            <option v-for="s in styleRefs" :key="s.id" :value="s.id">{{ s.name }} ({{ formatDate(s.created_at) }})</option>
          </select>
          <div class="tip-text">投喂一段你喜欢的文字，AI 将模仿其语感。</div>
        </div>

        <div class="form-item">
          <label>文风描述补充 (AI Directive)</label>
          <textarea v-model="form.style_desc" placeholder="例如：冷硬派侦探小说风格，注重环境描写，多用短句..." rows="4" class="modal-input"></textarea>
        </div>

        <div class="modal-actions">
          <button @click="showCreateModal = false" class="btn-cancel">取消</button>
          <button @click="handleCreate" class="btn-confirm" :disabled="creating">
            {{ creating ? '初始化中...' : '立即创建' }}
          </button>
        </div>
      </div>
    </div>

    <div v-if="showStyleModal" class="modal-mask" style="z-index: 10001;">
      <div class="modal-box" style="width: 500px;">
        <h3>📜 投喂样章</h3>
        <div class="form-item">
          <label>样章名称</label>
          <input v-model="styleForm.name" placeholder="例如：我的旧作第一章" class="modal-input">
        </div>
        <div class="form-item">
          <label>正文内容 (建议 500 字以上)</label>
          <textarea v-model="styleForm.content" placeholder="粘贴一段文字在这里..." rows="8" class="modal-input"></textarea>
        </div>
        <div class="modal-actions">
          <button @click="showStyleModal = false" class="btn-cancel">取消</button>
          <button @click="handleAddStyle" class="btn-confirm">保存并使用</button>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { projectApi, styleRefApi, authorPresetApi } from '@/api' // 🔥 引入 authorPresetApi
import { useProjectStore } from '@/stores/project'
import { useDialogStore } from '@/stores/dialog'

const router = useRouter()
const store = useProjectStore()
const dialog = useDialogStore()

const projects = ref([])
const styleRefs = ref([])
const authorPresets = ref([]) // 🔥 新增：作者列表

const loading = ref(true)
const showCreateModal = ref(false)
const showStyleModal = ref(false)
const creating = ref(false)

// 表单数据
const form = ref({
    name: '',
    style_desc: '',
    style_ref_id: null,
    total_chapters: store.aiSettings.totalChapters || 20
})
const styleForm = ref({ name: '', content: '' })

// 标签输入逻辑
const tags = ref([])
const currentTag = ref('')
const isInputFocused = ref(false)
const tagInputRef = ref(null)

// 🔥 新增：文风来源控制
const styleSource = ref('preset') // 'preset' | 'ref'
const selectedAuthorId = ref(null)

const focusTagInput = () => { if (tagInputRef.value) tagInputRef.value.focus() }
const addTag = () => {
  const val = currentTag.value.trim()
  if (!val) return
  if (tags.value.length >= 5) return
  if (!tags.value.includes(val)) tags.value.push(val)
  currentTag.value = ''
}
const removeTag = (index) => tags.value.splice(index, 1)
const handleBackspace = () => { if (currentTag.value === '' && tags.value.length > 0) tags.value.pop() }

// 打开新建窗口
const openCreateModal = async () => {
  form.value = {
      name: '',
      style_desc: '',
      style_ref_id: null,
      total_chapters: store.aiSettings.totalChapters || 20
  }
  tags.value = []
  currentTag.value = ''

  // 重置选择
  styleSource.value = 'preset'
  selectedAuthorId.value = null

  try {
    // 🔥 并行获取样章和作者库
    const [styleRes, authorRes] = await Promise.all([
      styleRefApi.list(),
      authorPresetApi.list()
    ])
    styleRefs.value = styleRes.data
    authorPresets.value = authorRes.data
  } catch(e) {}

  showCreateModal.value = true
}

// 🔥 新增：当选择作者时，自动填充描述
const onAuthorSelect = () => {
  const author = authorPresets.value.find(a => a.id === selectedAuthorId.value)
  if (author) {
    // 自动填充文风描述
    form.value.style_desc = `【模仿作家】：${author.author_name}\n\n【风格画像】：\n${author.style_profile}`
    // 如果选了作者，就清空 style_ref_id，避免冲突
    form.value.style_ref_id = null
  } else {
    // 如果取消选择，清空描述
    form.value.style_desc = ''
  }
}

const handleAddStyle = async () => {
  if(!styleForm.value.name || styleForm.value.content.length < 50) {
    return dialog.show("请填写名称并输入足够的内容(>50字)", "提示")
  }
  try {
    const res = await styleRefApi.add(styleForm.value)
    const listRes = await styleRefApi.list()
    styleRefs.value = listRes.data

    // 自动切回样章模式并选中
    styleSource.value = 'ref'
    form.value.style_ref_id = res.data.id

    showStyleModal.value = false
    styleForm.value = { name: '', content: '' }
    dialog.show("样章已添加", "Success")
  } catch(e) {
    dialog.show("添加失败: " + (e.response?.data?.detail || e.message), "Error")
  }
}

// 获取项目列表
const fetchProjects = async () => {
  loading.value = true
  try {
    const res = await projectApi.list()
    projects.value = res.data.map(p => ({
        ...p,
        keywords: p.keywords || ''
    }))
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

const openProject = (id) => {
  store.setProject(id, projects.value.find(p => p.id === id)?.name || '未命名')
  router.push(`/project/${id}`)
}

const handleCreate = async () => {
  if (currentTag.value.trim()) addTag()

  if (!form.value.name || tags.value.length === 0) {
    return dialog.show("请填写项目名称并至少添加一个关键词", "提示")
  }

  creating.value = true
  try {
    const viewMode = store.aiSettings.narrativeView || 'third'
    const keywordsStr = tags.value.join(',')

    const payload = {
      name: form.value.name,
      keywords: keywordsStr,
      style_desc: form.value.style_desc, // 这个字段现在可能包含作者风格画像
      target_word_count: store.aiSettings.targetWordCount,
      architect_model_id: store.aiSettings.architect_model_id,
      writer_model_id: store.aiSettings.writer_model_id,
      narrative_view: viewMode,
      style_ref_id: form.value.style_ref_id,
      total_chapters: form.value.total_chapters
    }

    const res = await projectApi.create(payload)
    showCreateModal.value = false

    await dialog.show("项目创建成功！正在跳转...", "Success")
    openProject(res.data.project_id)
  } catch (e) {
    dialog.show("创建失败: " + (e.response?.data?.detail || e.message), "Error")
  } finally {
    creating.value = false
  }
}

const handleDelete = async (id, name) => {
  const confirmMsg = `⚠️ 警告：确定要删除书籍《${name}》吗？\n\n此操作将永久删除该书的所有章节、设定、日志和历史记录，且无法找回！`

  const isConfirmed = await dialog.confirm(confirmMsg, "删除确认")
  if (isConfirmed) {
    try {
      await projectApi.delete(id)
      dialog.show("删除成功", "Success")
      await fetchProjects()
    } catch(e) {
      dialog.show("删除失败: " + (e.response?.data?.detail || e.message), "Error")
    }
  }
}

const formatDate = (str) => {
  if(!str) return ''
  return new Date(str).toLocaleDateString()
}

const getTags = (keywords) => {
  if (!keywords || typeof keywords !== 'string') return []
  return keywords.split(/[,，、\s]+/)
    .filter(k => k && k.trim().length > 0)
    .slice(0, 3)
}

onMounted(() => {
  fetchProjects()
})
</script>

<style scoped>
/* 容器适配 App Shell */
.dashboard-container { height: 100%; background: transparent; padding: 20px; overflow-y: auto; font-family: 'Inter', sans-serif; display: flex; flex-direction: column; }
.header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; flex-shrink: 0; }
.brand h1 { font-size: 2rem; margin: 0; color: #111; letter-spacing: -1px; }
.brand h1 span { color: #2563EB; }
.subtitle { color: #666; margin: 4px 0 0 0; font-size: 0.9rem; }
.project-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 24px; padding-bottom: 40px; }
.project-card { background: rgba(255, 255, 255, 0.8); backdrop-filter: blur(12px); border-radius: 16px; height: 180px; cursor: pointer; transition: all 0.3s ease; position: relative; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.02); border: 1px solid rgba(255, 255, 255, 0.6); display: flex; flex-direction: column; }
.project-card:hover { transform: translateY(-5px); box-shadow: 0 12px 24px rgba(0,0,0,0.08); background: rgba(255, 255, 255, 0.95); }
.delete-layer { position: absolute; top: 10px; right: 10px; opacity: 0; transition: opacity 0.2s; z-index: 10; }
.project-card:hover .delete-layer { opacity: 1; }
.btn-delete { width: 32px; height: 32px; border-radius: 50%; background: #FEF2F2; border: 1px solid #FECACA; color: #EF4444; font-size: 0.9rem; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s; }
.btn-delete:hover { background: #EF4444; color: #fff; border-color: #EF4444; transform: scale(1.1); }
.create-card { align-items: center; justify-content: center; border: 2px dashed #cbd5e1; background: rgba(255, 255, 255, 0.4); color: #64748b; }
.create-card:hover { border-color: #2563EB; color: #2563EB; background: rgba(37,99,235,0.05); }
.plus-icon { font-size: 2.5rem; font-weight: 300; margin-bottom: 10px; }
.book-card { justify-content: space-between; }
.card-cover { padding: 20px; flex: 1; position: relative; display: flex; flex-direction: column; }
.book-spine { position: absolute; left: 0; top: 0; bottom: 0; width: 6px; background: #2563EB; }
.cover-content { display: flex; flex-direction: column; height: 100%; }
.cover-content h3 { margin: 0 0 8px 0; font-size: 1.1rem; color: #1e293b; line-height: 1.4; font-weight: 700; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.tags-wrapper { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; height: 24px; overflow: hidden; }
.book-tag { font-size: 0.7rem; background: #EFF6FF; color: #2563EB; padding: 2px 8px; border-radius: 10px; white-space: nowrap; font-weight: 500; border: 1px solid #DBEAFE; }
.no-tag { font-size: 0.7rem; color: #9CA3AF; font-style: italic; }
.date { font-size: 0.75rem; color: #94a3b8; margin-top: auto; }
.card-footer { padding: 10px 20px; border-top: 1px solid rgba(0,0,0,0.05); font-size: 0.75rem; color: #64748b; display: flex; align-items: center; gap: 8px; background: rgba(255,255,255,0.3); }
.status-dot { width: 6px; height: 6px; background: #10b981; border-radius: 50%; }
.loading-state { text-align: center; padding-top: 100px; color: #94a3b8; }
.spinner { width: 30px; height: 30px; border: 3px solid #eee; border-top-color: #2563EB; border-radius: 50%; margin: 0 auto 20px; animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.modal-mask { position: fixed; inset: 0; background: rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; z-index: 999; backdrop-filter: blur(4px); }
.modal-box { background: #fff; padding: 32px; border-radius: 20px; width: 480px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); display: flex; flex-direction: column; gap: 16px; }
.modal-box h3 { margin-top: 0; font-size: 1.5rem; margin-bottom: 8px; color: #111; }
.form-item { margin-bottom: 0; }
.form-item label { display: block; margin-bottom: 8px; font-weight: 500; font-size: 0.9rem; color: #374151; }
.modal-input { width: 100%; padding: 12px; border: 1px solid #e5e7eb; border-radius: 8px; outline: none; transition: border-color 0.2s; font-size: 1rem; }
.modal-input:focus { border-color: #2563EB; background: #fff; }
.modal-actions { display: flex; justify-content: flex-end; gap: 12px; margin-top: 16px; }
.btn-confirm { background: #2563EB; color: white; border: none; padding: 10px 24px; border-radius: 8px; font-weight: 500; cursor: pointer; transition: opacity 0.2s; }
.btn-confirm:disabled { opacity: 0.6; cursor: not-allowed; }
.btn-cancel { background: #f3f4f6; color: #374151; border: none; padding: 10px 24px; border-radius: 8px; font-weight: 500; cursor: pointer; }
.btn-cancel:hover { background: #e5e7eb; }
.label-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
.limit-tip { font-size: 0.75rem; color: #9CA3AF; }
.limit-tip.full { color: #EF4444; }
.tag-input-container { display: flex; flex-wrap: wrap; gap: 6px; padding: 8px; border: 1px solid #e5e7eb; border-radius: 8px; background: #F9FAFB; min-height: 46px; transition: all 0.2s; cursor: text; }
.tag-input-container.focused { background: #fff; border-color: #2563EB; box-shadow: 0 0 0 1px rgba(37, 99, 235, 0.1); }
.input-tag { display: flex; align-items: center; background: #E0E7FF; color: #3730A3; padding: 4px 8px; border-radius: 6px; font-size: 0.85rem; font-weight: 500; animation: popIn 0.2s ease; }
.close-icon { margin-left: 6px; cursor: pointer; font-style: normal; opacity: 0.6; font-size: 1rem; line-height: 1; }
.close-icon:hover { opacity: 1; color: #111; }
.tag-inner-input { border: none; outline: none; background: transparent; flex: 1; min-width: 80px; font-size: 0.95rem; color: #111; padding: 4px 0; }
.tip-text { font-size: 0.75rem; color: #9CA3AF; margin-top: 6px; }
.link-btn { font-size: 0.8rem; color: #2563EB; cursor: pointer; text-decoration: underline; }
.input-suffix { position: relative; display: flex; align-items: center; }
.input-suffix input { padding-right: 40px; }
.input-suffix .suffix { position: absolute; right: 12px; font-size: 0.8rem; color: #999; pointer-events: none; }
@keyframes popIn { from { transform: scale(0.8); opacity: 0; } to { transform: scale(1); opacity: 1; } }

/* 🔥 新增样式 */
.style-source-tabs {
  display: flex;
  background: #F3F4F6;
  padding: 4px;
  border-radius: 8px;
  gap: 4px;
  margin-bottom: 12px;
}

.source-tab {
  flex: 1;
  text-align: center;
  padding: 8px;
  font-size: 0.85rem;
  font-weight: 500;
  color: #666;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.source-tab.active {
  background: #fff;
  color: #000;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
}

.fade-in {
  animation: fadeIn 0.3s ease-out;
}
@keyframes fadeIn { from { opacity: 0; transform: translateY(-5px); } to { opacity: 1; transform: translateY(0); } }
</style>
