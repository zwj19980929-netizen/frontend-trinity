<template>
  <div class="login-container">
    <div class="orb-bg">
      <div class="orb orb-1"></div>
      <div class="orb orb-2"></div>
    </div>

    <div class="login-card panel">
      <div class="brand-area">
        <div class="logo-box">AI</div>
        <h1>Trinity Engine</h1>
      </div>

      <p class="subtitle">未来的小说创作终端</p>

      <div class="form-area">
        <div class="input-group">
          <input
            v-model="loginForm.username"
            type="text"
            placeholder="账号 / 用户名"
            class="input-clean"
            @keyup.enter="handleLogin"
          >
        </div>
        <div class="input-group">
          <input
            v-model="loginForm.password"
            type="password"
            placeholder="密码"
            class="input-clean"
            @keyup.enter="handleLogin"
          >
        </div>

        <button
          @click="handleLogin"
          class="btn-primary"
          :disabled="loading"
        >
          {{ loading ? '连接中...' : '立即登录' }}
        </button>
      </div>

      <div class="footer-actions">
        <span @click="showRegisterModal = true" class="link-text">
          没有账号？<span class="highlight">注册新用户</span>
        </span>
        <span class="divider">|</span>
        <span @click="openResetModal" class="link-text forget-link">
          忘记密码?
        </span>
      </div>
    </div>

    <div v-if="showRegisterModal" class="modal-mask">
      <div class="modal-box register-box">
        <div class="modal-header">
          <h3>注册新账户</h3>
          <span class="close-btn" @click="showRegisterModal = false">×</span>
        </div>

        <div class="modal-body">
          <input v-model="regForm.username" placeholder="登录账号 (英文/数字)" class="modal-input">

          <input v-model="regForm.nickname" placeholder="昵称 (如: 追风少年)" class="modal-input">

          <input v-model="regForm.password" type="password" placeholder="设置密码" class="modal-input">

          <div class="code-row">
            <input v-model="regForm.email" placeholder="电子邮箱" class="modal-input email-input">
            <button
              class="code-btn"
              :disabled="codeTimer > 0 || codeLoading"
              @click="handleSendCode"
            >
              {{ codeTimer > 0 ? `${codeTimer}s后重发` : (codeLoading ? '发送中...' : '获取验证码') }}
            </button>
          </div>

          <input v-model="regForm.code" placeholder="输入6位验证码" class="modal-input">
        </div>

        <div class="modal-footer">
          <div v-if="errorMsg" class="error-text">{{ errorMsg }}</div>
          <button @click="handleRegister" class="btn-primary full-btn" :disabled="loading">
            {{ loading ? '注册中...' : '确认注册' }}
          </button>
        </div>
      </div>
    </div>

    <div v-if="showResetModal" class="modal-mask">
      <div class="modal-box register-box">
        <div class="modal-header">
          <h3>重置密码</h3>
          <span class="close-btn" @click="showResetModal = false">×</span>
        </div>

        <div class="modal-body">
          <div class="code-row">
            <input v-model="resetForm.email" placeholder="请输入注册邮箱" class="modal-input email-input">
            <button
              class="code-btn"
              :disabled="resetTimer > 0 || resetCodeLoading"
              @click="handleSendResetCode"
            >
              {{ resetTimer > 0 ? `${resetTimer}s后重发` : (resetCodeLoading ? '发送中...' : '获取验证码') }}
            </button>
          </div>

          <input v-model="resetForm.code" placeholder="邮件验证码" class="modal-input">

          <input v-model="resetForm.new_password" type="password" placeholder="设置新密码" class="modal-input">
        </div>

        <div class="modal-footer">
          <div v-if="resetErrorMsg" class="error-text">{{ resetErrorMsg }}</div>
          <button @click="handleResetPassword" class="btn-primary full-btn" :disabled="resetLoading">
            {{ resetLoading ? '重置中...' : '确认修改' }}
          </button>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { authApi } from '@/api'
import { useDialogStore } from '@/stores/dialog'

const authStore = useAuthStore()
const dialog = useDialogStore()

const loading = ref(false)
const showRegisterModal = ref(false)
const errorMsg = ref('')

// 登录表单
const loginForm = ref({ username: '', password: '' })

// 注册表单
const regForm = ref({ username: '', nickname: '', password: '', email: '', code: '' })
const codeTimer = ref(0)
const codeLoading = ref(false)

// 🔥 新增：重置密码相关状态
const showResetModal = ref(false)
const resetForm = ref({ email: '', code: '', new_password: '' })
const resetTimer = ref(0)
const resetCodeLoading = ref(false)
const resetLoading = ref(false)
const resetErrorMsg = ref('')

// 登录
const handleLogin = async () => {
  if (!loginForm.value.username || !loginForm.value.password) {
    return dialog.show("请输入账号和密码", "提示")
  }
  loading.value = true
  try {
    await authStore.login(loginForm.value.username, loginForm.value.password)
  } catch (e) {
    dialog.show(e.response?.data?.detail || "登录失败，请检查账号密码", "登录失败")
  } finally {
    loading.value = false
  }
}

// 注册：发验证码
const handleSendCode = async () => {
  if (!regForm.value.email) {
    errorMsg.value = "请先填写邮箱地址"
    return
  }
  if (!/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(regForm.value.email)) {
    errorMsg.value = "邮箱格式不正确"
    return
  }
  codeLoading.value = true
  errorMsg.value = ''
  try {
    await authApi.sendCode(regForm.value.email)
    codeTimer.value = 60
    const timerId = setInterval(() => {
      codeTimer.value--
      if (codeTimer.value <= 0) clearInterval(timerId)
    }, 1000)
    dialog.show("验证码已发送，请查收邮件", "发送成功")
  } catch(e) {
    errorMsg.value = e.response?.data?.detail || "发送失败"
  } finally {
    codeLoading.value = false
  }
}

// 注册：提交
const handleRegister = async () => {
  if (!regForm.value.username || !regForm.value.password || !regForm.value.code) {
    errorMsg.value = "请填写完整信息"
    return
  }
  loading.value = true
  errorMsg.value = ''
  try {
    await authStore.register({
      username: regForm.value.username,
      nickname: regForm.value.nickname,
      password: regForm.value.password,
      email: regForm.value.email,
      code: regForm.value.code
    })
    showRegisterModal.value = false
  } catch(e) {
    errorMsg.value = e.response?.data?.detail || "注册失败"
  } finally {
    loading.value = false
  }
}

// 🔥 新增：重置密码逻辑
const openResetModal = () => {
  showResetModal.value = true
  resetForm.value = { email: '', code: '', new_password: '' }
  resetErrorMsg.value = ''
}

const handleSendResetCode = async () => {
  if (!resetForm.value.email) {
    resetErrorMsg.value = "请先填写邮箱地址"
    return
  }
  resetCodeLoading.value = true
  resetErrorMsg.value = ''
  try {
    await authApi.sendForgotPasswordCode(resetForm.value.email)
    resetTimer.value = 60
    const timerId = setInterval(() => {
      resetTimer.value--
      if (resetTimer.value <= 0) clearInterval(timerId)
    }, 1000)
    dialog.show("验证码已发送，请查收邮件", "发送成功")
  } catch(e) {
    resetErrorMsg.value = e.response?.data?.detail || "发送失败，请确认邮箱是否注册"
  } finally {
    resetCodeLoading.value = false
  }
}

const handleResetPassword = async () => {
  if (!resetForm.value.email || !resetForm.value.code || !resetForm.value.new_password) {
    resetErrorMsg.value = "请填写完整信息"
    return
  }
  resetLoading.value = true
  resetErrorMsg.value = ''
  try {
    await authApi.resetPassword({
      email: resetForm.value.email,
      code: resetForm.value.code,
      new_password: resetForm.value.new_password
    })
    dialog.show("密码重置成功，请使用新密码登录", "Success")
    showResetModal.value = false
  } catch(e) {
    resetErrorMsg.value = e.response?.data?.detail || "重置失败"
  } finally {
    resetLoading.value = false
  }
}
</script>

<style scoped>
/* 保持原有样式 */
.login-container { width: 100vw; height: 100vh; display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden; font-family: 'Inter', sans-serif; }
.orb-bg { position: absolute; inset: 0; z-index: -1; background: #F3F5F9; }
.orb { position: absolute; border-radius: 50%; filter: blur(80px); opacity: 0.6; animation: float 20s infinite ease-in-out; }
.orb-1 { width: 600px; height: 600px; background: #C8D5F3; top: -100px; left: -100px; }
.orb-2 { width: 500px; height: 500px; background: #E0C8F3; bottom: -100px; right: -100px; animation-delay: -5s; }
@keyframes float { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(30px, 50px); } }

.login-card { width: 400px; padding: 48px; background: rgba(255, 255, 255, 0.7); backdrop-filter: blur(24px); border: 1px solid rgba(255, 255, 255, 0.8); border-radius: 24px; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.05); display: flex; flex-direction: column; align-items: center; }
.brand-area { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; }
.logo-box { background: #000; color: #fff; width: 40px; height: 40px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 1.1rem; }
h1 { font-size: 1.6rem; font-weight: 800; color: #111; margin: 0; letter-spacing: -0.5px; }
.subtitle { color: #666; font-size: 0.95rem; margin-bottom: 40px; font-weight: 500; }

.form-area { width: 100%; display: flex; flex-direction: column; gap: 16px; }
.input-clean { width: 100%; padding: 14px 16px; border-radius: 12px; border: 1px solid transparent; background: rgba(255, 255, 255, 0.6); font-size: 1rem; outline: none; transition: all 0.2s; box-shadow: inset 0 1px 2px rgba(0,0,0,0.02); }
.input-clean:focus { background: #fff; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }

.btn-primary { width: 100%; padding: 14px; background: #111; color: #fff; border: none; border-radius: 12px; font-weight: 600; cursor: pointer; transition: all 0.2s; margin-top: 10px; font-size: 1rem; }
.btn-primary:hover { transform: translateY(-1px); box-shadow: 0 8px 20px rgba(0,0,0,0.15); }
.btn-primary:disabled { opacity: 0.6; cursor: not-allowed; transform: none; }

.footer-actions { margin-top: 24px; font-size: 0.9rem; color: #666; display: flex; align-items: center; gap: 8px; }
.link-text { cursor: pointer; transition: color 0.2s; }
.highlight { color: #000; font-weight: 600; text-decoration: underline; margin-left: 4px; }
.divider { color: #ddd; font-size: 0.8rem; }
.forget-link { color: #666; }
.forget-link:hover { color: #000; text-decoration: underline; }

/* Modal */
.modal-mask { position: fixed; inset: 0; background: rgba(0,0,0,0.4); backdrop-filter: blur(5px); z-index: 999; display: flex; align-items: center; justify-content: center; }
.register-box { width: 420px; background: #fff; border-radius: 20px; padding: 30px; box-shadow: 0 25px 50px rgba(0,0,0,0.2); animation: popIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); }
@keyframes popIn { from { opacity: 0; transform: scale(0.95) translateY(20px); } to { opacity: 1; transform: scale(1) translateY(0); } }

.modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
.modal-header h3 { margin: 0; font-size: 1.25rem; font-weight: 700; color: #111; }
.close-btn { font-size: 1.5rem; color: #999; cursor: pointer; line-height: 1; }
.close-btn:hover { color: #000; }

.modal-body { display: flex; flex-direction: column; gap: 16px; }
.modal-input { width: 100%; padding: 12px 14px; border: 1px solid #E5E7EB; border-radius: 10px; outline: none; background: #F9FAFB; font-size: 0.95rem; transition: all 0.2s; }
.modal-input:focus { background: #fff; border-color: #000; }

.code-row { display: flex; gap: 10px; }
.email-input { flex: 1; }
.code-btn { width: 110px; background: #F3F4F6; border: 1px solid #E5E7EB; border-radius: 10px; color: #333; font-size: 0.85rem; cursor: pointer; font-weight: 500; transition: all 0.2s; }
.code-btn:hover:not(:disabled) { background: #E5E7EB; }
.code-btn:disabled { color: #999; cursor: not-allowed; }

.modal-footer { margin-top: 24px; display: flex; flex-direction: column; align-items: center; gap: 10px; }
.error-text { color: #EF4444; font-size: 0.85rem; background: #FEF2F2; padding: 6px 12px; border-radius: 6px; width: 100%; text-align: center; }
.full-btn { width: 100%; }
</style>