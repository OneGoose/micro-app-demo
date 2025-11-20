
<script setup>
import { ref, reactive, onMounted, onUnmounted, nextTick } from 'vue'
import WujieVue from 'wujie-vue3'
 import { PerformanceMonitor, AppStateManager } from './utils/performance.ts'
import { VirtualTabManager, ResourceCacheManager, PerformanceOptimizer } from './utils/optimization.ts'

const menus = [
  { name: '子应用1-首页', key: 'sub-app1', url: 'http://localhost:5174/sub-app1/' },
  { name: '子应用1-车辆信号1', key: 'sub-app1-profile', url: 'http://localhost:5174/sub-app1/vehicle-signals' },
  { name: '子应用1-车辆信号2', key: 'sub-app1-signals', url: 'http://localhost:5174/sub-app1/vehicle-signals' },
  { name: '子应用1-告警规则树', key: 'sub-app1-alarm-tree', url: 'http://localhost:5174/sub-app1/alarm-rule-tree' },
  { name: '子应用2-首页', key: 'sub-app2', url: 'http://localhost:5175/sub-app2/' },
  { name: '子应用2-设置', key: 'sub-app2-settings', url: 'http://localhost:5175/sub-app2/settings' }
]

const tabs = ref([]) // 已打开的tab列表
const activeTab = ref('') // 当前活跃的tab 

// 保活配置和路由状态
const appStates = reactive({})

// 性能监控实例
const performanceMonitor = new PerformanceMonitor()
const stateManager = new AppStateManager()
const virtualTabManager = new VirtualTabManager(3) // 最多同时激活3个tab
const resourceCache = new ResourceCacheManager()
const optimizer = new PerformanceOptimizer()

// 性能统计
const performanceStats = ref({
  memoryUsage: null,
  loadTimes: {},
  tabCount: 0,
  virtualStats: {},
  cacheStats: {}
})

// 预加载子应用
onMounted(() => {
  // 启动性能监控
  optimizer.startPerformanceObserver()
  
  // 预加载共享依赖到缓存
  resourceCache.preloadSharedDependencies()
  
  // 添加一些测试缓存数据（演示用）
  resourceCache.addTestResource('vue-component', 2048)
  resourceCache.addTestResource('shared-utils', 1024)
  resourceCache.addTestResource('common-styles', 512)
  
  // 预加载策略：只预加载第一个应用，其他应用按需加载
  const firstApp = menus[0]
  performanceMonitor.startLoading(firstApp.key)
  WujieVue.preloadApp({
    name: firstApp.key,
    url: firstApp.url,
    exec: true
  })

  // 定期更新性能统计 - 使用节流优化
  const updateStats = optimizer.throttle(updatePerformanceStats, 500)
  const statsInterval = setInterval(updateStats, 3000)
  
  // 定期清理过期状态和缓存
  const cleanupInterval = setInterval(() => {
    stateManager.cleanExpiredStates()
    resourceCache.cleanExpiredCache()
  }, 300000) // 5分钟清理一次

  // 组件卸载时清理
  onUnmounted(() => {
    clearInterval(statsInterval)
    clearInterval(cleanupInterval)
    performanceMonitor.cleanup()
    optimizer.stopPerformanceObserver()
  })
})

// 更新性能统计
function updatePerformanceStats() {
  optimizer.batchDOMUpdate(() => {
    performanceStats.value.memoryUsage = performanceMonitor.getMemoryInfo()
    performanceStats.value.tabCount = tabs.value.length
    performanceStats.value.virtualStats = virtualTabManager.getStats()
    performanceStats.value.cacheStats = resourceCache.getCacheStats()
  })
}

// 监听子应用路由变化
WujieVue.bus.$on('sub-app-route-change', ({ appName, route, name }) => {
  updateTabRoute(appName, route)
  
  // 保存子应用状态
  stateManager.saveState(appName, {
    currentRoute: route,
    routeName: name
  })
})

function openApp(key) {
  // 检查tab数量限制
  if (!performanceMonitor.checkTabLimit(tabs.value)) {
    alert('打开的Tab过多，请先关闭一些Tab以保证性能')
    return
  }

  if (!tabs.value.find(tab => tab.key === key)) {
    const menu = menus.find(m => m.key === key)
    tabs.value.push({
      key,
      name: menu.name,
      route: '/',
      timestamp: Date.now()
    })
    
    
    // 初始化应用状态
    if (!appStates[key]) {
      appStates[key] = {
        currentRoute: '/',
        isLoaded: false,
        data: {}
      }
    }


    // 延迟加载非首个应用
    if (!window.__WUJIE_QUEUE?.hasOwnProperty(key)) {
      performanceMonitor.startLoading(key)
      
      // 使用 nextTick 确保DOM更新后再加载
      nextTick(() => {
        WujieVue.preloadApp({
          name: key,
          url: menu.url,
          exec: true
        })
      })
    }
  }
  
  // 使用统一的切换函数
  switchToTab(key)
}

function closeTab(key) {
  tabs.value = tabs.value.filter(tab => tab.key !== key)
  
  // 清理状态和性能数据
  delete appStates[key]
  virtualTabManager.removeTab(key)
  
  // 如果关闭的是当前活跃的tab，需要切换到其他tab
  if (activeTab.value === key) {
    const nextTab = tabs.value[tabs.value.length - 1]
    if (nextTab) {
      // 使用统一的切换函数
      switchToTab(nextTab.key)
    } else {
      // 没有其他tab时，清空activeTab
      activeTab.value = ''
      updatePerformanceStats()
    }
  } else {
    // 批量更新统计
    optimizer.batchDOMUpdate(() => {
      updatePerformanceStats()
    })
  }
}

// 切换到指定tab
function switchToTab(tabKey) {

  // 虚拟化管理：激活目标tab
  virtualTabManager.activateTab(tabKey)
  
  // 更新活跃tab
  activeTab.value = tabKey
  
  // 更新性能统计
  updatePerformanceStats()
  
  console.log(`[Tab切换] 切换到: ${tabKey}`)
}

// 更新tab显示的路由信息
function updateTabRoute(appName, route) {
  const tab = tabs.value.find(t => t.key === appName)
  if (tab) {
    tab.route = route
  }
}

// 子应用生命周期处理
function onBeforeLoad(appWindow) {
  const appName = appWindow?.$wujie?.bus?.id
  console.log(`[${appName}] 开始加载`)
  performanceMonitor.startLoading(appName)
}

function onBeforeMount(appWindow) {
  const appName = appWindow?.$wujie?.bus?.id
  console.log(`[${appName}] 开始挂载`)
}

function onAfterMount(appWindow) {
  const appName = appWindow?.$wujie?.bus?.id
  console.log(`[${appName}] 挂载完成`)
  if (appStates[appName]) {
    appStates[appName].isLoaded = true
  }
  
  const loadTime = performanceMonitor.endLoading(appName)
  if (loadTime) {
    performanceStats.value.loadTimes[appName] = loadTime
  }
}

function onActivated(appWindow) {
  const appName = appWindow?.$wujie?.bus?.id
  console.log(`[${appName}] 激活`)
  
  // 恢复子应用状态
  const savedState = stateManager.restoreState(appName)
  if (savedState) {
    console.log(`[${appName}] 恢复状态:`, savedState)
  }
}

function onDeactivated(appWindow) {
  const appName = appWindow?.$wujie?.bus?.id
  console.log(`[${appName}] 失活`)
}

// 自定义fetch，移除credentials避免CORS问题
function customFetch(url, options) {
  return window.fetch(url, {
    ...options,
    mode: 'cors'
  }).catch(err => {
    console.error('子应用加载失败:', err)
    throw err
  })
}

// 缓存管理方法
function clearCache() {
  resourceCache.clearAll()
  updatePerformanceStats()
  console.log('[缓存管理] 用户手动清空缓存')
}

function addTestCache() {
  const timestamp = Date.now()
  resourceCache.addTestResource(`test-component-${timestamp}`, 1024 + Math.random() * 2048)
  resourceCache.addTestResource(`test-style-${timestamp}`, 512 + Math.random() * 1024)
  updatePerformanceStats()
  console.log('[缓存管理] 添加测试缓存数据')
}
</script>

<template>
  <div class="layout">
    <aside class="menu">
      <div class="menu-header">
        <h3>微前端Demo</h3>
      </div>
      <div v-for="menu in menus" :key="menu.key" class="menu-item" @click="openApp(menu.key)">
        {{ menu.name }}
      </div>
      
      <!-- 性能监控面板 -->
      <div class="performance-panel">
        <h4>性能监控</h4>
        <div class="stat-item">
          <label>活跃Tab:</label>
          <span>{{ performanceStats.tabCount }}</span>
        </div>
        <div class="stat-item" v-if="performanceStats.memoryUsage">
          <label>内存使用:</label>
          <span>{{ Math.round(performanceStats.memoryUsage.used / 1024 / 1024) }}MB</span>
        </div>
        
        <!-- 虚拟化状态 -->
        <div class="virtual-stats" v-if="performanceStats.virtualStats.active !== undefined">
          <label>虚拟化:</label>
          <div class="virtual-info">
            <span class="active">活跃: {{ performanceStats.virtualStats.active }}</span>
            <span class="suspended">挂起: {{ performanceStats.virtualStats.suspended }}</span>
          </div>
        </div>
        
        <!-- 缓存状态 -->
        <div class="cache-stats" v-if="performanceStats.cacheStats.count > 0">
          <label>资源缓存:</label>
          <div class="cache-info">
            <div class="cache-summary">
              <span class="cache-count">{{ performanceStats.cacheStats.count }} 项</span>
              <span class="cache-size">{{ performanceStats.cacheStats.estimatedSize }}</span>
            </div>
            <div class="cache-details">
              <span class="cache-scripts">JS: {{ performanceStats.cacheStats.scriptCount || 0 }}</span>
              <span class="cache-styles">CSS: {{ performanceStats.cacheStats.styleCount || 0 }}</span>
            </div>
            <div class="cache-hit-rate" v-if="performanceStats.cacheStats.hitRate !== undefined">
              <span>命中率: {{ performanceStats.cacheStats.hitRate }}%</span>
            </div>
          </div>
        </div>
        
        <div class="load-times" v-if="Object.keys(performanceStats.loadTimes).length > 0">
          <label>加载耗时:</label>
          <div v-for="(time, app) in performanceStats.loadTimes" :key="app" class="load-time">
            {{ app }}: {{ Math.round(time) }}ms
          </div>
        </div>
        
        <!-- 缓存管理控制 -->
        <div class="cache-controls">
          <button @click="clearCache" class="cache-btn">清空缓存</button>
          <button @click="addTestCache" class="cache-btn">测试缓存</button>
        </div>
      </div>
    </aside>
    <main class="main">
      <nav class="tabs">
        <span 
          v-for="tab in tabs" 
          :key="tab.key" 
          :class="['tab', { active: tab.key === activeTab }]" 
          @click="switchToTab(tab.key)"
        >
          {{ tab.name }}
          <small v-if="tab.route !== '/'" class="route-info">{{ tab }}</small>
          <button @click.stop="closeTab(tab.key)">×</button>
        </span>
      </nav>

      <section class="content">
        <!-- 虚拟化渲染：只渲染活跃的tab -->
        <template v-for="menu in menus" :key="menu.key"> 
          <WujieVue
            v-if="virtualTabManager.shouldRender(menu.key)"
            v-show="activeTab === menu.key"
            :key="menu.key"
            :name="menu.key"
            :url="menu.url"
            :sync="true"
            :alive="true"
            :fetch="customFetch"
            :props="{
              routeBase: `/${menu.key}/`
            }"
            :beforeLoad="onBeforeLoad"
            :beforeMount="onBeforeMount"
            :afterMount="onAfterMount"
            :activated="onActivated"
            :deactivated="onDeactivated"
          />
        </template>
        
        <!-- 挂起状态提示 -->
        <div 
          v-if="activeTab && !virtualTabManager.shouldRender(activeTab)" 
          class="suspended-placeholder"
        >
          <div class="loading-spinner"></div>
          <p>正在恢复 {{ menus.find(m => m.key === activeTab)?.name }}...</p>
          <small>为了优化性能，该应用已被暂时挂起</small>
        </div>
        
        <div v-if="!activeTab" class="empty-state">
          <h3>欢迎使用微前端Demo</h3>
          <p>请选择左侧菜单打开子应用</p>
          <ul>
            <li>支持多tab同时打开</li>
            <li>子应用状态保活</li>
            <li>路由状态同步</li>
            <li>虚拟化性能优化</li>
            <li>智能资源管理</li>
          </ul>
        </div>
      </section>
      
    </main>
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  height: 100vh;
  width: 100vw;
}
.menu {
  width: 220px;
  background: #f5f5f5;
  padding: 16px 0;
  box-shadow: 2px 0 8px #eee;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}
.menu-header {
  padding: 0 24px 16px;
  border-bottom: 1px solid #ddd;
  margin-bottom: 16px;
}
.menu-header h3 {
  margin: 0;
  color: #333;
  font-size: 16px;
}
.menu-item {
  color: #333;
  padding: 12px 24px;
  cursor: pointer;
  transition: background 0.2s;
  border-left: 3px solid transparent;
}
.menu-item:hover {
  background: #e0e0e0;
  border-left-color: #42b883;
}
.performance-panel {
  margin-top: auto;
  padding: 16px 24px;
  border-top: 1px solid #ddd;
  background: #f9f9f9;
}
.performance-panel h4 {
  margin: 0 0 12px 0;
  font-size: 12px;
  color: #666;
  text-transform: uppercase;
}
.stat-item {
  display: flex;
  justify-content: space-between;
  margin: 8px 0;
  font-size: 12px;
}
.stat-item label {
  color: #666;
}
.stat-item span {
  color: #333;
  font-weight: 500;
}
.load-times {
  margin-top: 12px;
}
.load-times label {
  display: block;
  font-size: 12px;
  color: #666;
  margin-bottom: 4px;
}
.load-time {
  font-size: 11px;
  color: #888;
  margin: 2px 0;
}
.main {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.tabs {
  display: flex;
  background: #fff;
  border-bottom: 1px solid #eee;
  padding: 8px 16px;
}
.tab {
  margin-right: 8px;
  padding: 6px 16px;
  border-radius: 4px 4px 0 0;
  background: #f0f0f0;
  color: #333;
  cursor: pointer;
  position: relative;
  display: flex;
  align-items: center;
  max-width: 200px;
}
.tab.active {
  background: pink;
  border-bottom: 2px solid #42b883;
}
.tab .route-info {
  margin-left: 4px;
  color: #666;
  font-size: 10px;
  opacity: 0.8;
}
.tab button {
  margin-left: 8px;
  background: none;
  border: none;
  color: #888;
  cursor: pointer;
  font-size: 14px;
  padding: 0;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.tab button:hover {
  background: #ddd;
  color: #333;
}
.content {
  flex: 1;
  background: #fafafa;
  position: relative;
  overflow: scroll;
}
.suspended-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #666;
}
.loading-spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #42b883;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 16px;
}
@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
.empty-state {
  padding: 60px 40px;
  text-align: center;
  color: #666;
}
.empty-state h3 {
  color: #333;
  margin-bottom: 16px;
}
.empty-state ul {
  list-style: none;
  padding: 0;
  margin: 20px 0;
}
.empty-state li {
  margin: 8px 0;
  color: #42b883;
}
.empty-state li:before {
  content: "✓ ";
  font-weight: bold;
}
.virtual-stats, .cache-stats {
  margin: 8px 0;
}
.virtual-info, .cache-info {
  display: flex;
  flex-direction: column;
  font-size: 11px;
  margin-top: 4px;
  gap: 2px;
}
.virtual-info .active {
  color: #42b883;
}
.virtual-info .suspended {
  color: #f39c12;
}
.cache-info .cache-summary {
  display: flex;
  justify-content: space-between;
}
.cache-info .cache-details {
  display: flex;
  justify-content: space-between;
  color: #888;
}
.cache-info .cache-hit-rate {
  color: #42b883;
  font-weight: 500;
}
.cache-controls {
  margin-top: 12px;
  display: flex;
  gap: 4px;
}
.cache-btn {
  padding: 4px 8px;
  border: 1px solid #ddd;
  border-radius: 3px;
  background: #fff;
  color: #666;
  font-size: 10px;
  cursor: pointer;
  transition: all 0.2s;
}
.cache-btn:hover {
  background: #42b883;
  color: #fff;
  border-color: #42b883;
}
</style>
