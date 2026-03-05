<template>
  <div class="library-shell">

    <div class="sidebar-list">
      <div class="list-header">
        <h3>名家库</h3>
        <button class="btn-icon-add" @click="showAddModal = true" title="添加作者">+</button>
      </div>

      <div class="list-scroll">
        <div v-if="authors.length === 0" class="empty-list">暂无作者</div>

        <div
          v-for="author in authors"
          :key="author.id"
          class="list-item"
          :class="{ active: currentAuthor?.id === author.id }"
          @click="selectAuthor(author)"
        >
          <div class="item-main">
            <span class="name">{{ author.author_name }}</span>
            <span v-if="author.status === 'analyzing'" class="status-badge busy">分析中...</span>
            <span v-else-if="author.status === 'failed'" class="status-badge error">失败</span>
          </div>
          <button class="btn-del-mini" @click.stop="handleDeleteAuthor(author)">×</button>
        </div>
      </div>
    </div>

    <div class="detail-pane" v-if="currentAuthor">
      <div class="detail-header">
        <h2>{{ currentAuthor.author_name }} <small>风格档案</small></h2>
       <div class="actions">
        <button
          class="btn-soft"
          @click="handleRetry"
          :disabled="currentAuthor.status === 'analyzing'"
          title="让 AI 重新分析该作者的风格"
        >
          🔄 {{ currentAuthor.status === 'analyzing' ? '正在分析...' : '重新生成画像' }}
        </button>

        <button class="btn-primary" @click="handleSaveProfile" :disabled="currentAuthor.status === 'analyzing'">
          💾 保存画像修改
        </button>
        </div>
      </div>

      <div class="detail-content">
        <div class="section profile-section">
          <div class="section-title">🧬 风格基因 (Style Profile)</div>
          <textarea
            v-model="currentAuthor.style_profile"
            class="profile-editor"
            :disabled="currentAuthor.status === 'analyzing'"
            placeholder="AI 分析结果将显示在这里，您也可以手动修改..."
          ></textarea>
        </div>

        <div class="section samples-section">
          <div class="section-header">
            <div class="section-title">📚 经典例章 (Samples)</div>
            <div class="sample-actions">
              <button class="btn-soft small" @click="handleGenerateSample" :disabled="generatingSample">
                {{ generatingSample ? 'AI 正在仿写...' : '✨ AI 生成例章' }}
              </button>
              <button class="btn-soft small" @click="openSampleModal">+ 手动添加</button>
            </div>
          </div>

          <div class="samples-grid">
            <div v-if="samples.length === 0" class="no-samples">
              暂无例章，请点击上方按钮添加。
            </div>
            <div v-for="sample in samples" :key="sample.id" class="sample-card">
              <div class="sample-head">
                <span class="s-title">{{ sample.name }}</span>
                <button class="btn-icon" @click="handleDeleteSample(sample.id)">🗑️</button>
              </div>
              <div class="sample-body">{{ sample.content }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-else class="empty-pane">
      <div class="placeholder">
        <span>👈 请在左侧选择或添加一位作家</span>
      </div>
    </div>

    <div v-if="showAddModal" class="modal-mask">
      <div class="modal-box">
        <h3>添加新作家</h3>
        <input v-model="newAuthorName" placeholder="作家姓名 (如: 金庸)" class="modal-input" @keyup.enter="handleAddAuthor">
        <div class="modal-footer">
          <button class="btn-cancel" @click="showAddModal = false">取消</button>
          <button class="btn-confirm" @click="handleAddAuthor">开始分析</button>
        </div>
      </div>
    </div>

    <div v-if="showSampleModal" class="modal-mask" style="z-index: 1001;">
      <div class="modal-box large-box">
        <h3>添加例章</h3>
        <input v-model="sampleForm.title" placeholder="标题 (如: 雨中借剑)" class="modal-input">
        <textarea v-model="sampleForm.content" placeholder="粘贴精彩片段..." class="modal-input text-area"></textarea>
        <div class="modal-footer">
          <button class="btn-cancel" @click="showSampleModal = false">取消</button>
          <button class="btn-confirm" @click="handleManualAddSample">保存</button>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { authorPresetApi } from '@/api'
import { useDialogStore } from '@/stores/dialog'

const dialog = useDialogStore()
const authors = ref([])
const currentAuthor = ref(null)
const samples = ref([])

const showAddModal = ref(false)
const newAuthorName = ref('')

const showSampleModal = ref(false)
const sampleForm = ref({ title: '', content: '' })
const generatingSample = ref(false)

let pollTimer = null

// 加载列表
const fetchAuthors = async () => {
  try {
    const res = await authorPresetApi.list()
    authors.value = res.data
    // 如果当前选中的作者正在分析中，更新它的状态
    if (currentAuthor.value) {
      const updated = authors.value.find(a => a.id === currentAuthor.value.id)
      if (updated && updated.status !== currentAuthor.value.status) {
        currentAuthor.value.status = updated.status
        currentAuthor.value.style_profile = updated.style_profile
      }
    }
  } catch(e) {}
}

const selectAuthor = async (author) => {
  currentAuthor.value = { ...author } // 浅拷贝，防止直接修改列表
  await fetchSamples()
}

const fetchSamples = async () => {
  if (!currentAuthor.value) return
  try {
    const res = await authorPresetApi.getSamples(currentAuthor.value.id)
    samples.value = res.data
  } catch(e) {}
}

// 添加作者
const handleAddAuthor = async () => {
  if (!newAuthorName.value) return
  try {
    const res = await authorPresetApi.add(newAuthorName.value)
    showAddModal.value = false
    newAuthorName.value = ''
    dialog.show("已提交后台分析，请稍候...", "Success")
    await fetchAuthors()
    // 自动选中新加的
    const newOne = authors.value.find(a => a.id === res.data.id)
    if (newOne) selectAuthor(newOne)
  } catch(e) {
    dialog.show("添加失败: " + e.message, "Error")
  }
}

// 删除作者
const handleDeleteAuthor = async (author) => {
  const confirm = await dialog.confirm(`确定删除 ${author.author_name} 吗？`, "删除确认")
  if (confirm) {
    await authorPresetApi.delete(author.id)
    if (currentAuthor.value?.id === author.id) currentAuthor.value = null
    fetchAuthors()
  }
}

// 重试分析
const handleRetry = async () => {
  if (!currentAuthor.value) return

  // 🔥 新增：加个提示
  dialog.show("已提交重新分析请求，AI 正在后台处理...", "Success")

  await authorPresetApi.retry(currentAuthor.value.id)

  // 立即更新本地状态，提供即时反馈
  currentAuthor.value.status = 'analyzing'
  currentAuthor.value.style_profile = '正在重新连接大模型知识库进行分析，请稍候...'

  // 刷新列表以同步左侧状态栏
  fetchAuthors()
}
// 保存画像修改
const handleSaveProfile = async () => {
  if (!currentAuthor.value) return
  try {
    await authorPresetApi.update(currentAuthor.value.id, currentAuthor.value.style_profile)
    dialog.show("风格画像已更新", "Success")
    fetchAuthors() // 更新列表中的数据
  } catch(e) {
    dialog.show("保存失败", "Error")
  }
}

// --- 例章逻辑 ---

const handleGenerateSample = async () => {
  if (!currentAuthor.value) return
  generatingSample.value = true
  try {
    await authorPresetApi.generateSample(currentAuthor.value.id)
    dialog.show("AI 正在后台仿写，请稍后...", "任务已提交")
    // 轮询几次看看有没有生成好 (或者依赖全局轮询)
  } catch(e) {
    dialog.show("生成请求失败", "Error")
  } finally {
    generatingSample.value = false
  }
}

const openSampleModal = () => {
  sampleForm.value = { title: '', content: '' }
  showSampleModal.value = true
}

const handleManualAddSample = async () => {
  if (!sampleForm.value.content) return
  try {
    await authorPresetApi.addSample({
      author_preset_id: currentAuthor.value.id,
      title: sampleForm.value.title || '未命名片段',
      content: sampleForm.value.content
    })
    showSampleModal.value = false
    fetchSamples()
  } catch(e) {
    dialog.show("添加失败", "Error")
  }
}

const handleDeleteSample = async (id) => {
  const confirm = await dialog.confirm("删除此例章？", "确认")
  if (confirm) {
    await authorPresetApi.deleteSample(id)
    fetchSamples()
  }
}

onMounted(() => {
  fetchAuthors()
  // 简单轮询，检查分析状态和新例章
  pollTimer = setInterval(() => {
    fetchAuthors()
    if (currentAuthor.value) fetchSamples()
  }, 3000)
})

onUnmounted(() => clearInterval(pollTimer))
</script>

<style scoped>
.library-shell { display: flex; height: 100%; width: 100%; background: #F3F4F6; overflow: hidden; }

/* 左侧列表 */
.sidebar-list { width: 260px; background: #fff; border-right: 1px solid #E5E7EB; display: flex; flex-direction: column; flex-shrink: 0; }
.list-header { height: 60px; display: flex; align-items: center; justify-content: space-between; padding: 0 16px; border-bottom: 1px solid #E5E7EB; }
.list-header h3 { margin: 0; font-size: 1rem; font-weight: 700; color: #111; }
.btn-icon-add { width: 28px; height: 28px; border-radius: 6px; background: #111; color: #fff; border: none; cursor: pointer; font-size: 1.2rem; line-height: 1; display: flex; align-items: center; justify-content: center; }

.list-scroll { flex: 1; overflow-y: auto; }
.list-item { padding: 12px 16px; border-bottom: 1px solid #F9FAFB; cursor: pointer; display: flex; justify-content: space-between; align-items: center; transition: background 0.2s; }
.list-item:hover { background: #F9FAFB; }
.list-item.active { background: #EFF6FF; border-right: 3px solid #2563EB; }
.item-main { display: flex; flex-direction: column; gap: 4px; }
.name { font-weight: 600; font-size: 0.9rem; color: #374151; }
.status-badge { font-size: 0.7rem; padding: 2px 6px; border-radius: 4px; display: inline-block; width: fit-content; }
.status-badge.busy { background: #FEF3C7; color: #D97706; }
.status-badge.error { background: #FEE2E2; color: #DC2626; }
.btn-del-mini { background: transparent; border: none; color: #9CA3AF; font-size: 1.2rem; cursor: pointer; padding: 0 4px; }
.btn-del-mini:hover { color: #DC2626; }
.empty-list { text-align: center; padding: 20px; color: #999; font-size: 0.85rem; }

/* 右侧详情 */
.detail-pane { flex: 1; display: flex; flex-direction: column; overflow: hidden; background: #fff; }
.detail-header { height: 60px; border-bottom: 1px solid #E5E7EB; padding: 0 24px; display: flex; justify-content: space-between; align-items: center; background: #FAFAFA; }
.detail-header h2 { margin: 0; font-size: 1.2rem; color: #111; }
.detail-header small { color: #6B7280; font-weight: 400; font-size: 0.9rem; margin-left: 8px; }
.actions { display: flex; gap: 10px; }

.detail-content { flex: 1; display: flex; flex-direction: column; overflow-y: auto; padding: 24px; gap: 24px; }

.section-title { font-size: 0.95rem; font-weight: 700; color: #374151; margin-bottom: 12px; display: flex; align-items: center; gap: 8px; }

/* 风格画像编辑器 */
.profile-section { flex: 0 0 35%; display: flex; flex-direction: column; }
.profile-editor { flex: 1; border: 1px solid #E5E7EB; border-radius: 12px; padding: 16px; font-size: 0.95rem; line-height: 1.6; color: #4B5563; background: #F9FAFB; outline: none; resize: none; font-family: sans-serif; transition: all 0.2s; }
.profile-editor:focus { background: #fff; border-color: #2563EB; box-shadow: 0 0 0 3px rgba(37,99,235,0.1); color: #111; }

/* 例章列表 */
.samples-section { flex: 1; display: flex; flex-direction: column; overflow: hidden; }
.section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.sample-actions { display: flex; gap: 8px; }
.samples-grid { flex: 1; overflow-y: auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px; align-content: start; }

.sample-card { border: 1px solid #E5E7EB; border-radius: 10px; background: #fff; display: flex; flex-direction: column; height: 200px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); transition: all 0.2s; }
.sample-card:hover { transform: translateY(-2px); box-shadow: 0 8px 16px rgba(0,0,0,0.06); }
.sample-head { padding: 10px 14px; border-bottom: 1px solid #F3F4F6; display: flex; justify-content: space-between; align-items: center; background: #FAFAFA; border-radius: 10px 10px 0 0; }
.s-title { font-weight: 600; font-size: 0.85rem; color: #374151; }
.btn-icon { border: none; background: transparent; cursor: pointer; opacity: 0.5; }
.btn-icon:hover { opacity: 1; transform: scale(1.1); }
.sample-body { padding: 14px; font-size: 0.85rem; color: #666; line-height: 1.6; overflow-y: auto; white-space: pre-wrap; font-family: 'Georgia', serif; }

.no-samples { grid-column: 1 / -1; text-align: center; color: #9CA3AF; padding: 40px; border: 2px dashed #E5E7EB; border-radius: 12px; }

.empty-pane { flex: 1; display: flex; align-items: center; justify-content: center; background: #F3F4F6; }
.placeholder { color: #9CA3AF; font-size: 1.1rem; }

/* 按钮通用 */
.btn-primary { background: #111; color: #fff; border: none; padding: 8px 16px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 0.9rem; }
.btn-soft { background: #fff; border: 1px solid #D1D5DB; color: #374151; padding: 8px 16px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 0.9rem; }
.btn-soft:hover { background: #F9FAFB; }
.btn-soft.small { padding: 4px 10px; font-size: 0.8rem; }

/* 弹窗 */
.modal-mask { position: fixed; inset: 0; background: rgba(0,0,0,0.3); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 1000; }
.modal-box { background: #fff; padding: 24px; border-radius: 16px; width: 400px; box-shadow: 0 20px 50px rgba(0,0,0,0.15); display: flex; flex-direction: column; gap: 16px; }
.large-box { width: 600px; height: 500px; }
.modal-input { padding: 10px; border: 1px solid #E5E7EB; border-radius: 8px; font-size: 1rem; outline: none; }
.modal-input:focus { border-color: #111; }
.text-area { flex: 1; resize: none; font-family: 'Georgia', serif; line-height: 1.6; }
.modal-footer { display: flex; justify-content: flex-end; gap: 10px; }
.btn-confirm { background: #111; color: #fff; padding: 8px 16px; border-radius: 8px; border: none; cursor: pointer; }
.btn-cancel { background: #F3F4F6; color: #374151; padding: 8px 16px; border-radius: 8px; border: none; cursor: pointer; }
</style>