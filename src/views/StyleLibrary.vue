<template>
  <div class="style-lib-container">

    <div class="lib-header">
      <div class="header-left">
        <h2>文风投喂站</h2>
        <p class="subtitle">在此上传您喜欢的名家片段或旧作，AI 将模仿其语感。</p>
      </div>
      <button class="btn-primary" @click="openAddModal">
        <span>+</span> 投喂新样章
      </button>
    </div>

    <div class="lib-content">
      <div v-if="loading" class="loading-state">
        <div class="spinner"></div>
        <p>加载样本数据...</p>
      </div>

      <div v-else-if="styles.length === 0" class="empty-state">
        <div class="empty-icon">📜</div>
        <h3>暂无样章</h3>
        <p>点击右上角按钮添加您的第一个文风样本</p>
      </div>

      <div v-else class="styles-grid">
        <div v-for="item in styles" :key="item.id" class="style-card panel">
          <div class="card-header">
            <span class="style-name">{{ item.name }}</span>
            <button class="btn-icon delete" @click="handleDelete(item.id, item.name)">🗑️</button>
          </div>
          <div class="card-body">
            <p class="preview-text">{{ item.preview }}</p>
          </div>
          <div class="card-footer">
            <span class="date">上传于 {{ formatDate(item.created_at) }}</span>
            <button class="btn-text" @click="viewDetail(item)">查看全文</button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showModal" class="modal-mask">
      <div class="modal-box large-box">
        <div class="modal-header">
          <h3>{{ isViewMode ? '样章详情' : '投喂新样章' }}</h3>
          <span class="close-btn" @click="showModal = false">×</span>
        </div>

        <div class="modal-body">
          <div class="form-item">
            <label>样章名称</label>
            <input
              v-model="form.name"
              class="modal-input"
              placeholder="例如：雪中悍刀行-第一章"
              :disabled="isViewMode"
            >
          </div>
          <div class="form-item full-height">
            <label>正文内容 (建议 500-2000 字，越长越准)</label>
            <textarea
              v-model="form.content"
              class="modal-input text-area"
              placeholder="请粘贴一段风格鲜明的小说正文..."
              :disabled="isViewMode"
            ></textarea>
          </div>
        </div>

        <div class="modal-footer">
          <button class="btn-cancel" @click="showModal = false">
            {{ isViewMode ? '关闭' : '取消' }}
          </button>
          <button v-if="!isViewMode" class="btn-confirm" @click="handleSubmit" :disabled="submitting">
            {{ submitting ? '保存中...' : '确认投喂' }}
          </button>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { styleRefApi } from '@/api'
import { useDialogStore } from '@/stores/dialog'

const dialog = useDialogStore()
const styles = ref([])
const loading = ref(true)
const showModal = ref(false)
const isViewMode = ref(false)
const submitting = ref(false)

const form = ref({ name: '', content: '' })

const fetchStyles = async () => {
  loading.value = true
  try {
    const res = await styleRefApi.list()
    styles.value = res.data
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

const openAddModal = () => {
  isViewMode.value = false
  form.value = { name: '', content: '' }
  showModal.value = true
}

const viewDetail = (item) => {
  isViewMode.value = true
  // 列表接口返回了 full_content
  form.value = { name: item.name, content: item.full_content }
  showModal.value = true
}

const handleSubmit = async () => {
  if (!form.value.name || form.value.content.length < 50) {
    return dialog.show("请填写名称，且内容不得少于 50 字", "提示")
  }

  submitting.value = true
  try {
    await styleRefApi.add(form.value)
    dialog.show("样章投喂成功！", "Success")
    showModal.value = false
    fetchStyles()
  } catch (e) {
    dialog.show("保存失败: " + (e.response?.data?.detail || e.message), "Error")
  } finally {
    submitting.value = false
  }
}

const handleDelete = async (id, name) => {
  const confirm = await dialog.confirm(`确定要删除样章《${name}》吗？引用此样章的项目将自动解除关联。`, "删除确认")
  if (confirm) {
    try {
      await styleRefApi.delete(id)
      dialog.show("删除成功", "Success")
      fetchStyles()
    } catch (e) {
      dialog.show("删除失败", "Error")
    }
  }
}

const formatDate = (str) => {
  if(!str) return ''
  return new Date(str).toLocaleDateString()
}

onMounted(() => {
  fetchStyles()
})
</script>

<style scoped>
.style-lib-container {
  height: 100%;
  padding: 20px 40px;
  display: flex;
  flex-direction: column;
  font-family: 'Inter', sans-serif;
}

.lib-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
}

.header-left h2 { font-size: 1.8rem; font-weight: 700; color: #111; margin: 0 0 8px 0; }
.subtitle { color: #666; font-size: 0.95rem; }

.lib-content { flex: 1; overflow-y: auto; }

/* Grid 布局 */
.styles-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 24px;
  padding-bottom: 40px;
}

.style-card {
  background: #fff;
  border-radius: 16px;
  border: 1px solid rgba(0,0,0,0.05);
  box-shadow: 0 4px 12px rgba(0,0,0,0.02);
  display: flex;
  flex-direction: column;
  transition: all 0.2s;
  height: 220px;
}

.style-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 24px rgba(0,0,0,0.06);
  border-color: #E5E7EB;
}

.card-header {
  padding: 16px 20px;
  border-bottom: 1px solid #F3F4F6;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.style-name { font-weight: 700; color: #111; font-size: 1rem; }

.card-body {
  flex: 1;
  padding: 16px 20px;
  overflow: hidden;
}

.preview-text {
  font-size: 0.9rem;
  color: #666;
  line-height: 1.6;
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-footer {
  padding: 12px 20px;
  background: #FAFAFA;
  border-top: 1px solid #F3F4F6;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-radius: 0 0 16px 16px;
}

.date { font-size: 0.75rem; color: #9CA3AF; }

.btn-primary {
  background: #111;
  color: #fff;
  border: none;
  padding: 10px 20px;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s;
}
.btn-primary:hover { background: #333; transform: translateY(-1px); }

.btn-icon { background: transparent; border: none; cursor: pointer; opacity: 0.5; transition: opacity 0.2s; font-size: 1rem; }
.btn-icon:hover { opacity: 1; }
.btn-icon.delete:hover { transform: scale(1.1); }

.btn-text { background: transparent; border: none; color: #2563EB; font-size: 0.85rem; font-weight: 600; cursor: pointer; }
.btn-text:hover { text-decoration: underline; }

/* 弹窗 */
.modal-mask { position: fixed; inset: 0; background: rgba(0,0,0,0.3); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 999; }
.modal-box { background: #fff; border-radius: 20px; box-shadow: 0 20px 60px rgba(0,0,0,0.15); display: flex; flex-direction: column; }
.large-box { width: 800px; height: 80vh; max-height: 800px; }

.modal-header { padding: 20px 24px; border-bottom: 1px solid #eee; display: flex; justify-content: space-between; align-items: center; }
.modal-header h3 { margin: 0; font-size: 1.2rem; }
.close-btn { font-size: 1.5rem; color: #999; cursor: pointer; }

.modal-body { padding: 24px; flex: 1; display: flex; flex-direction: column; gap: 16px; overflow-y: auto; }
.form-item { display: flex; flex-direction: column; gap: 8px; }
.form-item.full-height { flex: 1; display: flex; flex-direction: column; }
.form-item label { font-weight: 600; font-size: 0.9rem; color: #374151; }

.modal-input { padding: 12px; border: 1px solid #E5E7EB; border-radius: 8px; font-size: 1rem; outline: none; transition: border 0.2s; }
.modal-input:focus { border-color: #111; }
.text-area { flex: 1; resize: none; line-height: 1.6; font-family: 'Georgia', serif; }

.modal-footer { padding: 16px 24px; border-top: 1px solid #eee; display: flex; justify-content: flex-end; gap: 12px; background: #FAFAFA; border-radius: 0 0 20px 20px; }
.btn-cancel { padding: 10px 20px; border: 1px solid #ddd; background: #fff; border-radius: 8px; cursor: pointer; }
.btn-confirm { padding: 10px 24px; background: #111; color: #fff; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; }
.btn-confirm:disabled { opacity: 0.6; cursor: not-allowed; }

/* 状态 */
.loading-state, .empty-state { text-align: center; padding-top: 100px; color: #9CA3AF; }
.empty-icon { font-size: 3rem; margin-bottom: 10px; opacity: 0.5; }
.spinner { width: 30px; height: 30px; border: 3px solid #eee; border-top-color: #111; border-radius: 50%; margin: 0 auto 20px; animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
</style>