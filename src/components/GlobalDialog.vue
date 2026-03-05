<template>
  <Teleport to="body">
    <transition name="dialog-fade">
      <div v-if="store.isVisible" class="dialog-mask">
        <div class="dialog-box">

          <div class="dialog-header">
            <h3>{{ store.title }}</h3>
          </div>

          <div class="dialog-content">
            <p>{{ store.message }}</p>
          </div>

          <div class="dialog-footer">
            <button
              v-if="store.type === 'confirm'"
              class="btn-dialog cancel"
              @click="store.handleAction(false)"
            >
              取消
            </button>

            <button
              class="btn-dialog confirm"
              @click="store.handleAction(true)"
            >
              确定
            </button>
          </div>

        </div>
      </div>
    </transition>
  </Teleport>
</template>

<script setup>
import { useDialogStore } from '@/stores/dialog'
const store = useDialogStore()
</script>

<style scoped>
/* 遮罩层：深色磨砂背景 */
.dialog-mask {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.2);
  backdrop-filter: blur(8px);
  z-index: 99999;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 弹窗主体：像一块精致的瓷砖 */
.dialog-box {
  background: rgba(255, 255, 255, 0.95);
  width: 90%;
  max-width: 400px;
  border-radius: 24px; /* 极致圆润 */
  padding: 24px;
  box-shadow:
    0 20px 50px -10px rgba(0,0,0,0.15),
    0 0 0 1px rgba(255,255,255,0.5) inset;
  display: flex;
  flex-direction: column;
  gap: 16px;
  transform-origin: center center;
  border: 1px solid rgba(255,255,255,0.8);
}

.dialog-header h3 {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 700;
  color: #111;
}

.dialog-content p {
  margin: 0;
  font-size: 0.95rem;
  color: #555;
  line-height: 1.6;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 8px;
}

/* 按钮通用样式 */
.btn-dialog {
  padding: 10px 20px;
  border-radius: 12px;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  border: none;
}

/* 取消按钮 */
.btn-dialog.cancel {
  background: #F3F4F6;
  color: #666;
}
.btn-dialog.cancel:hover {
  background: #E5E7EB;
  color: #333;
}

/* 确定按钮 */
.btn-dialog.confirm {
  background: #111;
  color: #fff;
  box-shadow: 0 4px 12px rgba(0,0,0,0.2);
}
.btn-dialog.confirm:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(0,0,0,0.25);
}

/* 动画：Q弹的放大效果 */
.dialog-fade-enter-active,
.dialog-fade-leave-active {
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.dialog-fade-enter-active .dialog-box,
.dialog-fade-leave-active .dialog-box {
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.dialog-fade-enter-from,
.dialog-fade-leave-to {
  opacity: 0;
}

.dialog-fade-enter-from .dialog-box {
  transform: scale(0.9) translateY(10px);
  opacity: 0;
}
.dialog-fade-leave-to .dialog-box {
  transform: scale(0.95) translateY(10px);
  opacity: 0;
}
</style>