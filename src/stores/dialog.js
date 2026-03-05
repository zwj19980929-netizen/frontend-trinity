import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useDialogStore = defineStore('dialog', () => {
  const isVisible = ref(false)
  const type = ref('alert') // 'alert' | 'confirm'
  const title = ref('')
  const message = ref('')

  // 用于存储 Promise 的 resolve，以便等待用户点击
  let resolvePromise = null

  // 1. 简单提示框 (替代 alert)
  function show(msg, ttl = 'System Notification') {
    type.value = 'alert'
    message.value = msg
    title.value = ttl
    isVisible.value = true

    return new Promise((resolve) => {
      resolvePromise = resolve
    })
  }

  // 2. 确认框 (替代 confirm)
  function confirm(msg, ttl = 'Action Confirmation') {
    type.value = 'confirm'
    message.value = msg
    title.value = ttl
    isVisible.value = true

    return new Promise((resolve) => {
      resolvePromise = resolve
    })
  }

  // 用户点击按钮
  function handleAction(result) {
    isVisible.value = false
    if (resolvePromise) {
      resolvePromise(result) // true or false
      resolvePromise = null
    }
  }

  return {
    isVisible,
    type,
    title,
    message,
    show,
    confirm,
    handleAction
  }
})