// src/stores/auth.js
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { authApi } from '@/api'
import router from '@/router'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem('trinity_auth_token') || '')
  // 从本地读取之前存的用户信息（如果有）
  const savedUser = localStorage.getItem('trinity_user_info')

  // 防止 JSON 解析报错，加个简单的容错
  let parsedUser = null
  try {
    parsedUser = savedUser ? JSON.parse(savedUser) : null
  } catch (e) {
    parsedUser = null
  }

  const user = ref(parsedUser)

  const isAuthenticated = () => !!token.value

  async function login(username, password) {
    const res = await authApi.login(username, password)

    const accessToken = res.data.access_token
    const userInfo = res.data.user_info

    // 存状态
    token.value = accessToken
    user.value = userInfo

    // 存本地
    localStorage.setItem('trinity_auth_token', accessToken)
    localStorage.setItem('trinity_user_info', JSON.stringify(userInfo))

    router.push('/')
  }

  async function register(data) {
    const res = await authApi.register(data)

    const accessToken = res.data.access_token
    const userInfo = res.data.user_info

    token.value = accessToken
    user.value = userInfo

    localStorage.setItem('trinity_auth_token', accessToken)
    localStorage.setItem('trinity_user_info', JSON.stringify(userInfo))

    router.push('/')
  }

  function logout() {
    token.value = ''
    user.value = null

    localStorage.removeItem('trinity_auth_token')
    localStorage.removeItem('trinity_user_info')

    router.push('/login')
  }

  // 🔥🔥🔥 核心修复：补上这个缺失的方法！
  // 它的作用是：前端改了头像后，不刷新页面就能直接看到变化
  function updateUser(newInfo) {
    // 合并旧信息和新信息 (比如只改了 avatar，nickname 保持不变)
    user.value = { ...user.value, ...newInfo }
    // 同步保存到 LocalStorage，防止刷新后还原
    localStorage.setItem('trinity_user_info', JSON.stringify(user.value))
  }

  return {
    token,
    user,
    isAuthenticated,
    login,
    register,
    logout,
    updateUser // 🔥 别忘了导出它
  }
})