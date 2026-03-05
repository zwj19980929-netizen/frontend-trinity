<template>
  <div class="settings-page">

    <div class="page-intro">
      <p>在此配置 LLM 模型凭证、Embedding 向量引擎以及您的写作偏好。</p>
    </div>

    <div class="settings-scroll-view">
      <div class="settings-grid">

        <div class="grid-column left-col">

          <div class="panel setting-card">
            <div class="card-header">
              <div class="header-left">
                <div class="icon-box">🔌</div>
                <h3>模型凭证库 (LLM)</h3>
              </div>
              <button class="btn-icon-add" @click="openModal('llm')" title="添加新模型">
                <span>+</span>
              </button>
            </div>

            <div class="card-content">
              <div v-if="credentials.length > 0" class="cred-list">
                <div
                  v-for="cred in credentials"
                  :key="cred.id"
                  class="cred-item"
                  :class="{ active: cred.is_active }"
                >
                  <div class="cred-main">
                    <div class="cred-row-1">
                      <span class="provider-tag">{{ cred.provider }}</span>
                      <strong class="model-name">{{ cred.model_name }}</strong>
                    </div>
                    <div class="cred-row-2">
                      <span v-if="cred.is_active" class="status-dot">● 使用中</span>
                      <span class="url-text">{{ cred.base_url ? shortUrl(cred.base_url) : 'Official' }}</span>
                    </div>
                  </div>

                  <div class="cred-actions">
                    <button v-if="!cred.is_active" class="action-btn activate" title="设为默认" @click="handleActivate('llm', cred.id)">⚡</button>
                    <button class="action-btn edit" title="编辑" @click="openEditModal('llm', cred)">✎</button>
                    <button class="action-btn delete" title="删除" @click="handleDelete('llm', cred.id)">🗑️</button>
                  </div>
                </div>
              </div>

              <div v-else class="empty-state">
                暂无模型凭证，请点击右上角 "+" 添加。
              </div>
            </div>
          </div>

          <div class="panel setting-card">
            <div class="card-header">
              <div class="header-left">
                <div class="icon-box">✍️</div>
                <h3>创作偏好</h3>
              </div>
            </div>
            <div class="card-content">

              <div class="form-row">
                <div class="form-item half">
                  <label>单章字数</label>
                  <div class="input-suffix">
                    <input type="number" v-model="localSettings.targetWordCount" class="input-clean">
                    <span class="suffix">字</span>
                  </div>
                </div>
                <div class="form-item half">
                  <label>预计完结</label>
                  <div class="input-suffix">
                    <input type="number" v-model="localSettings.totalChapters" class="input-clean">
                    <span class="suffix">章</span>
                  </div>
                </div>
              </div>

              <div class="form-item">
                <label>叙事视角</label>
                <div class="pill-group">
                  <div class="pill-option" :class="{ active: localSettings.narrativeView === 'third' }" @click="localSettings.narrativeView = 'third'">第三人称</div>
                  <div class="pill-option" :class="{ active: localSettings.narrativeView === 'first' }" @click="localSettings.narrativeView = 'first'">第一人称</div>
                </div>
              </div>

              <div class="switch-item">
                <div class="switch-label"><span>自动保存</span></div>
                <label class="toggle-switch"><input type="checkbox" v-model="localSettings.autoSave"><span class="slider"></span></label>
              </div>

              <div class="save-area">
                 <button class="btn-soft full-width" @click="savePreferences">
                   同步偏好设置
                 </button>
              </div>

            </div>
          </div>

        </div>

        <div class="grid-column right-col">

          <div class="panel setting-card">
            <div class="card-header">
              <div class="header-left">
                <div class="icon-box">🧠</div>
                <h3>智能矩阵 (AI Matrix)</h3>
              </div>
            </div>
            <div class="card-content">
              <div class="info-tip" v-if="credentials.length === 0">
                ⚠️ 请先在左侧添加模型凭证。
              </div>

              <div class="matrix-form">
                <div class="form-item">
                  <label>架构师模型 (Architect)</label>
                  <div class="desc-text">负责世界观、大纲规划、逻辑审阅</div>
                  <SelectMenu
                    v-model="localSettings.architect_model_id"
                    :options="availableCredOptions"
                    placeholder="选择模型凭证..."
                  />
                </div>

                <div class="form-item">
                  <label>金牌写手模型 (Writer)</label>
                  <div class="desc-text">负责正文撰写、扩写、润色</div>
                  <SelectMenu
                    v-model="localSettings.writer_model_id"
                    :options="availableCredOptions"
                    placeholder="选择模型凭证..."
                  />
                </div>

                <div class="form-item">
                  <label>作者画像分析模型 (Profiler)</label>
                  <div class="desc-text">负责提取作家文风、生成模仿例章</div>
                  <SelectMenu
                    v-model="localSettings.author_model_id"
                    :options="availableCredOptions"
                    placeholder="选择模型凭证..."
                  />
                </div>

                <div class="form-item">
                  <div class="range-header">
                    <label>创意度 (Temperature): {{ localSettings.temperature }}</label>
                  </div>
                  <input
                    type="range"
                    v-model="localSettings.temperature"
                    min="0" max="1.5" step="0.1"
                    class="styled-range"
                    :style="{ '--p': (localSettings.temperature / 1.5) * 100 + '%' }"
                  >
                  <div class="range-labels"><span>严谨</span><span>狂野</span></div>
                </div>
              </div>

              <div class="save-area">
                 <button class="btn-primary full-width" @click="savePreferences">
                   保存矩阵配置
                 </button>
              </div>
            </div>
          </div>

          <div class="panel setting-card">
            <div class="card-header">
              <div class="header-left">
                <div class="icon-box">💾</div>
                <h3>记忆引擎 (RAG)</h3>
              </div>
              <button class="btn-icon-add" @click="openModal('rag')" title="添加新RAG配置">
                <span>+</span>
              </button>
            </div>

            <div class="card-content">

              <div v-if="ragConfigs.length > 0" class="cred-list">
                 <div
                  v-for="rc in ragConfigs"
                  :key="rc.id"
                  class="cred-item"
                  :class="{ active: rc.is_active }"
                >
                  <div class="cred-main">
                    <div class="cred-row-1">
                      <strong class="model-name">{{ rc.name }}</strong>
                      <span class="provider-tag rag-tag" :class="rc.mode">{{ rc.mode === 'online' ? rc.provider : 'LOCAL' }}</span>
                    </div>
                    <div class="cred-row-2">
                      <span v-if="rc.is_active" class="status-dot">● 活跃</span>
                      <span class="url-text">{{ rc.mode === 'online' ? rc.online_model_name : rc.local_model_path }}</span>
                    </div>
                  </div>

                  <div class="cred-actions">
                    <button v-if="!rc.is_active" class="action-btn activate" title="切换使用" @click="handleActivate('rag', rc.id)">⚡</button>
                    <button class="action-btn edit" title="编辑" @click="openEditModal('rag', rc)">✎</button>
                    <button class="action-btn delete" title="删除" @click="handleDelete('rag', rc.id)">🗑️</button>
                  </div>
                </div>
              </div>

              <div v-else class="empty-state">
                暂无 RAG 配置，请点击右上角 "+" 添加。
              </div>

            </div>
          </div>

        </div>

      </div>
    </div>

    <div v-if="showModal" class="modal-mask">
      <div class="modal-box">
        <div class="modal-header">
          <h3>
            {{ isEditing ? '编辑' : '添加' }}
            {{ modalType === 'llm' ? '模型凭证' : 'RAG 配置' }}
          </h3>
          <span class="close-btn" @click="showModal = false">×</span>
        </div>

        <div class="modal-body">

          <div v-if="modalType === 'llm'" class="fade-in-section">
            <div class="form-row compact">
              <div class="form-item half">
                <label>厂商</label>
                <SelectMenu v-model="llmForm.provider" :options="providerOptions" placeholder="厂商" @update:modelValue="onProviderChange" />
              </div>
              <div class="form-item half">
                <label>模型名</label>
                <input v-model="llmForm.model_name" class="input-clean" placeholder="e.g. gpt-4">
              </div>
            </div>

            <div class="form-item">
              <label>API Key</label>
              <input v-model="llmForm.api_key" type="password" class="input-clean" :placeholder="isEditing ? '****** (保持不变)' : 'sk-...'">
            </div>

            <div class="form-item" v-if="llmForm.provider === 'wenxin'">
              <label>Secret Key</label>
              <input v-model="llmForm.secret_key" type="password" class="input-clean" :placeholder="isEditing ? '****** (保持不变)' : ''">
            </div>

            <div class="form-item">
              <label>Base URL (可选)</label>
              <input v-model="llmForm.base_url" class="input-clean" placeholder="e.g. https://api.deepseek.com/v1">
            </div>
          </div>

          <div v-if="modalType === 'rag'" class="fade-in-section">
             <div class="form-item">
               <label>配置别名 (Alias)</label>
               <input v-model="ragForm.name" class="input-clean" placeholder="e.g. 本地快速模式">
             </div>

             <div class="form-item">
                <label>运行模式</label>
                <div class="pill-group">
                  <div class="pill-option" :class="{ active: ragForm.mode === 'local' }" @click="ragForm.mode = 'local'">🖥️ 本地模型</div>
                  <div class="pill-option" :class="{ active: ragForm.mode === 'online' }" @click="ragForm.mode = 'online'">☁️ 在线 API</div>
                </div>
              </div>

              <div v-if="ragForm.mode === 'local'" class="fade-in-section">
                <div class="form-item">
                  <label>模型路径 / HuggingFace ID</label>
                  <input v-model="ragForm.local_model_path" class="input-clean" placeholder="shibing624/text2vec-base-chinese">
                  <div class="desc-text">支持绝对路径，例如 D:/models/m3e-base</div>
                </div>
              </div>

              <div v-if="ragForm.mode === 'online'" class="fade-in-section">
                <div class="form-row compact">
                   <div class="form-item half">
                      <label>服务商</label>
                      <SelectMenu
                        v-model="ragForm.provider"
                        :options="[{label:'OpenAI', value:'openai'}, {label:'DeepSeek', value:'deepseek'}, {label:'Custom', value:'custom'}]"
                      />
                   </div>
                   <div class="form-item half">
                      <label>Model Name</label>
                      <input v-model="ragForm.online_model_name" class="input-clean" placeholder="text-embedding-3-small">
                   </div>
                </div>

                <div class="form-item">
                  <label>API Key</label>
                  <input v-model="ragForm.api_key" type="password" class="input-clean" :placeholder="isEditing ? '******' : 'sk-...'">
                </div>
                <div class="form-item">
                  <label>Base URL</label>
                  <input v-model="ragForm.base_url" class="input-clean" placeholder="https://api.openai.com/v1">
                </div>
              </div>
          </div>

        </div>

        <div class="modal-footer">
          <button class="btn-soft" @click="handleTestConnection" :disabled="testing">
            {{ testing ? '连接中...' : '📡 测试连接' }}
          </button>

          <div class="footer-right">
            <button class="btn-text" @click="showModal = false">取消</button>
            <button class="btn-primary" @click="handleSubmit" :disabled="!isEditing && !testPassed">
              {{ isEditing ? '更新配置' : '确认添加' }}
            </button>
          </div>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, onMounted, reactive, computed } from 'vue'
import { useProjectStore } from '@/stores/project'
import { settingsApi } from '@/api'
import { useDialogStore } from '@/stores/dialog'
import SelectMenu from '@/components/SelectMenu.vue'

const store = useProjectStore()
const dialog = useDialogStore()

// 数据源
const credentials = ref([])
const ragConfigs = ref([])

// 模态框状态
const showModal = ref(false)
const modalType = ref('llm') // 'llm' or 'rag'
const isEditing = ref(false)
const editId = ref(null)

const testing = ref(false)
const testPassed = ref(false)

// 偏好设置
const localSettings = ref({
  architect_model_id: null,
  writer_model_id: null,
  author_model_id: null, // 🔥 新增
  temperature: 0.8,
  contextWindow: 10,
  targetWordCount: 2000,
  totalChapters: 20,
  narrativeView: 'third',
  autoSave: true
})

// 表单数据
const llmForm = reactive({
  provider: 'deepseek',
  model_name: 'deepseek-chat',
  api_key: '',
  secret_key: '',
  base_url: 'https://api.deepseek.com/v1'
})

const ragForm = reactive({
  name: '默认配置',
  mode: 'local',
  provider: 'openai',
  api_key: '',
  base_url: '',
  online_model_name: 'text-embedding-3-small',
  local_model_path: 'shibing624/text2vec-base-chinese'
})

const providerOptions = [
  { label: 'DeepSeek', value: 'deepseek' },
  { label: 'OpenAI', value: 'openai' },
  { label: 'Tongyi (阿里)', value: 'tongyi' },
  { label: 'Gemini', value: 'gemini' },
  { label: '文心一言', value: 'wenxin' }
]

const availableCredOptions = computed(() => {
  return credentials.value.map(c => ({
    label: `${c.model_name} (${c.provider})`,
    value: c.id,
    desc: c.base_url ? 'Custom URL' : 'Official'
  }))
})

const shortUrl = (url) => {
  if (!url) return ''
  try { return new URL(url).hostname } catch (e) { return 'custom' }
}

const fetchData = async () => {
  try {
    // 1. 获取 LLM 凭证
    const credRes = await settingsApi.getCredentials()
    credentials.value = credRes.data

    // 2. 获取 RAG 配置列表
    try {
      const ragRes = await settingsApi.getRagConfigs()
      ragConfigs.value = ragRes.data
    } catch(e) {}

    // 3. 获取偏好
    try {
      const prefRes = await settingsApi.getPreferences()
      if (prefRes.data && Object.keys(prefRes.data).length > 0) {
        const s = prefRes.data
        localSettings.value = {
          architect_model_id: s.architect_model_id,
          writer_model_id: s.writer_model_id,
          author_model_id: s.author_model_id, // 🔥 新增读取
          temperature: s.temperature,
          contextWindow: s.context_window,
          targetWordCount: s.target_word_count,
          totalChapters: s.total_chapters || 20,
          narrativeView: s.narrative_view,
          autoSave: s.auto_save
        }
        store.updateSettings(localSettings.value)
      }
    } catch(e) { }

  } catch (e) { console.error(e) }
}

const openModal = (type) => {
  modalType.value = type
  isEditing.value = false
  editId.value = null
  testPassed.value = false

  if (type === 'llm') {
    llmForm.provider = 'deepseek'
    llmForm.model_name = 'deepseek-chat'
    llmForm.base_url = 'https://api.deepseek.com/v1'
    llmForm.api_key = ''
    llmForm.secret_key = ''
  } else {
    ragForm.name = '新 RAG 配置'
    ragForm.mode = 'local'
    ragForm.local_model_path = 'shibing624/text2vec-base-chinese'
    ragForm.provider = 'openai'
    ragForm.api_key = ''
    ragForm.base_url = ''
    ragForm.online_model_name = 'text-embedding-3-small'
  }

  showModal.value = true
}

const openEditModal = (type, item) => {
  modalType.value = type
  isEditing.value = true
  editId.value = item.id
  testPassed.value = true // 编辑时默认认为是好的，不需要强制测试

  if (type === 'llm') {
    llmForm.provider = item.provider
    llmForm.model_name = item.model_name
    llmForm.base_url = item.base_url || ''
    llmForm.api_key = '' // 不回显
    llmForm.secret_key = ''
  } else {
    ragForm.name = item.name
    ragForm.mode = item.mode
    ragForm.local_model_path = item.local_model_path
    ragForm.provider = item.provider
    ragForm.online_model_name = item.online_model_name
    ragForm.base_url = item.base_url || ''
    ragForm.api_key = item.api_key // 这里为了方便回显了，如果不想要回显可以清空
  }

  showModal.value = true
}

const onProviderChange = (val) => {
  if (isEditing.value) return
  testPassed.value = false
  if (val === 'deepseek') {
    llmForm.base_url = 'https://api.deepseek.com/v1'
    llmForm.model_name = 'deepseek-chat'
  } else if (val === 'openai') {
    llmForm.base_url = 'https://api.openai.com/v1'
    llmForm.model_name = 'gpt-4o'
  } else {
    llmForm.base_url = ''
    llmForm.model_name = ''
  }
}

const handleTestConnection = async () => {
    testing.value = true
    try {
        if (modalType.value === 'llm') {
             if (!llmForm.api_key) throw new Error("请填写 API Key")
             await settingsApi.testConnection({ ...llmForm })
        } else {
             // RAG 测试
             if (ragForm.mode === 'online' && !ragForm.api_key) throw new Error("在线模式请填写 API Key")
             await settingsApi.testRagConnection({ ...ragForm })
        }
        testPassed.value = true
        dialog.show("✅ 连接测试成功！", "通过")
    } catch (e) {
        testPassed.value = false
        dialog.show("❌ 连接失败: " + (e.response?.data?.detail || e.message), "测试失败")
    } finally {
        testing.value = false
    }
}


const handleSubmit = async () => {
  try {
    if (modalType.value === 'llm') {
        if (isEditing.value) {
          await settingsApi.updateCredential(editId.value, { ...llmForm })
        } else {
          await settingsApi.saveCredential({ ...llmForm })
        }
    } else {
        // RAG Submit
        if (isEditing.value) {
           await settingsApi.updateRagConfig(editId.value, { ...ragForm })
        } else {
           await settingsApi.createRagConfig({ ...ragForm })
        }
    }

    dialog.show("配置已保存！", "成功")
    showModal.value = false
    fetchData()
  } catch (e) {
    dialog.show("操作失败: " + (e.response?.data?.detail || e.message), "错误")
  }
}

const handleDelete = async (type, id) => {
  const isConfirmed = await dialog.confirm('确定要删除此配置吗？', '删除确认')
  if(!isConfirmed) return
  try {
    if (type === 'llm') {
       await settingsApi.deleteCredential(id)
    } else {
       await settingsApi.deleteRagConfig(id)
    }
    fetchData()
  } catch(e) { dialog.show("删除失败", "错误") }
}

const handleActivate = async (type, id) => {
  try {
    if (type === 'llm') {
        await settingsApi.activateCredential(id)
    } else {
        await settingsApi.activateRagConfig(id)
    }
    fetchData()
  } catch(e) { dialog.show("切换失败", "错误") }
}

const savePreferences = async () => {
  try {
    const payload = {
      architect_model_id: localSettings.value.architect_model_id,
      writer_model_id: localSettings.value.writer_model_id,
      author_model_id: localSettings.value.author_model_id, // 🔥 发送新增字段
      temperature: localSettings.value.temperature,
      context_window: localSettings.value.contextWindow,
      target_word_count: localSettings.value.targetWordCount,
      total_chapters: localSettings.value.totalChapters,
      narrative_view: localSettings.value.narrativeView,
      auto_save: localSettings.value.autoSave
    }
    await settingsApi.savePreferences(payload)
    store.updateSettings(localSettings.value)
    dialog.show("偏好设置已同步", "成功")
  } catch (e) {
    dialog.show("保存失败", "系统错误")
  }
}

onMounted(() => {
  fetchData()
})
</script>

<style scoped>
.settings-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 0 10px; /* 留一点边距 */
}

.page-intro {
  margin-bottom: 20px;
  color: #666;
  font-size: 0.9rem;
}

.settings-scroll-view {
  flex: 1;
  overflow-y: auto;
  padding-right: 6px;
  padding-bottom: 60px;
}
.settings-scroll-view::-webkit-scrollbar { width: 6px; }
.settings-scroll-view::-webkit-scrollbar-thumb { background: #E5E7EB; border-radius: 4px; }

/* Grid 布局 */
.settings-grid {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 24px;
  align-items: start;
}

.grid-column {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

/* 卡片 */
.setting-card { background: rgba(255,255,255,0.6); border: none; border-radius: 16px; box-shadow: 0 4px 20px rgba(0,0,0,0.02); display: flex; flex-direction: column; }
.card-header { padding: 16px 20px; border-bottom: 1px solid rgba(0,0,0,0.03); display: flex; justify-content: space-between; align-items: center; }
.header-left { display: flex; align-items: center; gap: 10px; }
.icon-box { font-size: 1.2rem; }
.card-header h3 { font-size: 1rem; font-weight: 600; color: #111; margin: 0; }
.card-content { padding: 20px; display: flex; flex-direction: column; gap: 20px; }

/* 列表 */
.cred-list { display: flex; flex-direction: column; gap: 10px; }
.cred-item { background: #fff; border: 1px solid rgba(0,0,0,0.05); border-radius: 10px; padding: 12px 16px; display: flex; justify-content: space-between; align-items: center; transition: all 0.2s; }
.cred-item:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
.cred-item.active { border-color: #10B981; background: #F0FDF4; }

.cred-main { display: flex; flex-direction: column; gap: 4px; }
.cred-row-1 { display: flex; align-items: center; gap: 8px; }
.provider-tag { font-size: 0.65rem; background: #111; color: #fff; padding: 2px 6px; border-radius: 4px; font-weight: 600; text-transform: uppercase; }
.rag-tag.online { background: #2563EB; }
.rag-tag.local { background: #9333EA; }

.model-name { font-size: 0.9rem; font-weight: 600; color: #333; }
.cred-row-2 { display: flex; align-items: center; gap: 8px; font-size: 0.75rem; color: #666; }
.status-dot { color: #10B981; font-weight: 600; }

.cred-actions { display: flex; gap: 8px; opacity: 0; transition: opacity 0.2s; }
.cred-item:hover .cred-actions { opacity: 1; }

.action-btn { width: 28px; height: 28px; border-radius: 6px; border: 1px solid rgba(0,0,0,0.1); background: #fff; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 0.85rem; transition: all 0.2s; }
.action-btn:hover { background: #f5f5f5; transform: scale(1.1); }
.action-btn.delete:hover { background: #FEF2F2; color: #EF4444; border-color: #FECACA; }
.action-btn.activate:hover { background: #F0FDF4; color: #10B981; border-color: #BBF7D0; }

.btn-icon-add { width: 32px; height: 32px; border-radius: 8px; background: #111; color: #fff; border: none; font-size: 1.2rem; cursor: pointer; display: flex; align-items: center; justify-content: center; line-height: 1; transition: all 0.2s; }
.btn-icon-add:hover { background: #333; transform: scale(1.05); }

.empty-state { text-align: center; color: #999; padding: 20px; font-size: 0.9rem; border: 1px dashed #E5E7EB; border-radius: 8px; }

/* 表单组件 */
.form-row { display: flex; gap: 12px; }
.form-row.compact { margin-bottom: 8px; }
.half { flex: 1; }
.form-item { display: flex; flex-direction: column; gap: 6px; margin-bottom: 10px; }
.form-item label { font-size: 0.8rem; font-weight: 600; color: #555; }
.desc-text { font-size: 0.75rem; color: #888; margin-top: -2px; }
.info-tip { background: #FEF3C7; color: #92400E; padding: 10px; border-radius: 8px; font-size: 0.85rem; margin-bottom: 10px; }

.save-area { margin-top: 10px; }

/* Modal */
.modal-mask { position: fixed; inset: 0; background: rgba(0,0,0,0.3); backdrop-filter: blur(4px); z-index: 999; display: flex; align-items: center; justify-content: center; }
.modal-box { background: #fff; border-radius: 16px; width: 450px; box-shadow: 0 20px 60px rgba(0,0,0,0.15); overflow: hidden; display: flex; flex-direction: column; }
.modal-header { padding: 16px 20px; border-bottom: 1px solid #F3F4F6; display: flex; justify-content: space-between; align-items: center; background: #FAFAFA; }
.modal-header h3 { margin: 0; font-size: 1rem; font-weight: 700; }
.close-btn { cursor: pointer; font-size: 1.2rem; color: #999; line-height: 1; }
.close-btn:hover { color: #333; }
.modal-body { padding: 20px; }
.modal-footer { padding: 16px 20px; background: #FAFAFA; border-top: 1px solid #F3F4F6; display: flex; justify-content: space-between; align-items: center; }
.footer-right { display: flex; gap: 10px; }

/* Inputs & Buttons */
.input-clean { border: 1px solid transparent; background: rgba(255, 255, 255, 0.5); border-radius: 10px; padding: 8px 12px; outline: none; transition: all 0.2s; width: 100%; box-shadow: inset 0 1px 2px rgba(0,0,0,0.03); font-size: 0.9rem; }
.input-clean:focus { background: #fff; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
.modal-body .input-clean { background: #F3F4F6; }
.modal-body .input-clean:focus { background: #FFF; }

.btn-soft { padding: 8px 16px; border: 1px solid rgba(0,0,0,0.1); background: #fff; border-radius: 8px; cursor: pointer; font-weight: 600; color: #333; transition: all 0.2s; font-size: 0.85rem; }
.btn-soft:hover:not(:disabled) { background: #f3f3f3; transform: translateY(-1px); }
.btn-soft:disabled { opacity: 0.6; cursor: not-allowed; }

.btn-text { padding: 8px 16px; background: transparent; border: none; cursor: pointer; color: #666; font-size: 0.85rem; font-weight: 500; }
.btn-text:hover { color: #333; }

.btn-primary { background: #111; color: #fff; padding: 8px 20px; border-radius: 10px; border: none; cursor: pointer; font-weight: 600; transition: transform 0.2s; font-size: 0.9rem; }
.btn-primary:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(0,0,0,0.15); }
.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; background: #666; }
.full-width { width: 100%; }

/* Range & Switch */
.range-header { display: flex; justify-content: space-between; margin-bottom: 6px; }
.styled-range { --p: 50%; -webkit-appearance: none; width: 100%; height: 6px; border-radius: 3px; background: #E4E4E7; outline: none; background-image: linear-gradient(#333, #333); background-size: var(--p, 50%) 100%; background-repeat: no-repeat; }
.styled-range::-webkit-slider-thumb { -webkit-appearance: none; width: 16px; height: 16px; border-radius: 50%; background: #fff; border: 2px solid #333; cursor: pointer; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
.range-labels { display: flex; justify-content: space-between; font-size: 0.75rem; color: #999; margin-top: 4px; }
.switch-item { display: flex; justify-content: space-between; align-items: center; height: 42px; }
.switch-label span { font-weight: 600; font-size: 0.85rem; }
.toggle-switch { position: relative; width: 40px; height: 22px; }
.toggle-switch input { opacity: 0; width: 0; height: 0; }
.slider { position: absolute; inset: 0; background: #E4E4E7; border-radius: 34px; transition: .3s; cursor: pointer; }
.slider:before { position: absolute; content: ""; height: 16px; width: 16px; left: 3px; bottom: 3px; background: white; border-radius: 50%; transition: .3s; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
input:checked + .slider { background: #111; }
input:checked + .slider:before { transform: translateX(18px); }
.input-suffix { position: relative; display: flex; align-items: center; }
.input-suffix input { padding-right: 40px; }
.input-suffix .suffix { position: absolute; right: 12px; font-size: 0.8rem; color: #999; pointer-events: none; }
.pill-group { display: flex; background: rgba(0,0,0,0.05); padding: 4px; border-radius: 10px; }
.pill-option { flex: 1; text-align: center; padding: 8px; font-size: 0.85rem; font-weight: 500; cursor: pointer; border-radius: 8px; color: #666; transition: all 0.2s; }
.pill-option.active { background: #fff; color: #000; box-shadow: 0 2px 4px rgba(0,0,0,0.05); font-weight: 600; }

.fade-in-section { animation: fadeIn 0.3s ease-out; }
@keyframes fadeIn { from { opacity: 0; transform: translateY(-5px); } to { opacity: 1; transform: translateY(0); } }
</style>