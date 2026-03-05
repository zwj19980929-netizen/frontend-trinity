<template>
  <div class="selector-container">

    <div class="selector-tabs">
      <div
        class="tab-item"
        :class="{ active: currentTab === 'library' }"
        @click="currentTab = 'library'"
      >
        📂 图片库
      </div>
      <div
        class="tab-item"
        :class="{ active: currentTab === 'upload' }"
        @click="currentTab = 'upload'"
      >
        ☁️ 上传新图
      </div>
    </div>

    <div v-if="currentTab === 'library'" class="library-view">
      <div v-if="loading" class="loading">加载中...</div>
      <div v-else-if="images.length === 0" class="empty">暂无图片，请先上传</div>

      <div v-else class="image-grid">
        <div
          v-for="img in images"
          :key="img.id"
          class="img-card"
          :class="{ selected: selectedUrl === img.url }"
          @click="selectImage(img.url)"
        >
          <img :src="getFullUrl(img.url)" loading="lazy">
          <div class="check-icon" v-if="selectedUrl === img.url">✔</div>
        </div>
      </div>
    </div>

    <div v-if="currentTab === 'upload'" class="upload-view">
      <div
        class="drop-zone"
        @click="triggerFile"
        @dragover.prevent
        @drop.prevent="handleDrop"
      >
        <span class="icon">📷</span>
        <p>点击或拖拽图片到此处</p>
        <input type="file" ref="fileInput" @change="handleFileChange" accept="image/*" hidden>
      </div>
      <div v-if="uploading" class="uploading-tip">正在上传...</div>
    </div>

    <div class="selector-footer">
      <button class="btn-cancel" @click="$emit('cancel')">取消</button>
      <button
        class="btn-confirm"
        :disabled="!selectedUrl"
        @click="$emit('confirm', selectedUrl)"
      >
        确定使用
      </button>
    </div>

  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { imageApi } from '@/api'

const props = defineProps({
  category: { type: String, default: 'general' }
})

const emit = defineEmits(['confirm', 'cancel'])

const currentTab = ref('library')
const images = ref([])
const loading = ref(false)
const uploading = ref(false)
const selectedUrl = ref('')
const fileInput = ref(null)

const getFullUrl = (path) => `http://127.0.0.1:8000${path}`

const fetchImages = async () => {
  loading.value = true
  try {
    // 暂时获取所有图片，也可以传 props.category 过滤
    const res = await imageApi.list()
    images.value = res.data
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

const selectImage = (url) => {
  selectedUrl.value = url
}

// --- 上传逻辑 ---
const triggerFile = () => fileInput.value.click()

const handleFile = async (file) => {
  if (!file) return
  uploading.value = true
  const formData = new FormData()
  formData.append('file', file)
  formData.append('category', props.category) // 传入分类，如 avatar

  try {
    const res = await imageApi.upload(formData)
    // 上传成功后，自动选中并切回列表
    await fetchImages()
    selectedUrl.value = res.data.image.url
    currentTab.value = 'library'
  } catch (e) {
    alert("上传失败")
  } finally {
    uploading.value = false
  }
}

const handleFileChange = (e) => handleFile(e.target.files[0])
const handleDrop = (e) => handleFile(e.dataTransfer.files[0])

onMounted(fetchImages)
</script>

<style scoped>
.selector-container {
  display: flex;
  flex-direction: column;
  height: 400px;
}

.selector-tabs {
  display: flex;
  border-bottom: 1px solid #eee;
  margin-bottom: 16px;
}

.tab-item {
  padding: 10px 20px;
  cursor: pointer;
  font-weight: 500;
  color: #666;
  border-bottom: 2px solid transparent;
  transition: all 0.2s;
}
.tab-item:hover { color: #333; }
.tab-item.active { color: #000; border-bottom-color: #000; }

.library-view {
  flex: 1;
  overflow-y: auto;
  padding: 4px;
}

.image-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
  gap: 12px;
}

.img-card {
  aspect-ratio: 1;
  border-radius: 8px;
  overflow: hidden;
  border: 2px solid transparent;
  cursor: pointer;
  position: relative;
}
.img-card img { width: 100%; height: 100%; object-fit: cover; }
.img-card:hover { border-color: #ddd; }
.img-card.selected { border-color: #2563EB; box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.2); }

.check-icon {
  position: absolute; bottom: 4px; right: 4px;
  background: #2563EB; color: #fff;
  width: 16px; height: 16px; border-radius: 50%;
  font-size: 10px; display: flex; align-items: center; justify-content: center;
}

.upload-view {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.drop-zone {
  width: 100%;
  height: 100%;
  border: 2px dashed #ddd;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #999;
  transition: all 0.2s;
}
.drop-zone:hover { border-color: #2563EB; color: #2563EB; background: rgba(37,99,235,0.02); }
.drop-zone .icon { font-size: 2rem; margin-bottom: 8px; }

.selector-footer {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 10px;
  border-top: 1px solid #f5f5f5;
}

.btn-cancel { padding: 8px 16px; background: #f3f4f6; border: none; border-radius: 8px; cursor: pointer; }
.btn-confirm { padding: 8px 16px; background: #000; color: #fff; border: none; border-radius: 8px; cursor: pointer; }
.btn-confirm:disabled { opacity: 0.5; cursor: not-allowed; }
</style>