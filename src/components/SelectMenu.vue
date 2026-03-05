<template>
  <div class="select-container" ref="triggerRef">
    <div
      class="select-trigger"
      :class="{ 'is-open': isOpen }"
      @click="toggle"
    >
      <span class="selected-text">{{ selectedLabel }}</span>
      <span class="arrow-icon">▼</span>
    </div>

    <Teleport to="body">
      <transition name="dropdown-anim">
        <div
          v-if="isOpen"
          class="teleported-options-panel"
          :style="panelStyle"
          ref="panelRef"
        >
          <div
            v-for="opt in options"
            :key="opt.value"
            class="option-item"
            :class="{ 'is-active': modelValue === opt.value }"
            @click="select(opt)"
          >
            <div class="opt-info">
              <span class="opt-label">{{ opt.label }}</span>
              <span v-if="opt.desc" class="opt-desc">{{ opt.desc }}</span>
            </div>
            <span v-if="modelValue === opt.value" class="check-mark">✓</span>
          </div>
        </div>
      </transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  modelValue: [String, Number],
  options: { type: Array, default: () => [] },
  placeholder: { type: String, default: '请选择' }
})

const emit = defineEmits(['update:modelValue'])

const isOpen = ref(false)
const triggerRef = ref(null)
const panelRef = ref(null)
const panelStyle = ref({})

// 计算显示文字
const selectedLabel = computed(() => {
  const target = props.options.find(o => o.value === props.modelValue)
  return target ? target.label : props.placeholder
})

// 动态计算位置
const calculatePosition = () => {
  if (!triggerRef.value) return
  const rect = triggerRef.value.getBoundingClientRect()

  // 强制设置坐标，基于视口 (Fixed 定位)
  panelStyle.value = {
    top: `${rect.bottom + 8}px`,  // 按钮底部向下 8px
    left: `${rect.left}px`,       // 对齐左边
    width: `${rect.width}px`,     // 宽度保持一致
    minWidth: '200px'             // 最小宽度防止太窄
  }
}

const toggle = async () => {
  if (isOpen.value) {
    isOpen.value = false
  } else {
    // 打开前先计算位置
    calculatePosition()
    isOpen.value = true
  }
}

const select = (opt) => {
  emit('update:modelValue', opt.value)
  isOpen.value = false
}

// 点击外部关闭
const handleClickOutside = (e) => {
  if (
    triggerRef.value && !triggerRef.value.contains(e.target) &&
    panelRef.value && !panelRef.value.contains(e.target)
  ) {
    isOpen.value = false
  }
}

// 🔥 核心修复：优化滚动处理逻辑
const handleScroll = (e) => {
  if (!isOpen.value) return

  // 检查滚动事件的目标 (e.target) 是否在下拉框面板 (panelRef) 内部
  // 如果是下拉框自己在滚动，则不关闭菜单
  if (panelRef.value && (panelRef.value === e.target || panelRef.value.contains(e.target))) {
    return
  }

  // 如果是页面其他部分滚动，则关闭菜单防止错位
  isOpen.value = false
}

// 窗口大小改变时关闭
const handleResize = () => {
  if (isOpen.value) isOpen.value = false
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
  // useCapture = true 是必须的，因为 scroll 事件不冒泡
  window.addEventListener('scroll', handleScroll, true)
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
  window.removeEventListener('scroll', handleScroll, true)
  window.removeEventListener('resize', handleResize)
})
</script>

<style scoped>
/* 原地样式：只保留触发器 */
.select-container {
  position: relative;
  width: 100%;
  font-family: 'Inter', sans-serif;
}

.select-trigger {
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid transparent;
  border-radius: 12px;
  padding: 12px 14px;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: all 0.2s ease;
  box-shadow: inset 0 1px 2px rgba(0,0,0,0.02);
  user-select: none;
  color: #111;
}

.select-trigger:hover {
  background: #fff;
  box-shadow: 0 4px 10px rgba(0,0,0,0.05);
}

.select-trigger.is-open {
  background: #fff;
  border-color: #111;
  box-shadow: 0 4px 12px rgba(0,0,0,0.08);
}

.selected-text { font-size: 0.9rem; font-weight: 600; color: #111; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 1; margin-right: 8px; }
.arrow-icon { font-size: 0.7rem; color: #666; transition: transform 0.3s; flex-shrink: 0; }
.is-open .arrow-icon { transform: rotate(180deg); color: #000; }
</style>

<style>
/* Teleport 样式，必须是非 scoped */
.teleported-options-panel {
  position: fixed; /* 强制 Fixed 定位，基于屏幕 */
  z-index: 99999 !important; /* 顶层层级 */

  /* 强制纯白不透明背景 */
  background: #FFFFFF !important;
  border: 1px solid rgba(0,0,0,0.08);
  border-radius: 12px;
  padding: 6px;

  /* 强阴影，立体感 */
  box-shadow: 0 10px 40px -10px rgba(0,0,0,0.2), 0 0 0 1px rgba(0,0,0,0.02);

  max-height: 300px;
  overflow-y: auto; /* 允许内部滚动 */
  font-family: 'Inter', sans-serif;
}

/* 滚动条美化 (Chrome/Safari) */
.teleported-options-panel::-webkit-scrollbar {
  width: 6px;
}
.teleported-options-panel::-webkit-scrollbar-thumb {
  background: rgba(0,0,0,0.1);
  border-radius: 4px;
}
.teleported-options-panel::-webkit-scrollbar-thumb:hover {
  background: rgba(0,0,0,0.2);
}

/* 选项样式 */
.teleported-options-panel .option-item {
  padding: 10px 12px;
  border-radius: 8px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 2px;
  transition: background 0.1s;
}

.teleported-options-panel .option-item:hover {
  background: #F4F4F5;
}

.teleported-options-panel .option-item.is-active {
  background: #F4F4F5;
}

.teleported-options-panel .opt-info { display: flex; flex-direction: column; }
.teleported-options-panel .opt-label { font-size: 0.9rem; color: #111; font-weight: 600; }
.teleported-options-panel .opt-desc { font-size: 0.75rem; color: #666; margin-top: 2px; }
.teleported-options-panel .check-mark { font-size: 0.9rem; color: #000; font-weight: bold; }

/* 动画 */
.dropdown-anim-enter-active,
.dropdown-anim-leave-active {
  transition: opacity 0.2s ease, transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}

.dropdown-anim-enter-from,
.dropdown-anim-leave-to {
  opacity: 0;
  transform: translateY(-8px) scale(0.98);
}
</style>