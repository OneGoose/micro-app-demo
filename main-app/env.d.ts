/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}

declare module 'wujie-vue3' {
  import type { App } from 'vue'
  
  export interface WujieProps {
    name: string
    url: string
    alive?: boolean
    sync?: boolean
    fetch?: (url: string, options?: RequestInit) => Promise<Response>
    props?: Record<string, any>
  }

  export interface PreloadAppOptions {
    name: string
    url: string
    exec?: boolean
  }

  export interface WujieBus {
    $on: (event: string, callback: (data: any) => void) => void
    $off: (event: string, callback?: (data: any) => void) => void
    $emit: (event: string, data?: any) => void
    $wujie?: {
      appInstanceMap?: Map<string, any>
    }
  }

  export declare const bus: WujieBus

  export declare function preloadApp(options: PreloadAppOptions): Promise<void>

  export interface WujieVuePlugin {
    install: (app: App) => void
    bus: WujieBus
    preloadApp: (options: PreloadAppOptions) => Promise<void>
  }

  declare const WujieVue: WujieVuePlugin
  export default WujieVue
}

// 性能监控类型
interface PerformanceMemory {
  usedJSHeapSize: number
  totalJSHeapSize: number
  jsHeapSizeLimit: number
}

declare global {
  interface Performance {
    memory?: PerformanceMemory
  }

  interface Window {
    __WUJIE_QUEUE?: Record<string, Promise<any>>
  }
}
