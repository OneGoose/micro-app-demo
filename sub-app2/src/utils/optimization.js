// 子应用性能优化工具
export function setupSubAppOptimization(appName) {
  // 监听应用激活/失活事件
  if (window.$wujie?.bus) {
    window.$wujie.bus.$on('app-activated', (data) => {
      if (data.appName === appName) {
        console.log(`[${appName}] 应用激活`)
        // 恢复定时器、动画等
        resumeTimers()
      }
    })

    window.$wujie.bus.$on('app-deactivated', (data) => {
      if (data.appName === appName) {
        console.log(`[${appName}] 应用失活`)
        // 暂停定时器、动画等
        pauseTimers()
      }
    })
  }

  // 资源预热
  warmupResources()
  
  // 组件缓存
  setupComponentCache()
}

// 暂停定时器
function pauseTimers() {
  if (window.__subAppTimers) {
    window.__subAppTimers.forEach(timer => clearInterval(timer))
    window.__subAppTimers = []
  }
}

// 恢复定时器
function resumeTimers() {
  // 这里可以根据具体需求恢复必要的定时器
  console.log('恢复应用定时器')
}

// 资源预热
function warmupResources() {
  // 预加载关键资源
  const criticalResources = [
    // 添加关键CSS、JS等资源
  ]
  
  criticalResources.forEach(resource => {
    const link = document.createElement('link')
    link.rel = 'preload'
    link.href = resource
    link.as = resource.endsWith('.css') ? 'style' : 'script'
    document.head.appendChild(link)
  })
}

// 组件缓存设置
function setupComponentCache() {
  // 实现组件级别的缓存策略
  if (window.Vue && window.Vue.version.startsWith('3')) {
    // Vue 3 的 KeepAlive 优化
    console.log('设置Vue 3组件缓存优化')
  }
}

// 内存清理
export function cleanupSubApp(appName) {
  console.log(`[${appName}] 清理应用资源`)
  
  // 清理定时器
  pauseTimers()
  
  // 清理事件监听器
  if (window.$wujie?.bus) {
    window.$wujie.bus.$off('app-activated')
    window.$wujie.bus.$off('app-deactivated')
  }
  
  // 清理DOM观察器
  if (window.__subAppObservers) {
    window.__subAppObservers.forEach(observer => observer.disconnect())
    window.__subAppObservers = []
  }
}
