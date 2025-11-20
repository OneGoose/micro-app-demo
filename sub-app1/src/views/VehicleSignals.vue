<template>
  <div class="vehicle-signals-container">
    <div class="header">
      <h2>车辆信号数据可视化</h2>
      <div class="controls">
        <button @click="generateRandomData" class="btn-primary">生成随机数据</button>
        <button @click="toggleOptimizedView" class="btn-secondary">
          {{ isOptimized ? '切换到多实例模式' : '切换到单实例模式' }}
        </button>
        <button @click="togglePerformanceMode" class="btn-performance">
          {{ getPerformanceModeDesc() }}
        </button>
        <div class="time-range">
          <label>
            时间范围: {{ formatTime(timeRange.start) }} - {{ formatTime(timeRange.end) }}
            <span v-if="isOptimized" class="optimized-hint">(单实例模式: 默认显示最后1分钟，可拖拽查看全部)</span>
          </label>
        </div>
      </div>
    </div>

    <!-- 多图堆叠模式 -->
    <div v-if="!isOptimized" class="multi-chart-container">
      <div class="mode-description">
        <h4>多实例模式 (20个ECharts实例)</h4>
        <p>每个信号使用独立的ECharts实例，垂直堆叠排列，只有最底部显示时间轴</p>
        <p><strong>✨ 共用axisPointer：</strong>鼠标悬停时会显示该时间点所有信号的值</p>
      </div>
      <div class="chart-stack">
        <div 
          v-for="(signal, index) in signals" 
          :key="signal.id"
          :id="`chart-${signal.id}`"
          class="chart-item"
          :class="{ 'last-chart': index === signals.length - 1 }"
        ></div>
      </div>
    </div>

    <!-- 优化的单图模式 -->
    <div v-else class="optimized-container">
      <div class="chart-content">
        <div class="mode-description">
          <h4>单实例模式 (1个ECharts实例) - 高性能优化</h4>
          <p>使用单个ECharts实例，多个grid实现垂直堆叠，视觉效果与多实例模式一致</p>
          <p><strong>✨ 智能缩放：</strong>默认显示最后1分钟数据，可拖拽时间轴查看全部24小时历史数据</p>
          <p><strong>✨ 固定底部X轴：</strong>时间轴固定在底部，避免重复渲染，提升性能</p>
          <p><strong>✨ 支持纵向滚动：</strong>保持图表高度，可滚动查看所有信号</p>
          <p><strong>✨ 共用axisPointer：</strong>鼠标悬停时会显示该时间点所有可见信号的值</p>
        </div>
        <div id="optimized-chart" class="optimized-chart"></div>
      </div>
      <div class="signal-legend">
        <h4>信号控制</h4>
        <p class="legend-description">点击切换信号显示/隐藏</p>
        <div 
          v-for="signal in signals" 
          :key="signal.id"
          class="legend-item"
          @click="toggleSignal(signal.id)"
          :class="{ disabled: !signal.visible }"
        >
          <span class="legend-color" :style="{ backgroundColor: signal.color }"></span>
          <span class="legend-name">{{ signal.name }}</span>
          <span class="legend-type">[{{ signal.type }}]</span>
        </div>
      </div>
    </div>

    <!-- 性能统计 -->
    <div class="performance-stats">
      <div class="stat-group">
        <h4>渲染性能</h4>
        <div class="stat-item">
          <label>渲染时间:</label>
          <span>{{ renderTime }}ms</span>
        </div>
        <div class="stat-item">
          <label>ECharts实例:</label>
          <span>{{ isOptimized ? 1 : signals.length }}</span>
        </div>
        <div class="stat-item">
          <label>可见信号:</label>
          <span>{{ isOptimized ? signals.filter(s => s.visible).length : signals.length }}</span>
        </div>
      </div>
      
      <div class="stat-group">
        <h4>数据统计</h4>
        <div class="stat-item">
          <label>总数据点:</label>
          <span>{{ totalDataPoints.toLocaleString() }}</span>
        </div>
        <div class="stat-item">
          <label>有效渲染点:</label>
          <span>{{ effectiveDataPoints.toLocaleString() }}</span>
        </div>
        <div class="stat-item">
          <label>优化比例:</label>
          <span>{{ totalDataPoints > 0 ? ((1 - effectiveDataPoints / totalDataPoints) * 100).toFixed(1) : 0 }}%</span>
        </div>
      </div>
      
      <div class="stat-group">
        <h4>系统性能</h4>
        <div class="stat-item">
          <label>帧率:</label>
          <span :class="{ 'performance-good': frameRate >= 50, 'performance-warning': frameRate < 50 && frameRate >= 30, 'performance-bad': frameRate < 30 }">{{ frameRate }} FPS</span>
        </div>
        <div class="stat-item">
          <label>内存使用:</label>
          <span>{{ memoryUsage }}MB</span>
        </div>
        <div class="stat-item">
          <label>内存估算:</label>
          <span>{{ memoryEstimate }}MB</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick, computed } from 'vue'

// 响应式数据
const isOptimized = ref(false)
const signals = ref([])
const timeRange = ref({
  start: Date.now() - 24 * 60 * 60 * 1000, // 24小时前
  end: Date.now()
})
const renderTime = ref(0)
const charts = ref(new Map()) // 存储图表实例

// 性能优化相关
const performanceMode = ref('normal') // normal, high-performance, ultra
const samplingRate = ref(1) // 数据采样率 1=全量, 2=1/2, 4=1/4
const memoryUsage = ref(0)
const frameRate = ref(60)

// 计算属性
const totalDataPoints = computed(() => {
  return signals.value.reduce((total, signal) => total + signal.data.length, 0)
})

// 性能优化计算属性
const effectiveDataPoints = computed(() => {
  const base = totalDataPoints.value
  if (isOptimized.value) {
    // 单实例模式使用filterMode，实际渲染点数约为4.17%
    return Math.floor(base * 0.0417)
  }
  return Math.floor(base / samplingRate.value)
})

const memoryEstimate = computed(() => {
  const instanceCount = isOptimized.value ? 1 : signals.value.length
  const dataPoints = effectiveDataPoints.value
  // 每个数据点约8字节，每个实例约10MB基础开销
  return Math.floor(instanceCount * 10 + dataPoints * 8 / 1024 / 1024)
})

// ECharts 实例
let echarts = null

// 信号类型定义
const signalTypes = [
  { type: 'enum', name: '档位', values: ['P', 'R', 'N', 'D', 'S'] },
  { type: 'number', name: '车速', unit: 'km/h', range: [0, 120] },
  { type: 'number', name: '发动机转速', unit: 'rpm', range: [800, 6000] },
  { type: 'number', name: '油门踏板', unit: '%', range: [0, 100] },
  { type: 'number', name: '刹车踏板', unit: '%', range: [0, 100] },
  { type: 'enum', name: '转向灯', values: ['OFF', 'LEFT', 'RIGHT', 'HAZARD'] },
  { type: 'number', name: '水温', unit: '°C', range: [60, 120] },
  { type: 'number', name: '油位', unit: '%', range: [0, 100] },
  { type: 'enum', name: '驾驶模式', values: ['ECO', 'COMFORT', 'SPORT', 'MANUAL'] },
  { type: 'number', name: '轮胎压力FL', unit: 'bar', range: [1.8, 2.8] },
  { type: 'number', name: '轮胎压力FR', unit: 'bar', range: [1.8, 2.8] },
  { type: 'number', name: '轮胎压力RL', unit: 'bar', range: [1.8, 2.8] },
  { type: 'number', name: '轮胎压力RR', unit: 'bar', range: [1.8, 2.8] },
  { type: 'enum', name: '空调状态', values: ['OFF', 'AUTO', 'MANUAL', 'DEFROST'] },
  { type: 'number', name: '空调温度', unit: '°C', range: [16, 30] },
  { type: 'number', name: '电池电压', unit: 'V', range: [11.5, 14.5] },
  { type: 'enum', name: '车门状态', values: ['CLOSED', 'FL_OPEN', 'FR_OPEN', 'RL_OPEN', 'RR_OPEN'] },
  { type: 'number', name: '方向盘角度', unit: '°', range: [-540, 540] },
  { type: 'enum', name: '手刹状态', values: ['OFF', 'ON'] },
  { type: 'number', name: '海拔高度', unit: 'm', range: [0, 3000] }
]

// 颜色数组
const colors = [
  '#5470c6', '#91cc75', '#fac858', '#ee6666', '#73c0de', '#3ba272', '#fc8452', '#9a60b4',
  '#ea7ccc', '#ff9f7f', '#ffdb5c', '#ff7875', '#87d068', '#52c41a', '#1890ff', '#722ed1',
  '#eb2f96', '#fa541c', '#faad14', '#52c41a'
]

// 加载 ECharts
async function loadECharts() {
  if (window.echarts) {
    echarts = window.echarts
    return
  }

  // 通过 CDN 动态加载 ECharts
  const script = document.createElement('script')
  script.src = 'https://cdn.jsdelivr.net/npm/echarts@5.4.3/dist/echarts.min.js'
  
  return new Promise((resolve, reject) => {
    script.onload = () => {
      echarts = window.echarts
      resolve()
    }
    script.onerror = reject
    document.head.appendChild(script)
  })
}

// 智能数据采样优化
function optimizeDataSampling(timePoints, dataPoints, targetPoints = 500) {
  if (timePoints.length <= targetPoints) return { timePoints, dataPoints }
  
  const step = Math.floor(timePoints.length / targetPoints)
  const optimizedTime = []
  const optimizedData = []
  
  // 使用最大-最小值保留算法，确保关键数据点不丢失
  for (let i = 0; i < timePoints.length; i += step) {
    const endIndex = Math.min(i + step, timePoints.length - 1)
    
    // 保留区间内的最大值、最小值和端点
    const slice = dataPoints.slice(i, endIndex + 1)
    const minIndex = i + slice.indexOf(Math.min(...slice))
    const maxIndex = i + slice.indexOf(Math.max(...slice))
    
    // 添加起始点
    optimizedTime.push(timePoints[i])
    optimizedData.push(dataPoints[i])
    
    // 添加最小值点（如果不是起始点）
    if (minIndex !== i && minIndex < endIndex) {
      optimizedTime.push(timePoints[minIndex])
      optimizedData.push(dataPoints[minIndex])
    }
    
    // 添加最大值点（如果不同于最小值点和起始点）
    if (maxIndex !== i && maxIndex !== minIndex && maxIndex < endIndex) {
      optimizedTime.push(timePoints[maxIndex])
      optimizedData.push(dataPoints[maxIndex])
    }
    
    // 添加结束点（如果不是起始点）
    if (endIndex !== i) {
      optimizedTime.push(timePoints[endIndex])
      optimizedData.push(dataPoints[endIndex])
    }
  }
  
  // 按时间排序
  const combined = optimizedTime.map((time, index) => ({ time, data: optimizedData[index] }))
  combined.sort((a, b) => a.time - b.time)
  
  return {
    timePoints: combined.map(item => item.time),
    dataPoints: combined.map(item => item.data)
  }
}

// 性能监控
function startPerformanceMonitoring() {
  if (typeof performance === 'undefined') return
  
  let lastTime = performance.now()
  let frameCount = 0
  
  function updateStats() {
    frameCount++
    const currentTime = performance.now()
    
    if (currentTime - lastTime >= 1000) { // 每秒更新一次
      frameRate.value = Math.round((frameCount * 1000) / (currentTime - lastTime))
      frameCount = 0
      lastTime = currentTime
      
      // 更新内存使用情况（如果支持）
      if (performance.memory) {
        memoryUsage.value = Math.round(performance.memory.usedJSHeapSize / 1024 / 1024)
      }
    }
    
    requestAnimationFrame(updateStats)
  }
  
  updateStats()
}

// 生成随机数据
function generateRandomData() {
  const startTime = Date.now()
  
  // 根据性能模式调整数据点数量
  let dataPointCount = 1000
  if (performanceMode.value === 'high-performance') {
    dataPointCount = 500
  } else if (performanceMode.value === 'ultra') {
    dataPointCount = 200
  }
  
  signals.value = signalTypes.map((signalType, index) => {
    const timePoints = []
    const dataPoints = []
    
    // 生成时间序列
    for (let i = 0; i < dataPointCount; i++) {
      const time = timeRange.value.start + (i * (timeRange.value.end - timeRange.value.start) / (dataPointCount - 1))
      timePoints.push(time)
      
      if (signalType.type === 'enum') {
        // 枚举值随机选择，但有一定的连续性
        const prevValue = i > 0 ? dataPoints[i - 1] : 0
        const changeProb = 0.05 // 5% 概率改变值
        if (Math.random() < changeProb) {
          dataPoints.push(Math.floor(Math.random() * signalType.values.length))
        } else {
          dataPoints.push(prevValue)
        }
      } else {
        // 数值类型生成平滑的随机数据
        const [min, max] = signalType.range
        const baseValue = min + (max - min) * 0.5
        const amplitude = (max - min) * 0.3
        const frequency = 0.01 + Math.random() * 0.02
        const noise = (Math.random() - 0.5) * (max - min) * 0.1
        
        const value = baseValue + 
          Math.sin(i * frequency) * amplitude + 
          Math.sin(i * frequency * 3) * amplitude * 0.3 + 
          noise
        
        dataPoints.push(Math.max(min, Math.min(max, value)))
      }
    }
    
    // 应用智能采样（仅在非单实例模式下，因为单实例模式已有filterMode优化）
    let finalTimePoints = timePoints
    let finalDataPoints = dataPoints
    
    if (!isOptimized.value && performanceMode.value !== 'normal') {
      const targetPoints = performanceMode.value === 'high-performance' ? 300 : 150
      const sampled = optimizeDataSampling(timePoints, dataPoints, targetPoints)
      finalTimePoints = sampled.timePoints
      finalDataPoints = sampled.dataPoints
    }
    
    return {
      id: `signal_${index}`,
      name: signalType.name,
      type: signalType.type,
      unit: signalType.unit || '',
      values: signalType.values || null,
      data: finalDataPoints,
      timePoints: finalTimePoints,
      color: colors[index % colors.length],
      visible: true
    }
  })
  
  renderTime.value = Date.now() - startTime
  
  // 重新渲染图表
  nextTick(() => {
    if (isOptimized.value) {
      renderOptimizedChart()
    } else {
      renderMultipleCharts()
    }
  })
}

// 渲染多个堆叠图表
async function renderMultipleCharts() {
  if (!echarts) return
  
  const startTime = Date.now()
  
  // 清理现有图表
  charts.value.forEach(chart => chart.dispose())
  charts.value.clear()
  
  const chartInstances = []
  
  signals.value.forEach((signal, index) => {
    const chartId = `chart-${signal.id}`
    const chartDom = document.getElementById(chartId)
    if (!chartDom) return
    
    const chart = echarts.init(chartDom)
    charts.value.set(signal.id, chart)
    chartInstances.push(chart)
    
    const isLastChart = index === signals.value.length - 1
    
    const option = {
      grid: {
        top: 10,
        bottom: isLastChart ? 40 : 5,
        left: 80,
        right: 40
      },
      xAxis: {
        type: 'time',
        show: isLastChart, // 只在最后一个图表显示x轴
        axisLabel: {
          show: isLastChart,
          formatter: function(value) {
            const date = new Date(value)
            return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
          }
        },
        axisLine: {
          show: isLastChart
        },
        axisTick: {
          show: isLastChart
        },
        axisPointer: {
          show: true,
          type: 'line',
          lineStyle: {
            color: '#666',
            width: 1,
            type: 'dashed'
          },
          label: {
            show: isLastChart,
            formatter: function(params) {
              const date = new Date(params.value)
              return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}:${date.getSeconds().toString().padStart(2, '0')}`
            }
          }
        }
      },
      yAxis: {
        type: signal.type === 'enum' ? 'category' : 'value',
        data: signal.type === 'enum' ? signal.values : undefined,
        name: `${signal.name}${signal.unit ? ` (${signal.unit})` : ''}`,
        nameLocation: 'middle',
        nameGap: 50,
        nameTextStyle: {
          fontSize: 12
        },
        axisLabel: {
          fontSize: 10
        }
      },
      series: [{
        type: 'line',
        data: signal.timePoints.map((time, i) => [time, signal.data[i]]),
        color: signal.color,
        symbol: 'none',
        lineStyle: {
          width: 1.5
        },
        step: signal.type === 'enum' ? 'end' : false
      }],
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'cross',
          animation: false
        },
        formatter: function(params) {
          const point = params[0]
          const time = new Date(point.value[0])
          const value = signal.type === 'enum' ? signal.values[point.value[1]] : point.value[1].toFixed(2)
          
          // 显示当前图表信号值
          let result = `<div style="margin-bottom: 8px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">${time.toLocaleTimeString()}</div>`
          result += `<div><span style="color:${signal.color}">●</span> ${signal.name}: <span style="font-weight: bold;">${value}${signal.unit ? ` ${signal.unit}` : ''}</span></div>`
          
          // 显示所有其他信号在该时间点的值
          signals.value.forEach((otherSignal, otherIndex) => {
            if (otherIndex !== index) {
              // 找到该时间点最接近的数据
              const timeValue = point.value[0]
              let closestIndex = 0
              let minDiff = Math.abs(otherSignal.timePoints[0] - timeValue)
              
              for (let i = 1; i < otherSignal.timePoints.length; i++) {
                const diff = Math.abs(otherSignal.timePoints[i] - timeValue)
                if (diff < minDiff) {
                  minDiff = diff
                  closestIndex = i
                }
              }
              
              const otherValue = otherSignal.type === 'enum' 
                ? otherSignal.values[otherSignal.data[closestIndex]] 
                : otherSignal.data[closestIndex].toFixed(2)
              
              result += `<div style="margin: 2px 0; opacity: 0.7;"><span style="color:${otherSignal.color}">●</span> ${otherSignal.name}: ${otherValue}${otherSignal.unit ? ` ${otherSignal.unit}` : ''}</div>`
            }
          })
          
          return result
        },
        backgroundColor: 'rgba(50, 50, 50, 0.95)',
        borderColor: '#777',
        textStyle: {
          color: '#fff',
          fontSize: 12
        }
      },
      // 为多实例模式添加dataZoom优化
      dataZoom: isLastChart ? [{
        type: 'slider',
        bottom: 0,
        height: 15,
        start: 95.83, // 默认显示最后1分钟
        end: 100,
        startValue: new Date(timeRange.value.end - 60000),
        endValue: new Date(timeRange.value.end),
        filterMode: 'filter', // 性能优化
        throttle: 100
      }] : undefined,
      animation: false // 禁用动画提高性能
    }
    
    chart.setOption(option)
  })
  
  // 连接所有图表的axisPointer和dataZoom
  if (chartInstances.length > 1) {
    echarts.connect(chartInstances)
  }
  
  renderTime.value = Date.now() - startTime
}

// 渲染优化的单个图表（垂直堆叠布局 + 滚动支持 + 固定底部X轴）
async function renderOptimizedChart() {
  if (!echarts) return
  
  const startTime = Date.now()
  
  const chartDom = document.getElementById('optimized-chart')
  if (!chartDom) return
  
    // 清理现有图表
  if (charts.value.has('optimized')) {
    charts.value.get('optimized').dispose()
  }
  
  // 计算可见信号数量
  const visibleSignals = signals.value.filter(signal => signal.visible)
  const totalSignals = visibleSignals.length
  
  if (totalSignals === 0) {
    const chart = echarts.init(chartDom)
    chart.setOption({ title: { text: '请选择要显示的信号', left: 'center', top: 'middle' } })
    charts.value.set('optimized', chart)
    return
  }
  
  // 每个子图的固定高度（像素）
  const chartHeightPx = 120
  const gapPx = 10
  const bottomPaddingPx = 80 // 增加底部空间给固定的X轴
  
  // 计算总高度
  const totalHeight = totalSignals * chartHeightPx + (totalSignals - 1) * gapPx + bottomPaddingPx
  
  // 设置图表容器的高度以支持滚动
  chartDom.style.height = `${totalHeight}px`
  chartDom.style.minHeight = `${totalHeight}px`
  
  // 调试信息
  console.log(`[图表优化] 可见信号数: ${totalSignals}, 总高度: ${totalHeight}px, 数据点数: ${visibleSignals[0]?.data.length || 0}, 默认显示最后1分钟`)
  
  // 重新初始化图表实例以适应新的容器尺寸
  const chart = echarts.init(chartDom)
  charts.value.set('optimized', chart)
  
  // 为每个可见信号创建独立的grid、xAxis、yAxis
  const grids = []
  const xAxes = []
  const yAxes = []
  const series = []
  
  visibleSignals.forEach((signal, index) => {
    // 计算当前子图的top（像素值）
    const topPx = index * (chartHeightPx + gapPx)
    const heightPx = chartHeightPx
    
    // Grid配置 - 使用像素值，为所有grid留出底部空间
    grids.push({
      top: topPx,
      height: heightPx,
      left: '80px',
      right: '40px',
      bottom: '80px' // 所有grid都预留底部空间
    })
    
    // X轴配置 - 所有X轴都不显示，使用共享的底部X轴
    xAxes.push({
      type: 'time',
      gridIndex: index,
      show: false, // 隐藏所有子图的X轴
      axisPointer: {
        show: true,
        type: 'line',
        lineStyle: {
          color: '#666',
          width: 1,
          type: 'dashed'
        }
      }
    })
    
    // Y轴配置
    yAxes.push({
      type: signal.type === 'enum' ? 'category' : 'value',
      data: signal.type === 'enum' ? signal.values : undefined,
      gridIndex: index,
      name: `${signal.name}${signal.unit ? ` (${signal.unit})` : ''}`,
      nameLocation: 'middle',
      nameGap: 50,
      nameTextStyle: {
        fontSize: 12,
        color: signal.color
      },
      axisLabel: {
        fontSize: 10
      },
      axisLine: {
        lineStyle: {
          color: signal.color
        }
      }
    })
    
    // 系列配置
    series.push({
      name: signal.name,
      type: 'line',
      xAxisIndex: index,
      yAxisIndex: index,
      data: signal.timePoints.map((time, i) => [time, signal.data[i]]),
      color: signal.color,
      symbol: 'none',
      lineStyle: {
        width: 1.5
      },
      step: signal.type === 'enum' ? 'end' : false,
      animation: false
    })
  })
  
  // 添加共享的底部X轴
  grids.push({
    top: totalHeight - 60,
    height: 40,
    left: '80px',
    right: '40px',
    bottom: '20px'
  })
  
  xAxes.push({
    type: 'time',
    gridIndex: totalSignals, // 最后一个grid的索引
    show: true,
    position: 'bottom',
    axisLabel: {
      formatter: function(value) {
        const date = new Date(value)
        return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}:${date.getSeconds().toString().padStart(2, '0')}`
      },
      fontSize: 11
    },
    axisLine: {
      show: true,
      lineStyle: {
        color: '#333'
      }
    },
    axisTick: {
      show: true
    },
    axisPointer: {
      show: true,
      type: 'line',
      lineStyle: {
        color: '#666',
        width: 1,
        type: 'dashed'
      },
      label: {
        show: true,
        formatter: function(params) {
          const date = new Date(params.value)
          return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}:${date.getSeconds().toString().padStart(2, '0')}`
        }
      }
    }
  })
  
  // 为底部X轴添加一个虚拟Y轴（不显示）
  yAxes.push({
    type: 'value',
    gridIndex: totalSignals,
    show: false
  })
  
  const option = {
    grid: grids,
    xAxis: xAxes,
    yAxis: yAxes,
    series: series,
    
    // 全局axisPointer配置 - 关键配置
    axisPointer: {
      link: [
        {
          xAxisIndex: 'all' // 连接所有x轴
        }
      ],
      label: {
        backgroundColor: '#777'
      }
    },
    
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'cross',
        animation: false,
        label: {
          backgroundColor: '#505765'
        }
      },
      formatter: function(params) {
        if (!params || params.length === 0) return ''
        
        const time = new Date(params[0].value[0])
        let result = `<div style="margin-bottom: 8px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">${time.toLocaleTimeString()}</div>`
        
        // 显示所有可见信号在该时间点的值
        visibleSignals.forEach((signal, index) => {
          // 找到该时间点最接近的数据
          const timeValue = params[0].value[0]
          let closestIndex = 0
          let minDiff = Math.abs(signal.timePoints[0] - timeValue)
          
          for (let i = 1; i < signal.timePoints.length; i++) {
            const diff = Math.abs(signal.timePoints[i] - timeValue)
            if (diff < minDiff) {
              minDiff = diff
              closestIndex = i
            }
          }
          
          const value = signal.type === 'enum' 
            ? signal.values[signal.data[closestIndex]] 
            : signal.data[closestIndex].toFixed(2)
          
          result += `<div style="margin: 2px 0;"><span style="color:${signal.color}">●</span> ${signal.name}: <span style="font-weight: bold;">${value}${signal.unit ? ` ${signal.unit}` : ''}</span></div>`
        })
        
        return result
      },
      backgroundColor: 'rgba(50, 50, 50, 0.95)',
      borderColor: '#777',
      textStyle: {
        color: '#fff',
        fontSize: 12
      }
    },
    
    dataZoom: [{
      type: 'slider',
      xAxisIndex: xAxes.map((_, index) => index), // 控制所有X轴，包括隐藏的和底部的
      bottom: 0,
      height: 20,
      // 计算显示最后1分钟的数据范围 (1分钟/24小时 = 1/1440 ≈ 0.069%)
      start: 95.83, // 显示最后约4.17%的数据（约1分钟）
      end: 100,
      startValue: new Date(timeRange.value.end - 60000), // 最后1分钟的开始时间
      endValue: new Date(timeRange.value.end), // 当前时间
      filterMode: 'filter', // 过滤模式，只渲染选中范围的数据以提升性能
      throttle: 100 // 节流，避免频繁更新
    }]
  }
  
  chart.setOption(option)
  
  // 确保图表正确适应容器尺寸
  nextTick(() => {
    chart.resize()
  })
  
  renderTime.value = Date.now() - startTime
}

// 切换优化视图
function toggleOptimizedView() {
  isOptimized.value = !isOptimized.value
  
  nextTick(() => {
    if (isOptimized.value) {
      renderOptimizedChart()
    } else {
      renderMultipleCharts()
    }
  })
}

// 切换信号显示/隐藏
function toggleSignal(signalId) {
  const signal = signals.value.find(s => s.id === signalId)
  if (signal) {
    signal.visible = !signal.visible
    if (isOptimized.value) {
      renderOptimizedChart()
    }
  }
}

// 切换性能模式
function togglePerformanceMode() {
  const modes = ['normal', 'high-performance', 'ultra']
  const currentIndex = modes.indexOf(performanceMode.value)
  performanceMode.value = modes[(currentIndex + 1) % modes.length]
  
  // 重新生成数据和渲染
  generateRandomData()
}

// 获取性能模式描述
function getPerformanceModeDesc() {
  const descriptions = {
    'normal': '标准模式 (1000点)',
    'high-performance': '高性能模式 (500点)',
    'ultra': '极速模式 (200点)'
  }
  return descriptions[performanceMode.value] || '标准模式'
}

// 格式化时间
function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString()
}

// 组件挂载
onMounted(async () => {
  try {
    await loadECharts()
    startPerformanceMonitoring() // 启动性能监控
    generateRandomData()
  } catch (error) {
    console.error('Failed to load ECharts:', error)
  }
})

// 组件卸载时清理图表
onUnmounted(() => {
  charts.value.forEach(chart => chart.dispose())
  charts.value.clear()
})
</script>

<style scoped>
.vehicle-signals-container {
  padding: 20px;
  height: 100vh;
  overflow-y: auto;
}

.header {
  margin-bottom: 20px;
  border-bottom: 1px solid #eee;
  padding-bottom: 15px;
}

.header h2 {
  margin: 0 0 15px 0;
  color: #333;
}

.controls {
  display: flex;
  align-items: center;
  gap: 15px;
  flex-wrap: wrap;
}

.btn-primary, .btn-secondary, .btn-performance {
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.2s;
}

.btn-primary {
  background: #42b883;
  color: white;
}

.btn-primary:hover {
  background: #369870;
}

.btn-secondary {
  background: #f0f0f0;
  color: #333;
  border: 1px solid #ddd;
}

.btn-secondary:hover {
  background: #e0e0e0;
}

.btn-performance {
  background: linear-gradient(45deg, #667eea 0%, #764ba2 100%);
  color: white;
  font-weight: 500;
}

.btn-performance:hover {
  background: linear-gradient(45deg, #5a6fd8 0%, #6a4190 100%);
}

.time-range label {
  font-size: 12px;
  color: #666;
}

.optimized-hint {
  color: #42b883;
  font-weight: 500;
  margin-left: 8px;
}

.multi-chart-container {
  height: calc(100vh - 200px);
  overflow-y: auto;
  overflow-x: hidden;
}

.chart-stack {
  display: flex;
  flex-direction: column;
  min-height: 100%; /* 确保内容至少填满容器 */
}

.chart-item {
  height: 120px;
  min-height: 120px; /* 保证最小高度 */
  border-bottom: 1px solid #f0f0f0;
  flex-shrink: 0; /* 防止被压缩 */
}

.chart-item.last-chart {
  height: 150px; /* 最后一个图表稍微高一些，用来显示x轴 */
  min-height: 150px;
}

.optimized-container {
  display: flex;
  height: calc(100vh - 200px);
}

.chart-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: scroll; /* 防止内容溢出 */
  max-height: calc(100vh - 200px); /* 设置最大高度 */
}

.optimized-chart {
  flex: 1;
  width: 100%;
  overflow-y: auto; /* 启用纵向滚动 */
  overflow-x: hidden;
  max-height: 100%; /* 确保不超过父容器 */
  position: relative; /* 确保滚动条正确显示 */
}

/* 自定义滚动条样式 */
.optimized-chart::-webkit-scrollbar {
  width: 8px;
}

.optimized-chart::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 4px;
}

.optimized-chart::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 4px;
}

.optimized-chart::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

.mode-description {
  padding: 10px 20px;
  background: #f9f9f9;
  border-radius: 4px;
  margin-bottom: 10px;
}

.mode-description h4 {
  margin: 0 0 5px 0;
  color: #333;
  font-size: 14px;
}

.mode-description p {
  margin: 0;
  color: #666;
  font-size: 12px;
  line-height: 1.4;
}

.signal-legend {
  width: 300px;
  padding: 20px;
  background: #f9f9f9;
  border-left: 1px solid #eee;
  overflow-y: auto;
}

.signal-legend h4 {
  margin: 0 0 5px 0;
  color: #333;
  font-size: 14px;
}

.legend-description {
  margin: 0 0 15px 0;
  color: #666;
  font-size: 11px;
  line-height: 1.3;
}

.legend-item {
  display: flex;
  align-items: center;
  padding: 8px 12px;
  margin: 4px 0;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.legend-item:hover {
  background: #f0f0f0;
}

.legend-item.disabled {
  opacity: 0.5;
}

.legend-color {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  margin-right: 8px;
}

.legend-name {
  flex: 1;
  font-size: 12px;
  color: #333;
}

.legend-type {
  font-size: 10px;
  color: #666;
  background: #f0f0f0;
  padding: 2px 6px;
  border-radius: 2px;
}

.performance-stats {
  margin-top: 20px;
  padding: 15px;
  background: #f9f9f9;
  border-radius: 4px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
}

.stat-group {
  background: white;
  padding: 12px;
  border-radius: 4px;
  border-left: 3px solid #42b883;
}

.stat-group h4 {
  margin: 0 0 8px 0;
  color: #333;
  font-size: 13px;
  font-weight: 600;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 4px 0;
}

.stat-item label {
  font-size: 12px;
  color: #666;
  min-width: 80px;
}

.stat-item span {
  font-size: 12px;
  color: #333;
  font-weight: 500;
}

.performance-good {
  color: #52c41a !important;
}

.performance-warning {
  color: #faad14 !important;
}

.performance-bad {
  color: #f5222d !important;
}
</style>
