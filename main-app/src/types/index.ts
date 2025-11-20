// 通用类型定义
export interface MenuItem {
  name: string
  key: string
  url: string
}

export interface TabItem {
  key: string
  name: string
  route: string
  timestamp: number
}

export interface AppState {
  currentRoute: string
  isLoaded: boolean
  data: Record<string, any>
}

export interface MemoryInfo {
  used: number
  total: number
  limit: number
}

export interface PerformanceStats {
  memoryUsage: MemoryInfo | null
  loadTimes: Record<string, number>
  tabCount: number
  virtualStats: VirtualStats
  cacheStats: CacheStats
}

export interface VirtualStats {
  active: number
  suspended: number
  maxActive: number
  activeTabs: string[]
  suspendedTabs: string[]
}

export interface CacheStats {
  totalEntries: number
  scriptEntries: number
  styleEntries: number
  totalSize: number
  hitRate: number
  interceptedUrls: number
}

// 事件类型
export interface SubAppRouteChangeEvent {
  appName: string
  route: string
  name: string
}

// 性能监控相关类型
export interface PerformanceMetrics {
  [key: string]: number
}

export interface SuspendedTabInfo {
  suspendedAt: number
  state: 'suspended'
}

export interface CacheConfig {
  maxSize: number
  maxAge: number
  enableInDev: boolean
  sharedOnly: boolean
}

export interface StateItem {
  currentRoute: string
  routeName: string
  timestamp: number
}

export interface AppInstanceState {
  currentRoute: string
  isLoaded: boolean
  data: Record<string, any>
}
