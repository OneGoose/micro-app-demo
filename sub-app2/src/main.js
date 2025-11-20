import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import router from './router'
import { setupSubAppOptimization, cleanupSubApp } from './utils/optimization.js'

const app = createApp(App)
app.use(router)

// 设置性能优化
setupSubAppOptimization('sub-app2')

// 在微前端环境中挂载
if (window.__POWERED_BY_WUJIE__) {
  let instance
  window.__WUJIE_MOUNT = () => {
    instance = app.mount('#app')
  }
  window.__WUJIE_UNMOUNT = () => {
    cleanupSubApp('sub-app2')
    instance?.unmount()
  }
} else {
  app.mount('#app')
}
