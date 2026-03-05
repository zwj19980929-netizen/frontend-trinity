import { createRouter, createWebHistory } from 'vue-router'
import Dashboard from '../views/Dashboard.vue'
import HomeView from '../views/HomeView.vue'
import LoginView from '../views/Login.vue'
import Settings from '../views/Settings.vue'
import Wiki from '../views/Wiki.vue'
import StyleLibrary from '../views/StyleLibrary.vue'
import AuthorLibrary from "../views/AuthorLibrary.vue"; // 🔥 引入新页面

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'dashboard',
      component: Dashboard,
      meta: { title: '工作台' }
    },
    {
      path: '/settings',
      name: 'settings',
      component: Settings,
      meta: { title: '系统设置' }
    },
    // 🔥 新增：样章库路由
    {
      path: '/styles',
      name: 'styles',
      component: StyleLibrary,
      meta: { title: '样章库' }
    },
      {
      path: '/authors',
      name: 'authors',
      component: AuthorLibrary,
      meta: { title: '作者库' }
    },
    {
      path: '/wiki',
      name: 'wiki',
      component: Wiki,
      meta: { title: '设定集' }
    },
    {
      path: '/project/:id',
      name: 'project-detail',
      component: HomeView,
      meta: { layout: 'blank', title: '创作空间' }
    },
    {
      path: '/login',
      name: 'login',
      component: LoginView,
      meta: { layout: 'blank', title: '登录' }
    }
  ]
})

router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('trinity_auth_token')
  if (to.name !== 'login' && !token) {
    next({ name: 'login' })
  } else {
    next()
  }
})

export default router