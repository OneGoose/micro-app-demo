import { createRouter, createWebHistory } from 'vue-router'
import Home from '../views/Home.vue'
import About from '../views/About.vue'
import Profile from '../views/Profile.vue'
import VehicleSignals from '../views/VehicleSignals.vue'
import AlarmRuleTree from '../views/AlarmRuleTree.vue'

const routes = [
  {
    path: '/',
    name: 'Home',
    component: Home
  },
  {
    path: '/about',
    name: 'About',
    component: About
  },
  {
    path: '/profile',
    name: 'Profile',
    component: Profile
  },
  {
    path: '/vehicle-signals',
    name: 'VehicleSignals',
    component: VehicleSignals
  },
  {
    path: '/alarm-rule-tree',
    name: 'AlarmRuleTree',
    component: AlarmRuleTree
  }
]

const router = createRouter({
  history: createWebHistory('/sub-app1/'),
  routes
})

// 路由同步：通知基座应用路由变化
router.afterEach((to) => {
  if (window.$wujie?.bus) {
    window.$wujie.bus.$emit('sub-app-route-change', {
      appName: 'sub-app1',
      route: to.path,
      name: to.name
    })
  }
})

export default router
