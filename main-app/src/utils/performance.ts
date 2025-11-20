import type { MemoryInfo, StateItem } from '../types'

// 性能监控工具
export class PerformanceMonitor {
  private metrics: Map<string, number>
  private observers: PerformanceObserver[]

  constructor() {
    this.metrics = new Map<string, number>()
    this.observers = []
  }

  // 监控子应用加载时间
  startLoading(appName: string): void {
    this.metrics.set(`${appName}_start`, performance.now())
  }

  endLoading(appName: string): number | undefined {
    const startTime = this.metrics.get(`${appName}_start`)
    if (startTime) {
      const loadTime = performance.now() - startTime
      this.metrics.set(`${appName}_loadTime`, loadTime)
      console.log(`[性能监控] ${appName} 加载耗时: ${loadTime.toFixed(2)}ms`)
      return loadTime
    }
    return undefined
  }

  // 监控内存使用
  getMemoryInfo(): MemoryInfo | null {
    const perf = performance as any
    if (perf.memory) {
      return {
        used: perf.memory.usedJSHeapSize,
        total: perf.memory.totalJSHeapSize,
        limit: perf.memory.jsHeapSizeLimit
      }
    }
    return null
  }

  // 监控tab数量，避免过多tab
  checkTabLimit(currentTabs: any[], maxTabs: number = 5): boolean {
    if (currentTabs.length >= maxTabs) {
      console.warn(`[内存管理] Tab数量达到上限(${maxTabs})，建议关闭部分tab`)
      return false
    }
    return true
  }

  // 清理性能数据
  cleanup(): void {
    this.metrics.clear()
    this.observers.forEach(observer => observer.disconnect())
    this.observers = []
  }
}

// 子应用状态管理
export class AppStateManager {
  private states: Map<string, StateItem & { timestamp: number }>

  constructor() {
    this.states = new Map()
  }

  // 保存子应用状态
  saveState(appName: string, state: StateItem): void {
    this.states.set(appName, {
      ...state,
      timestamp: Date.now()
    })
  }

  // 恢复子应用状态
  restoreState(appName: string): (StateItem & { timestamp: number }) | undefined {
    return this.states.get(appName)
  }

  // 清理过期状态（超过1小时）
  cleanExpiredStates(): void {
    const now = Date.now()
    const expireTime = 60 * 60 * 1000 // 1小时

    for (const [appName, state] of this.states.entries()) {
      if (now - state.timestamp > expireTime) {
        this.states.delete(appName)
        console.log(`[状态管理] 清理过期状态: ${appName}`)
      }
    }
  }

  // 获取状态统计
  getStats(): { totalStates: number; states: string[] } {
    return {
      totalStates: this.states.size,
      states: Array.from(this.states.keys())
    }
  }
}
