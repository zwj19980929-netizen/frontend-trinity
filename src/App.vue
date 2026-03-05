<template>
  <div v-if="isBlankLayout" class="blank-layout">
    <GlobalDialog />
    <router-view />
  </div>

  <div v-else class="app-shell">
    <div class="bg-layer">
      <div class="orb orb-1"></div>
      <div class="orb orb-2"></div>
    </div>

    <GlobalDialog />

    <aside class="sidebar">
      <div class="logo-area">
        <div class="logo-box">AI</div>
        <span class="logo-text">Nexus</span>
      </div>

      <nav class="nav-list">
        <router-link to="/" class="nav-item" active-class="active">
          <span class="icon">▣</span> 仪表盘 (Dashboard)
        </router-link>

        <router-link to="/styles" class="nav-item" active-class="active">
          <span class="icon">📜</span> 样章库 (Styles)
        </router-link>

        <router-link to="/authors" class="nav-item" active-class="active">
          <span class="icon">✒️</span> 作者库 (Authors)
        </router-link>

        <router-link to="/settings" class="nav-item" active-class="active">
          <span class="icon">⚙</span> 系统设置 (Settings)
        </router-link>
      </nav>
    </aside>

    <main class="main-body">
      <header class="top-bar">
        <div class="bar-left">
          <h1 class="page-title">{{ route.meta.title || 'AI Nexus' }}</h1>
        </div>

        <div class="bar-right">
          <button class="icon-btn" @click="store.toggleTheme()" title="切换主题">
            {{ store.isMinimalMode ? '●' : '☁' }}
          </button>

          <div class="user-menu-container" tabindex="0" @blur="showUserMenu = false">
            <div class="user-trigger" @click="showUserMenu = !showUserMenu">
              <img v-if="authStore.user?.avatar" :src="getFullUrl(authStore.user.avatar)" class="avatar-img">
              <div v-else class="avatar-circle">{{ userInitial }}</div>

              <span class="user-name">{{ authStore.user?.nickname || 'User' }}</span>
              <span class="arrow">▼</span>
            </div>

            <transition name="drop-fade">
              <div v-if="showUserMenu" class="dropdown-menu">
                <div class="menu-item" @click="openProfileModal">
                  <span>👤</span> 个人中心
                </div>
                <div class="divider"></div>
                <div class="menu-item logout" @click="handleLogout">
                  <span>⏻</span> 退出登录
                </div>
              </div>
            </transition>
          </div>
        </div>
      </header>

      <div class="content-view">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </div>
    </main>

    <div v-if="showProfileModal" class="modal-mask">
      <div class="modal-box profile-box">
        <div class="modal-header">
          <h3>个人中心</h3>
          <span class="close-btn" @click="showProfileModal = false">×</span>
        </div>

        <div class="modal-tabs">
          <button :class="{active: profileTab==='info'}" @click="profileTab='info'">基本信息</button>
          <button :class="{active: profileTab==='security'}" @click="profileTab='security'">安全设置</button>
        </div>

        <div v-if="profileTab==='info'" class="modal-body">
          <div class="avatar-row">
            <div class="current-avatar">
              <img v-if="previewAvatar" :src="getFullUrl(previewAvatar)" class="big-avatar">
              <img v-else-if="profileForm.avatar" :src="getFullUrl(profileForm.avatar)" class="big-avatar">
              <div v-else class="big-avatar-placeholder">{{ userInitial }}</div>
            </div>
            <button class="btn-outline" @click="showImageSelector = true">更换头像</button>
          </div>

          <div class="form-item">
            <label>昵称</label>
            <input v-model="profileForm.nickname" class="modal-input">
          </div>
          <div class="form-item">
            <label>账号 (不可修改)</label>
            <input v-model="profileForm.username" class="modal-input disabled" disabled>
          </div>

          <button class="btn-confirm full-width" @click="handleUpdateProfile">保存修改</button>
        </div>

        <div v-if="profileTab==='security'" class="modal-body">
          <div class="form-item">
            <label>旧密码</label>
            <input v-model="pwdForm.old_password" type="password" class="modal-input">
          </div>
          <div class="form-item">
            <label>新密码</label>
            <input v-model="pwdForm.new_password" type="password" class="modal-input">
          </div>
          <div class="form-item">
            <label>确认新密码</label>
            <input v-model="pwdForm.confirm_password" type="password" class="modal-input">
          </div>
          <button class="btn-confirm full-width" @click="handleChangePassword">修改密码</button>
        </div>
      </div>
    </div>

    <div v-if="showImageSelector" class="modal-mask" style="z-index: 10000;">
      <div class="modal-box" style="width: 500px;">
        <div class="modal-header">
          <h3>选择图片</h3>
          <span class="close-btn" @click="showImageSelector = false">×</span>
        </div>
        <div class="modal-body no-pad">
          <ImageSelector category="avatar" @confirm="handleAvatarSelected" @cancel="showImageSelector = false" />
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import { useProjectStore } from '@/stores/project'
import { useAuthStore } from '@/stores/auth'
import { useDialogStore } from '@/stores/dialog'
import { authApi } from '@/api'
import GlobalDialog from '@/components/GlobalDialog.vue'
import ImageSelector from '@/components/ImageSelector.vue'

const route = useRoute()
const store = useProjectStore()
const authStore = useAuthStore()
const dialog = useDialogStore()

const isBlankLayout = computed(() => route.meta.layout === 'blank')
const showUserMenu = ref(false)
const showProfileModal = ref(false)
const showImageSelector = ref(false)
const profileTab = ref('info')

// 表单数据
const profileForm = ref({ username: '', nickname: '', avatar: '' })
const previewAvatar = ref('') // 仅用于弹窗内临时预览
const pwdForm = ref({ old_password: '', new_password: '', confirm_password: '' })

const userInitial = computed(() => {
  const name = authStore.user?.nickname || authStore.user?.username || 'U'
  return name[0].toUpperCase()
})

const getFullUrl = (path) => {
  if (!path) return ''
  if (path.startsWith('http')) return path
  // 这里的地址必须和后端运行地址一致
  return `http://127.0.0.1:8000${path}`
}

const handleLogout = async () => {
  const isConfirmed = await dialog.confirm('确定要退出登录吗？', '退出确认')
  if(isConfirmed) {
    store.resetProject()
    authStore.logout()
  }
}

// 打开个人中心
const openProfileModal = () => {
  showUserMenu.value = false
  showProfileModal.value = true
  profileTab.value = 'info'

  // 初始化表单数据
  profileForm.value.username = authStore.user.username || ''
  profileForm.value.nickname = authStore.user.nickname || ''
  profileForm.value.avatar = authStore.user.avatar || ''
  previewAvatar.value = ''

  pwdForm.value = { old_password: '', new_password: '', confirm_password: '' }
}

const handleAvatarSelected = (url) => {
  showImageSelector.value = false
  profileForm.value.avatar = url
  previewAvatar.value = url
}

const handleUpdateProfile = async () => {
  try {
    const payload = {
      nickname: profileForm.value.nickname
    }
    if (profileForm.value.avatar) {
      payload.avatar = profileForm.value.avatar
    }

    const res = await authApi.updateProfile(payload)

    authStore.updateUser({
      nickname: res.data.user_info.nickname,
      avatar: res.data.user_info.avatar
    })

    dialog.show("个人信息已保存", "Success")
    showProfileModal.value = false
  } catch(e) {
    console.error(e)
    dialog.show("更新失败: " + (e.response?.data?.detail || e.message), "Error")
  }
}

const handleChangePassword = async () => {
  if (pwdForm.value.new_password !== pwdForm.value.confirm_password) {
    return dialog.show("两次密码输入不一致", "错误")
  }
  if (!pwdForm.value.old_password) return dialog.show("请输入旧密码", "错误")

  try {
    await authApi.changePassword({
      old_password: pwdForm.value.old_password,
      new_password: pwdForm.value.new_password
    })
    dialog.show("密码修改成功，下次登录请使用新密码", "Success")
    pwdForm.value = { old_password: '', new_password: '', confirm_password: '' }
  } catch(e) {
    dialog.show(e.response?.data?.detail || "修改失败", "Error")
  }
}
</script>

<style scoped>
.blank-layout { width: 100vw; height: 100vh; overflow: hidden; background: #F3F5F9; }
.app-shell { display: flex; width: 100vw; height: 100vh; padding: 20px; gap: 24px; overflow: hidden; position: relative; }
.bg-layer { position: fixed; inset: 0; z-index: -1; background: linear-gradient(135deg, #E2EBF5 0%, #D4DDEE 50%, #E3E4F3 100%); }
.orb { position: absolute; border-radius: 50%; filter: blur(80px); opacity: 0.6; animation: float 20s infinite ease-in-out; }
.orb-1 { width: 600px; height: 600px; background: #C8D5F3; top: -200px; left: -100px; }
.orb-2 { width: 500px; height: 500px; background: #D6D2F5; bottom: -100px; right: -100px; animation-delay: -10s; }
@keyframes float { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(30px, 50px); } }

.sidebar { width: 260px; background: rgba(255, 255, 255, 0.7); backdrop-filter: blur(20px); border: 1px solid rgba(255,255,255,0.6); border-radius: 20px; padding: 24px; display: flex; flex-direction: column; flex-shrink: 0; box-shadow: 0 4px 20px rgba(0,0,0,0.02); }
.logo-area { display: flex; align-items: center; gap: 12px; margin-bottom: 40px; font-weight: 700; font-size: 1.2rem; }
.logo-box { background: #000; color: #fff; width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center; }
.nav-list { display: flex; flex-direction: column; gap: 8px; }
.nav-item { display: flex; align-items: center; gap: 12px; padding: 12px 16px; text-decoration: none; color: #666; border-radius: 12px; font-weight: 500; font-size: 0.95rem; transition: all 0.2s; }
.nav-item:hover { background: rgba(255,255,255,0.5); color: #000; }
.nav-item.active { background: #000; color: #fff; box-shadow: 0 4px 12px rgba(0,0,0,0.15); }
.main-body { flex: 1; display: flex; flex-direction: column; min-width: 0; }
.top-bar { height: 60px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; flex-shrink: 0; }
.page-title { font-size: 1.5rem; font-weight: 700; margin: 0; color: #111; }
.bar-right { display: flex; gap: 12px; align-items: center; }
.icon-btn { width: 40px; height: 40px; border-radius: 12px; background: rgba(255,255,255,0.6); border: 1px solid rgba(255,255,255,0.5); cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 1.1rem; color: #333; transition: all 0.2s; }
.icon-btn:hover { background: #fff; transform: translateY(-2px); box-shadow: 0 4px 10px rgba(0,0,0,0.05); }
.content-view { flex: 1; overflow: hidden; border-radius: 20px; position: relative; }

/* 用户菜单 */
.user-menu-container { position: relative; outline: none; }
.user-trigger { display: flex; align-items: center; gap: 10px; padding: 6px 12px 6px 6px; background: rgba(255,255,255,0.6); border-radius: 20px; cursor: pointer; transition: all 0.2s; border: 1px solid rgba(255,255,255,0.5); }
.user-trigger:hover { background: #fff; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
.avatar-circle { width: 32px; height: 32px; background: #000; color: #fff; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.9rem; }
.avatar-img { width: 32px; height: 32px; border-radius: 50%; object-fit: cover; border: 1px solid rgba(0,0,0,0.1); }
.user-name { font-size: 0.9rem; font-weight: 600; color: #333; }
.arrow { font-size: 0.7rem; color: #999; }
.dropdown-menu { position: absolute; top: 110%; right: 0; width: 160px; background: #fff; border-radius: 12px; box-shadow: 0 10px 30px rgba(0,0,0,0.1); padding: 6px; z-index: 50; border: 1px solid rgba(0,0,0,0.05); }
.menu-item { padding: 10px 12px; border-radius: 8px; cursor: pointer; display: flex; align-items: center; gap: 8px; font-size: 0.9rem; color: #555; transition: background 0.1s; }
.menu-item:hover { background: #F3F4F6; color: #111; }
.divider { height: 1px; background: #F3F4F6; margin: 4px 0; }
.menu-item.logout { color: #EF4444; }
.menu-item.logout:hover { background: #FEF2F2; }

/* 弹窗部分 */
.modal-mask { position: fixed; inset: 0; background: rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; z-index: 999; backdrop-filter: blur(4px); }
.modal-box { background: #fff; padding: 24px; border-radius: 20px; width: 420px; box-shadow: 0 25px 60px rgba(0,0,0,0.2); }
.profile-box { padding: 0; overflow: hidden; }
.modal-header { padding: 20px 24px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #F3F4F6; }
.modal-header h3 { margin: 0; font-size: 1.1rem; }
.close-btn { font-size: 1.5rem; color: #999; cursor: pointer; }
.modal-tabs { display: flex; border-bottom: 1px solid #F3F4F6; margin-bottom: 20px; }
.modal-tabs button { flex: 1; padding: 14px; border: none; background: transparent; cursor: pointer; font-size: 0.9rem; color: #666; border-bottom: 2px solid transparent; transition: all 0.2s; }
.modal-tabs button.active { color: #000; font-weight: 600; border-bottom-color: #000; }
.modal-body { padding: 24px; }
.avatar-row { display: flex; align-items: center; gap: 16px; margin-bottom: 20px; }
.current-avatar { width: 64px; height: 64px; border-radius: 50%; overflow: hidden; background: #f0f0f0; border: 1px solid #ddd; }
.big-avatar { width: 100%; height: 100%; object-fit: cover; }
.big-avatar-placeholder { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-size: 1.5rem; color: #999; }
.btn-outline { padding: 6px 12px; border: 1px solid #ddd; background: #fff; border-radius: 8px; cursor: pointer; font-size: 0.85rem; }
.form-item { display: flex; flex-direction: column; gap: 6px; margin-bottom: 16px; }
.form-item label { font-size: 0.8rem; color: #666; font-weight: 500; }
.modal-input { padding: 10px 12px; border: 1px solid #E5E7EB; border-radius: 8px; outline: none; background: #F9FAFB; transition: border 0.2s; width: 100%; }
.modal-input:focus { border-color: #000; background: #fff; }
.modal-input.disabled { color: #999; cursor: not-allowed; }
.btn-confirm { background: #111; color: #fff; padding: 12px; border-radius: 10px; border: none; font-weight: 600; cursor: pointer; transition: transform 0.1s; }
.btn-confirm:active { transform: scale(0.98); }
.full-width { width: 100%; }
.no-pad { padding: 0; }

.fade-enter-active, .fade-leave-active { transition: opacity 0.2s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
.drop-fade-enter-active, .drop-fade-leave-active { transition: all 0.2s ease; }
.drop-fade-enter-from, .drop-fade-leave-to { opacity: 0; transform: translateY(-10px) scale(0.95); }
</style>