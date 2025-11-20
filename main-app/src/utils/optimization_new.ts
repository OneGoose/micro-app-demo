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
  private observers: PerformanceObserver[]

  constructor(maxActiveTabs: number = 3) {
    this.maxActiveTabs = maxActiveTabs
    this.activeTabs = new Set<string>()
    this.suspendedTabs = new Map<string, SuspendedTabInfo>()
    this.observers = []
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
    if (window.WujieVue && window.WujieVue.bus) {
      window.WujieVue.bus.$on('app-asset-loaded', ({ url, content, type }: { url: string; content: string; type: string }) => {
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
  private lastUpdate: number
  private updateThreshold: number

  constructor() {
    this.batchQueue = []
    this.rafId = null
    this.lastUpdate = 0
    this.updateThreshold = 16.67 // 60fps
  }

  batchUpdate(callback: () => void): void {
    this.batchQueue.push(callback)
    
    if (!this.rafId) {
      this.rafId = requestAnimationFrame(() => {
        this.flushBatchQueue()
      })
    }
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
    
    this.lastUpdate = Date.now()
  }

  throttle<T extends (...args: any[]) => any>(
    func: T,
    delay: number
  ): (...args: Parameters<T>) => void {
    let timeoutId: NodeJS.Timeout | null = null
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
    let timeoutId: NodeJS.Timeout | null = null
    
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
