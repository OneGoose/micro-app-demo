import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import router from './router'
import { setupSubAppOptimization, cleanupSubApp } from './utils/optimization.js'

// 导入 Ant Design Vue
import Antd from 'ant-design-vue'
import 'ant-design-vue/dist/reset.css'

// 导入 Vue Flow CSS
import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'
import '@vue-flow/controls/dist/style.css'
import '@vue-flow/minimap/dist/style.css'

const app = createApp(App)
app.use(router)
app.use(Antd)

// 设置性能优化
setupSubAppOptimization('sub-app1')

// 在微前端环境中挂载
if (window.__POWERED_BY_WUJIE__) {
  let instance
  window.__WUJIE_MOUNT = () => {
    instance = app.mount('#app')
  }
  window.__WUJIE_UNMOUNT = () => {
    cleanupSubApp('sub-app1')
    instance?.unmount()
  }
} else {
  app.mount('#app')
}
