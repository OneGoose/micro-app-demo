import type { VirtualStats, CacheStats } from '../types/index'

interface CacheData {
  content: any
  type: string
  contentType: string
  cachedAt: number
  accessCount: number
  lastAccess: number
  size: number
  priority: number
}

interface SuspendedTabInfo {
  suspendedAt: number
  state: 'suspended'
}

// 虚拟化tab管理器
export class VirtualTabManager {
  private maxActiveTabs: number
  private activeTabs: Set<string>
  private suspendedTabs: Map<string, SuspendedTabInfo>

  constructor(maxActiveTabs: number = 3) {
    this.maxActiveTabs = maxActiveTabs
    this.activeTabs = new Set<string>()
    this.suspendedTabs = new Map<string, SuspendedTabInfo>()
  }

  activateTab(tabKey: string): void {
    if (this.activeTabs.size >= this.maxActiveTabs && !this.activeTabs.has(tabKey)) {
      const oldestTab = Array.from(this.activeTabs)[0]
      this.suspendTab(oldestTab)
    }
    
    this.activeTabs.add(tabKey)
    this.restoreTab(tabKey)
    console.log(`[虚拟化] 激活tab: ${tabKey}, 当前活跃: ${this.activeTabs.size}`)
  }

  suspendTab(tabKey: string): void {
    if (this.activeTabs.has(tabKey)) {
      this.activeTabs.delete(tabKey)
      this.suspendedTabs.set(tabKey, {
        suspendedAt: Date.now(),
        state: 'suspended'
      })
      console.log(`[虚拟化] 挂起tab: ${tabKey}`)
    }
  }

  restoreTab(tabKey: string): void {
    if (this.suspendedTabs.has(tabKey)) {
      const suspendedInfo = this.suspendedTabs.get(tabKey)
      console.log(suspendedInfo, `[虚拟化] 恢复tab: ${tabKey}, 挂起时长: ${Date.now() - (suspendedInfo?.suspendedAt || 0)}ms`)
      this.suspendedTabs.delete(tabKey)
    }
  }

  removeTab(tabKey: string): void {
    this.activeTabs.delete(tabKey)
    this.suspendedTabs.delete(tabKey)
  }

  shouldRender(tabKey: string): boolean {
    return this.activeTabs.has(tabKey)
  }

  getStats(): VirtualStats {
    return {
      active: this.activeTabs.size,
      suspended: this.suspendedTabs.size,
      maxActive: this.maxActiveTabs,
      activeTabs: Array.from(this.activeTabs),
      suspendedTabs: Array.from(this.suspendedTabs.keys())
    }
  }
}

// 资源缓存管理器
export class ResourceCacheManager {
  private cache: Map<string, any>
  private scriptCache: Map<string, CacheData>
  private styleCache: Map<string, CacheData>
  private sharedDependencies: Set<string>
  private interceptedUrls: Set<string>
  private cacheConfig: {
    maxSize: number
    maxAge: number
    enableInDev: boolean
    sharedOnly: boolean
  }

  constructor() {
    this.cache = new Map()
    this.scriptCache = new Map()
    this.styleCache = new Map()
    this.sharedDependencies = new Set(['vue', 'vue-router', 'axios', 'echarts'])
    this.interceptedUrls = new Set()
    this.cacheConfig = {
      maxSize: 50 * 1024 * 1024,
      maxAge: 30 * 60 * 1000,
      enableInDev: true,
      sharedOnly: false
    }
    
    if (this.shouldEnableCache()) {
      this.setupResourceInterceptor()
    }
  }

  shouldEnableCache(): boolean {
    const isMicroFrontend = window.location.pathname.includes('/main-app') || 
                           !!document.querySelector('[name^="sub-app"]')
    const isDevelopment = window.location.hostname === 'localhost' || 
                         window.location.hostname === '127.0.0.1'
    const userEnabled = this.cacheConfig.enableInDev
    
    console.log(`[缓存策略] 微前端环境: ${isMicroFrontend}, 开发环境: ${isDevelopment}, 用户启用: ${userEnabled}`)
    return isMicroFrontend && isDevelopment && userEnabled
  }

  setupResourceInterceptor(): void {
    this.interceptFetchRequests()
    this.interceptServiceWorkerFetch()
    this.interceptWujieResources()
    this.interceptDynamicElements()
  }

  interceptFetchRequests(): void {
    const originalFetch = window.fetch
    const self = this

    window.fetch = async function(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
      const url = typeof input === 'string' ? input : (input as Request).url
      
      if (self.shouldCache(url)) {
        const cached = self.getCachedResource(url)
        if (cached && cached.content) {
          console.log(`[缓存命中] ${self.getShortUrl(url)}`)
          return new Response(cached.content, {
            status: 200,
            headers: { 'Content-Type': cached.contentType }
          })
        }
      }
      
      const response = await originalFetch.call(this as any, input, init)
      
      if (response.ok && self.shouldCache(url)) {
        self.cacheResponseAsync(url, response.clone())
        console.log(`[缓存新增] ${self.getShortUrl(url)}`)
      }
      
      return response
    }
  }

  interceptServiceWorkerFetch(): void {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/cache-worker.js')
        .then(registration => console.log('[SW] 注册成功:', registration))
        .catch(error => console.log('[SW] 注册失败:', error))
    }
  }

  interceptWujieResources(): void {
    if ((window as any).WujieVue && (window as any).WujieVue.bus) {
      (window as any).WujieVue.bus.$on('app-asset-loaded', ({ url, content, type }: { url: string; content: string; type: string }) => {
        this.cacheResource(url, content, type)
        console.log(`[Wujie拦截] ${this.getShortUrl(url)} (${type})`)
      })
    }
  }

  interceptDynamicElements(): void {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach(mutation => {
        mutation.addedNodes.forEach(node => {
          if (node.nodeType === 1) {
            this.handleNewElement(node as Element)
          }
        })
      })
    })
    
    observer.observe(document.body, {
      childList: true,
      subtree: true
    })
  }

  handleNewElement(element: Element): void {
    const script = element as HTMLScriptElement
    const link = element as HTMLLinkElement
    
    if (element.tagName === 'SCRIPT' && script.src) {
      this.handleScriptElement(script)
    } else if (element.tagName === 'LINK' && link.rel === 'stylesheet' && link.href) {
      this.handleStyleElement(link)
    }
  }

  handleScriptElement(element: HTMLScriptElement): void {
    const url = element.src
    if (this.shouldCache(url) && !this.interceptedUrls.has(url)) {
      this.interceptedUrls.add(url)
      
      const priority = this.calculatePriority(url)
      console.log(`[脚本拦截] ${this.getShortUrl(url)} (优先级: ${priority})`)
      
      if (this.sharedDependencies.has(this.getResourceType(url))) {
        this.cacheScriptContent(url)
      }
    }
  }

  handleStyleElement(element: HTMLLinkElement): void {
    const url = element.href
    if (this.shouldCache(url) && !this.interceptedUrls.has(url)) {
      this.interceptedUrls.add(url)
      
      const priority = this.calculatePriority(url)
      console.log(`[样式拦截] ${this.getShortUrl(url)} (优先级: ${priority})`)
      
      this.cacheStyleContent(url)
    }
  }

  shouldCache(url: string): boolean {
    if (!url || url.startsWith('data:') || url.startsWith('blob:')) {
      return false
    }
    
    const isDynamic = url.includes('.js') || url.includes('.css')
    const isChunk = url.includes('chunk') || url.includes('vendor')
    const isAsset = url.includes('/assets/') || url.includes('/static/')
    const isSharedDep = Array.from(this.sharedDependencies).some(dep => url.includes(dep))
    
    return isDynamic || isChunk || isAsset || isSharedDep
  }

  async cacheResponseAsync(url: string, response: Response): Promise<void> {
    try {
      const content = await response.text()
      const contentType = response.headers.get('Content-Type') || 'text/plain'
      const type = this.getResourceType(url)
      
      this.cacheResource(url, content, type, contentType)
    } catch (error) {
      console.error(`[缓存失败] ${url}:`, error)
    }
  }

  getShortUrl(url: string): string {
    try {
      const urlObj = new URL(url)
      return urlObj.pathname.split('/').pop() || url
    } catch {
      return url.split('/').pop() || url
    }
  }

  cacheResource(url: string, content: any, type: string = 'script', contentType: string = 'text/plain'): void {
    const cacheKey = this.getCacheKey(url)
    const size = typeof content === 'string' ? content.length : JSON.stringify(content).length
    
    const cacheData: CacheData = {
      content,
      type,
      contentType,
      cachedAt: Date.now(),
      accessCount: 0,
      lastAccess: Date.now(),
      size,
      priority: this.calculatePriority(url)
    }
    
    if (type === 'script') {
      this.scriptCache.set(cacheKey, cacheData)
    } else if (type === 'style') {
      this.styleCache.set(cacheKey, cacheData)
    }
    
    this.cache.set(cacheKey, cacheData)
  }

  calculatePriority(url: string): number {
    let priority = 1
    
    if (Array.from(this.sharedDependencies).some(dep => url.includes(dep))) {
      priority += 5
    }
    
    if (url.includes('vendor') || url.includes('chunk')) {
      priority += 3
    }
    
    if (url.includes('/assets/')) {
      priority += 2
    }
    
    return priority
  }

  getCacheKey(url: string): string {
    return url.replace(/[^a-zA-Z0-9]/g, '_')
  }

  async cacheScriptContent(url: string): Promise<void> {
    try {
      const response = await fetch(url)
      const content = await response.text()
      this.cacheResource(url, content, 'script', 'application/javascript')
    } catch (error) {
      console.error(`[脚本缓存失败] ${url}:`, error)
    }
  }

  async cacheStyleContent(url: string): Promise<void> {
    try {
      const response = await fetch(url)
      const content = await response.text()
      this.cacheResource(url, content, 'style', 'text/css')
    } catch (error) {
      console.error(`[样式缓存失败] ${url}:`, error)
    }
  }

  getResourceType(url: string): string {
    if (url.includes('.js')) return 'script'
    if (url.includes('.css')) return 'style'
    if (url.includes('.json')) return 'data'
    return 'other'
  }

  getCachedResource(url: string): CacheData | null {
    const cacheKey = this.getCacheKey(url)
    const cached = this.cache.get(cacheKey)
    
    if (cached) {
      cached.accessCount++
      cached.lastAccess = Date.now()
      
      if (Date.now() - cached.cachedAt > this.cacheConfig.maxAge) {
        this.cache.delete(cacheKey)
        return null
      }
      
      return cached
    }
    
    return null
  }

  getStats(): CacheStats {
    return {
      totalEntries: this.cache.size,
      scriptEntries: this.scriptCache.size,
      styleEntries: this.styleCache.size,
      totalSize: Array.from(this.cache.values()).reduce((sum, item) => sum + item.size, 0),
      hitRate: 0,
      interceptedUrls: this.interceptedUrls.size
    }
  }

  // 预加载共享依赖
  async preloadSharedDependencies(): Promise<void> {
    const commonDependencies = [
      'https://unpkg.com/vue@3/dist/vue.global.js',
      'https://unpkg.com/vue-router@4/dist/vue-router.global.js',
      'https://unpkg.com/axios/dist/axios.min.js'
    ]
    
    console.log('[缓存管理] 开始预加载共享依赖')
    
    for (const url of commonDependencies) {
      try {
        const response = await fetch(url)
        const content = await response.text()
        this.cacheResource(url, content, 'script', 'application/javascript')
        console.log(`[预加载] ${this.getShortUrl(url)} 缓存成功`)
      } catch (error) {
        console.error(`[预加载失败] ${url}:`, error)
      }
    }
  }

  // 添加测试资源（演示用）
  addTestResource(name: string, size: number): void {
    const content = new Array(size).fill('x').join('')
    this.cacheResource(`/test/${name}`, content, 'script', 'application/javascript')
    console.log(`[测试缓存] 添加 ${name} (${(size / 1024).toFixed(1)}KB)`)
  }

  // 清空所有缓存
  clearAll(): void {
    this.clear()
    console.log('[缓存管理] 已清空所有缓存')
  }

  // 获取缓存统计信息
  getCacheStats(): any {
    const totalSize = Array.from(this.cache.values()).reduce((sum, item) => sum + item.size, 0)
    const scriptCount = this.scriptCache.size
    const styleCount = this.styleCache.size
    
    return {
      count: this.cache.size,
      scriptCount,
      styleCount,
      estimatedSize: this.formatSize(totalSize),
      hitRate: Math.round((this.getHitRate() * 100)),
      usagePercentage: Math.round((totalSize / this.cacheConfig.maxSize) * 100)
    }
  }

  private getHitRate(): number {
    const entries = Array.from(this.cache.values())
    if (entries.length === 0) return 0
    
    const totalAccess = entries.reduce((sum, item) => sum + item.accessCount, 0)
    return totalAccess > 0 ? entries.length / totalAccess : 0
  }

  private formatSize(bytes: number): string {
    if (bytes < 1024) return bytes + 'B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + 'KB'
    return (bytes / (1024 * 1024)).toFixed(1) + 'MB'
  }

  // 清理过期缓存
  cleanExpiredCache(): void {
    const now = Date.now()
    let cleanedCount = 0
    
    for (const [key, data] of this.cache.entries()) {
      if (now - data.cachedAt > this.cacheConfig.maxAge) {
        this.cache.delete(key)
        this.scriptCache.delete(key)
        this.styleCache.delete(key)
        cleanedCount++
      }
    }
    
    if (cleanedCount > 0) {
      console.log(`[缓存清理] 清理了 ${cleanedCount} 个过期缓存`)
    }
  }

  clear(): void {
    this.cache.clear()
    this.scriptCache.clear()
    this.styleCache.clear()
    this.interceptedUrls.clear()
  }
}

// 性能优化器
export class PerformanceOptimizer {
  private batchQueue: Array<() => void>
  private rafId: number | null
  private performanceObserver: PerformanceObserver | null

  constructor() {
    this.batchQueue = []
    this.rafId = null
    this.performanceObserver = null
  }

  startPerformanceObserver(): void {
    if ('PerformanceObserver' in window) {
      this.performanceObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries()
        entries.forEach(entry => {
          if (entry.entryType === 'measure') {
            console.log(`[性能测量] ${entry.name}: ${entry.duration.toFixed(2)}ms`)
          } else if (entry.entryType === 'navigation') {
            console.log(`[导航性能] 页面加载: ${entry.duration.toFixed(2)}ms`)
          }
        })
      })
      
      try {
        this.performanceObserver.observe({ 
          entryTypes: ['measure', 'navigation', 'resource'] 
        })
        console.log('[性能优化器] 性能观察器已启动')
      } catch (error) {
        console.warn('[性能优化器] 启动性能观察器失败:', error)
      }
    }
  }

  stopPerformanceObserver(): void {
    if (this.performanceObserver) {
      this.performanceObserver.disconnect()
      this.performanceObserver = null
      console.log('[性能优化器] 性能观察器已停止')
    }
  }

  batchUpdate(callback: () => void): void {
    this.batchQueue.push(callback)
    
    if (!this.rafId) {
      this.rafId = requestAnimationFrame(() => {
        this.flushBatchQueue()
      })
    }
  }

  // DOM更新的批量处理 - 专门用于DOM相关的更新
  batchDOMUpdate(callback: () => void): void {
    this.batchUpdate(callback)
  }

  private flushBatchQueue(): void {
    const callbacks = [...this.batchQueue]
    this.batchQueue.length = 0
    this.rafId = null
    
    callbacks.forEach(callback => {
      try {
        callback()
      } catch (error) {
        console.error('[批量更新错误]:', error)
      }
    })
  }

  throttle<T extends (...args: any[]) => any>(
    func: T,
    delay: number
  ): (...args: Parameters<T>) => void {
    let timeoutId: number | null = null
    let lastExecTime = 0
    
    return (...args: Parameters<T>) => {
      const currentTime = Date.now()
      
      if (currentTime - lastExecTime > delay) {
        func.apply(this, args)
        lastExecTime = currentTime
      } else {
        if (timeoutId) clearTimeout(timeoutId)
        timeoutId = setTimeout(() => {
          func.apply(this, args)
          lastExecTime = Date.now()
        }, delay - (currentTime - lastExecTime))
      }
    }
  }

  debounce<T extends (...args: any[]) => any>(
    func: T,
    delay: number
  ): (...args: Parameters<T>) => void {
    let timeoutId: number | null = null
    
    return (...args: Parameters<T>) => {
      if (timeoutId) clearTimeout(timeoutId)
      timeoutId = setTimeout(() => func.apply(this, args), delay)
    }
  }

  measurePerformance<T>(name: string, func: () => T): T {
    const start = performance.now()
    const result = func()
    const end = performance.now()
    
    console.log(`[性能测量] ${name}: ${(end - start).toFixed(2)}ms`)
    return result
  }
}
