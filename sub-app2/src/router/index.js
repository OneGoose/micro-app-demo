import { createRouter, createWebHistory } from 'vue-router'
import Dashboard from '../views/Dashboard.vue'
import Settings from '../views/Settings.vue'
import Reports from '../views/Reports.vue'

const routes = [
  {
    path: '/',
    name: 'Dashboard',
    component: Dashboard
  },
  {
    path: '/settings',
    name: 'Settings',
    component: Settings
  },
  {
    path: '/reports',
    name: 'Reports',
    component: Reports
  }
]

const router = createRouter({
  history: createWebHistory('/sub-app2/'),
  routes
})

// 路由同步：通知基座应用路由变化
router.afterEach((to) => {
  if (window.$wujie?.bus) {
    window.$wujie.bus.$emit('sub-app-route-change', {
      appName: 'sub-app2',
      route: to.path,
      name: to.name
    })
  }
})

export default router
