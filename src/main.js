import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router' // 新增
import './assets/base.css'

const app = createApp(App)

app.use(createPinia())
app.use(router) // 新增
app.mount('#app')