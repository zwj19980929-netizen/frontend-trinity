<template>
  <div class="wiki-container">
    <div class="wiki-header-row">
      <h2 class="section-title">世界观与大纲设定 (World & Arc)</h2>

      <div class="wiki-tabs">
        <div
          class="tab-item"
          :class="{ active: currentTab === 'characters' }"
          @click="currentTab = 'characters'"
        >
          👥 角色档案
        </div>
        <div
          class="tab-item"
          :class="{ active: currentTab === 'global_arc' }"
          @click="currentTab = 'global_arc'"
        >
          🌍 宏观大纲
        </div>
        <div
          class="tab-item"
          :class="{ active: currentTab === 'chapter_outlines' }"
          @click="currentTab = 'chapter_outlines'"
        >
          📑 分章细纲
        </div>
      </div>

      <div class="header-right-area">
        <button v-if="currentTab === 'characters'" class="btn-add" @click="openAddModal">+ 添加角色</button>
      </div>
    </div>

    <div v-if="loading" class="state-box">
      <div class="spinner"></div>
      <p>正在读取神经网络数据...</p>
    </div>

    <div v-else-if="currentTab === 'characters'" class="tab-content">
      <div v-if="characters.length === 0" class="state-box">
        <p class="empty-text">暂无角色数据</p>
        <p class="sub-text">请等待初始化完成，或手动添加角色。</p>
      </div>

      <div v-else class="character-grid">
        <div v-for="(char, index) in characters" :key="index" class="char-card panel" @click="openEditModal(char)">
          <div class="card-top">
            <div class="char-avatar-box" :class="getRoleClass(char.role)">{{ char.name ? char.name[0] : '?' }}</div>
            <div class="char-meta">
              <div class="name-row">
                <h3>{{ char.name }}</h3>
                <span class="role-badge" :class="getRoleClass(char.role)">{{ char.role || '配角' }}</span>
              </div>
              <span class="tag">{{ char.archetype }}</span>
            </div>
          </div>

          <div class="status-bar-wrapper">
            <div class="status-label">
              <span>Core Drive</span>
              <span>Active</span>
            </div>
            <div class="progress-bg">
              <div class="progress-fill" style="width: 100%; background: #10b981;"></div>
            </div>
          </div>

          <div class="vector-box" v-if="char.vector">
             <div class="v-row"><strong>🎯 目标:</strong> {{ char.vector.target }}</div>
             <div class="v-row"><strong>😨 恐惧:</strong> {{ char.vector.fear }}</div>
          </div>

          <div class="desc-area">
            <p class="desc-label">当前状态 (点击编辑):</p>
            <p class="desc">
              {{ char.current_status || (char.status_effects || []).join(', ') || '正常' }}
            </p>
          </div>
        </div>
      </div>
    </div>

    <div v-else-if="currentTab === 'global_arc'" class="tab-content fade-in">
      <div v-if="!globalArc.hook" class="state-box">
        <p class="empty-text">暂无宏观大纲</p>
        <p class="sub-text">AI 尚未生成全局故事弧光。</p>
      </div>
      <div v-else class="arc-container">
        <div class="arc-card panel hook">
          <div class="arc-label">🟢 起 (The Hook)</div>
          <div class="arc-text">{{ globalArc.hook }}</div>
        </div>
        <div class="arc-connector">⬇</div>
        <div class="arc-card panel journey">
          <div class="arc-label">🔵 承 (The Journey)</div>
          <div class="arc-text">{{ globalArc.journey }}</div>
        </div>
        <div class="arc-connector">⬇</div>
        <div class="arc-card panel climax">
          <div class="arc-label">🔴 转 (The Climax)</div>
          <div class="arc-text">{{ globalArc.climax }}</div>
        </div>
        <div class="arc-connector">⬇</div>
        <div class="arc-card panel resolution">
          <div class="arc-label">🟣 合 (The Resolution)</div>
          <div class="arc-text">{{ globalArc.resolution }}</div>
        </div>
      </div>
    </div>

    <div v-else-if="currentTab === 'chapter_outlines'" class="tab-content fade-in">
      <div v-if="chapterOutlines.length === 0" class="state-box">
        <p class="empty-text">暂无细纲</p>
        <p class="sub-text">请在仪表盘启动生成，AI 会自动规划后续章节。</p>
      </div>
      <div v-else class="timeline-list">
        <div v-for="chap in chapterOutlines" :key="chap.chapter_num" class="outline-item panel">
          <div class="outline-header">
            <span class="chap-badge">Chapter {{ chap.chapter_num }}</span>
            <h3 class="chap-title">{{ chap.title }}</h3>
          </div>
          <div class="outline-body">
            <div class="info-row">
              <span class="icon">🎬</span>
              <span class="visual-key">{{ chap.visual_key }}</span>
            </div>
            <div class="info-row plot">
              <span class="icon">📝</span>
              <p>{{ chap.plot_point }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showModal" class="modal-mask">
      <div class="modal-box">
        <h3>{{ isEditing ? '编辑角色档案' : '添加新角色' }}</h3>

        <div class="split-row">
          <input v-model="form.name" placeholder="角色姓名" class="modal-input" :disabled="isEditing" title="姓名是唯一ID，暂不支持修改">
          <select v-model="form.role" class="modal-input input-clean" style="width: 100px;">
            <option value="主角">主角</option>
            <option value="反派">反派</option>
            <option value="配角">配角</option>
            <option value="路人">路人</option>
          </select>
        </div>

        <input v-model="form.archetype" placeholder="角色原型 (如: 疯狂科学家)" class="modal-input">

        <div class="split-row">
          <input v-model="form.target" placeholder="核心欲望" class="modal-input half">
          <input v-model="form.fear" placeholder="核心恐惧" class="modal-input half">
        </div>

        <textarea v-model="form.desc" placeholder="简短描述与当前状态..." rows="3" class="modal-input"></textarea>

        <div class="modal-actions">
          <button @click="showModal = false" class="btn-cancel">取消</button>
          <button @click="handleSubmit" class="btn-confirm">{{ isEditing ? '保存修改' : '确认添加' }}</button>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useProjectStore } from '@/stores/project'
import { projectApi } from '@/api'
import { useDialogStore } from '@/stores/dialog'

const store = useProjectStore()
const dialog = useDialogStore()

// 数据源
const characters = ref([])
const globalArc = ref({})
const chapterOutlines = ref([])

const loading = ref(false)
const currentTab = ref('characters') // 'characters' | 'global_arc' | 'chapter_outlines'

// 表单逻辑
const showModal = ref(false)
const isEditing = ref(false)
const form = ref({ name: '', role: '配角', archetype: '', desc: '', target: '', fear: '' })

// 辅助样式
const getRoleClass = (role) => {
  if (role === '主角') return 'role-main'
  if (role === '反派') return 'role-villain'
  return 'role-sub'
}

const fetchDetails = async () => {
  if (!store.projectId) return
  loading.value = true
  try {
    const res = await projectApi.getDetails(store.projectId)
    // 1. 角色
    if (res.data.world_context && res.data.world_context.characters) {
      characters.value = res.data.world_context.characters
    }
    // 2. 宏观大纲
    if (res.data.global_arc) {
      globalArc.value = res.data.global_arc
    }
    // 3. 分章细纲
    if (res.data.chapter_outlines) {
      chapterOutlines.value = res.data.chapter_outlines
    }
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

const openAddModal = () => {
  isEditing.value = false
  form.value = { name: '', role: '配角', archetype: '', desc: '', target: '', fear: '' }
  showModal.value = true
}

const openEditModal = (char) => {
  isEditing.value = true
  form.value = {
    name: char.name,
    role: char.role || '配角',
    archetype: char.archetype,
    desc: char.current_status,
    target: char.vector?.target || '',
    fear: char.vector?.fear || ''
  }
  showModal.value = true
}

const handleSubmit = async () => {
  if(!form.value.name) return

  try {
    if (isEditing.value) {
      await projectApi.updateCharacter({
        project_id: store.projectId,
        character_name: form.value.name,
        role: form.value.role,
        archetype: form.value.archetype,
        desc: form.value.desc,
        target: form.value.target,
        fear: form.value.fear
      })
      dialog.show("角色档案更新成功", "Success")
    } else {
      await projectApi.addCharacter({
        project_id: store.projectId,
        name: form.value.name,
        role: form.value.role,
        archetype: form.value.archetype,
        desc: form.value.desc,
        target: form.value.target,
        fear: form.value.fear
      })
      dialog.show("新角色已注册", "Success")
    }

    showModal.value = false
    fetchDetails()
  } catch(e) {
    dialog.show("操作失败: " + (e.response?.data?.detail || e.message), "Error")
  }
}

onMounted(() => {
  fetchDetails()
})
</script>

<style scoped>
/* 容器 */
.wiki-container { padding: 10px 4px 40px 4px; height: 100%; overflow-y: auto; display: flex; flex-direction: column; }

/* 顶部导航栏 - 🔥 核心修改：使用相对定位 */
.wiki-header-row {
  margin-bottom: 24px;
  display: flex;
  justify-content: space-between; /* 此时这行代码只负责标题和右侧按钮的分布 */
  align-items: center;
  border-bottom: 1px solid rgba(0,0,0,0.05);
  padding-bottom: 12px;
  position: relative; /* 关键：给 Tab 的绝对定位提供锚点 */
  height: 50px; /* 固定高度，防止 Tab 浮动后塌陷 */
}

.section-title { font-size: 1.2rem; font-weight: 700; color: var(--text-main); margin: 0; z-index: 2; }

/* 🔥 核心修改：Tab 绝对居中 */
.wiki-tabs {
  display: flex;
  background: rgba(0,0,0,0.03);
  padding: 4px;
  border-radius: 10px;
  gap: 4px;

  position: absolute; /* 绝对定位 */
  left: 50%;          /* 起点在 50% */
  transform: translateX(-50%); /* 向左回退自身宽度的 50%，实现完美居中 */
  z-index: 1;
}

.tab-item {
  padding: 6px 16px;
  border-radius: 8px;
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--text-sub);
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
}
.tab-item:hover { background: rgba(255,255,255,0.5); color: #000; }
.tab-item.active { background: #fff; color: #000; font-weight: 600; box-shadow: 0 2px 6px rgba(0,0,0,0.05); }

/* 右侧区域占位 */
.header-right-area {
  min-width: 100px;
  display: flex;
  justify-content: flex-end;
  z-index: 2;
}

.btn-add { background: #000; color: #fff; border: none; padding: 8px 16px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 0.9rem; transition: transform 0.2s; }
.btn-add:hover { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(0,0,0,0.15); }

/* 内容区域 */
.tab-content { flex: 1; }
.fade-in { animation: fadeIn 0.3s ease-out; }
@keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }

/* === 角色卡片样式 (保持原有) === */
.character-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 24px; }
.char-card { padding: 24px; display: flex; flex-direction: column; gap: 16px; transition: transform 0.2s; cursor: pointer; }
.char-card:hover { transform: translateY(-4px); border-color: #000; }
.card-top { display: flex; gap: 16px; align-items: center; }
.char-avatar-box { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 1.2rem; color: #fff; }
.role-main { background: #E11D48; }
.role-villain { background: #7C3AED; }
.role-sub { background: #111; }
.char-meta { flex: 1; }
.name-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
.char-meta h3 { margin: 0; font-size: 1.1rem; color: var(--text-main); }
.role-badge { font-size: 0.65rem; padding: 2px 6px; border-radius: 4px; color: #fff; font-weight: 600; }
.tag { font-size: 0.75rem; background: rgba(0,0,0,0.05); padding: 2px 8px; border-radius: 4px; color: var(--text-sub); }
.status-bar-wrapper { display: flex; flex-direction: column; gap: 4px; }
.status-label { display: flex; justify-content: space-between; font-size: 0.75rem; color: var(--text-sub); font-weight: 600; }
.progress-bg { width: 100%; height: 6px; background: rgba(0,0,0,0.05); border-radius: 3px; overflow: hidden; }
.progress-fill { height: 100%; border-radius: 3px; transition: width 0.5s ease; }
.vector-box { background: rgba(0,0,0,0.03); padding: 10px; border-radius: 8px; font-size: 0.8rem; display: flex; flex-direction: column; gap: 4px; }
.v-row { color: var(--text-sub); }
.v-row strong { color: var(--text-main); margin-right: 4px; }
.desc-area { display: flex; flex-direction: column; gap: 4px; }
.desc-label { font-size: 0.7rem; font-weight: 700; color: var(--text-sub); text-transform: uppercase; }
.desc { font-size: 0.9rem; color: var(--text-sub); line-height: 1.5; margin: 0; }

/* === 宏观大纲样式 === */
.arc-container { max-width: 800px; margin: 0 auto; display: flex; flex-direction: column; align-items: center; gap: 10px; }
.arc-card { width: 100%; padding: 24px; border-left: 4px solid #000; position: relative; }
.arc-card.hook { border-color: #10B981; }
.arc-card.journey { border-color: #3B82F6; }
.arc-card.climax { border-color: #EF4444; }
.arc-card.resolution { border-color: #8B5CF6; }
.arc-label { font-size: 0.8rem; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 8px; color: #666; }
.arc-text { font-size: 1rem; line-height: 1.6; color: #333; white-space: pre-wrap; }
.arc-connector { font-size: 1.2rem; color: #ccc; }

/* === 分章细纲样式 === */
.timeline-list { display: flex; flex-direction: column; gap: 16px; max-width: 800px; margin: 0 auto; }
.outline-item { padding: 20px; transition: all 0.2s; }
.outline-item:hover { box-shadow: 0 8px 24px rgba(0,0,0,0.06); transform: translateY(-2px); }
.outline-header { display: flex; align-items: center; gap: 12px; border-bottom: 1px solid #eee; padding-bottom: 12px; margin-bottom: 12px; }
.chap-badge { font-size: 0.75rem; font-weight: 700; background: #000; color: #fff; padding: 4px 8px; border-radius: 6px; }
.chap-title { font-size: 1.1rem; font-weight: 600; margin: 0; color: #111; }
.outline-body { display: flex; flex-direction: column; gap: 10px; }
.info-row { display: flex; gap: 10px; align-items: flex-start; }
.info-row .icon { font-size: 1.1rem; }
.visual-key { font-style: italic; color: #666; background: #F9FAFB; padding: 4px 8px; border-radius: 4px; font-size: 0.9rem; }
.plot p { margin: 0; font-size: 0.95rem; line-height: 1.6; color: #374151; }

/* 通用状态 */
.state-box { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 60px; color: var(--text-sub); gap: 10px; }
.spinner { width: 24px; height: 24px; border: 3px solid rgba(0,0,0,0.1); border-top-color: #000; border-radius: 50%; animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.empty-text { font-size: 1.1rem; font-weight: 600; }
.sub-text { font-size: 0.9rem; opacity: 0.7; }

/* 弹窗 */
.modal-mask { position: fixed; inset: 0; background: rgba(0,0,0,0.2); display: flex; align-items: center; justify-content: center; z-index: 100; backdrop-filter: blur(8px); }
.modal-box { background: #fff; padding: 30px; border-radius: 24px; width: 400px; display: flex; flex-direction: column; gap: 16px; box-shadow: 0 20px 50px rgba(0,0,0,0.1); }
.modal-input { padding: 12px; border: 1px solid #eee; border-radius: 12px; outline: none; background: #F9FAFB; }
.modal-actions { display: flex; gap: 10px; justify-content: flex-end; margin-top: 10px; }
.btn-confirm { background: #000; color: #fff; padding: 10px 24px; border-radius: 12px; border: none; cursor: pointer; font-weight: 600; }
.btn-cancel { background: #f5f5f5; color: #333; padding: 10px 24px; border-radius: 12px; border: none; cursor: pointer; font-weight: 600; }
.split-row { display: flex; gap: 10px; }
.half { flex: 1; }
</style>