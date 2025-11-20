<template>
  <div class="chart-component" :style="componentStyle">
    <div class="component-header" v-if="config.title">
      <h4>{{ config.title }}</h4>
    </div>
    <div class="chart-container" ref="chartRef" :style="{ height: chartHeight }"></div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, nextTick, computed } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  config: {
    type: Object,
    required: true
  },
  data: {
    type: Array,
    default: () => []
  }
})

const chartRef = ref(null)
let chartInstance = null

// 计算样式
const componentStyle = computed(() => ({
  width: '100%',
  height: '100%',
  border: '1px solid #e8e8e8',
  borderRadius: '6px',
  backgroundColor: '#fff',
  padding: '16px'
}))

const chartHeight = computed(() => {
  const headerHeight = props.config.title ? 40 : 0
  return `calc(100% - ${headerHeight}px)`
})

// 初始化图表
onMounted(() => {
  nextTick(() => {
    if (chartRef.value) {
      chartInstance = echarts.init(chartRef.value)
      updateChart()
      
      // 监听窗口大小变化
      window.addEventListener('resize', handleResize)
    }
  })
})

// 处理窗口大小变化
const handleResize = () => {
  if (chartInstance) {
    chartInstance.resize()
  }
}

// 更新图表
const updateChart = () => {
  if (!chartInstance || !props.data.length) return
  
  const { chartConfig } = props.config
  const { chartType, dataSource, options } = chartConfig
  
  // 处理数据
  const processedData = processData(props.data, dataSource.fields)
  
  // 构建ECharts配置
  const chartOptions = buildChartOptions(chartType, processedData, options)
  
  chartInstance.setOption(chartOptions, true)
}

// 处理数据
const processData = (rawData, fields) => {
  const { xAxis, yAxis, series } = fields
  
  const categories = [...new Set(rawData.map(item => item[xAxis]))]
  const seriesData = []
  
  if (series) {
    // 多系列数据
    const seriesNames = [...new Set(rawData.map(item => item[series]))]
    seriesNames.forEach(name => {
      const data = categories.map(category => {
        const item = rawData.find(d => d[xAxis] === category && d[series] === name)
        return item ? item[yAxis] : 0
      })
      seriesData.push({ name, data })
    })
  } else {
    // 单系列数据
    const data = categories.map(category => {
      const item = rawData.find(d => d[xAxis] === category)
      return item ? item[yAxis] : 0
    })
    seriesData.push({ name: yAxis, data })
  }
  
  return { categories, seriesData }
}

// 构建图表配置
const buildChartOptions = (chartType, processedData, customOptions) => {
  const { categories, seriesData } = processedData
  
  const baseOptions = {
    title: customOptions.title || {},
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'cross'
      },
      ...customOptions.tooltip
    },
    legend: {
      data: seriesData.map(s => s.name),
      ...customOptions.legend
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true,
      ...customOptions.grid
    },
    xAxis: {
      type: 'category',
      data: categories,
      ...customOptions.xAxis
    },
    yAxis: {
      type: 'value',
      ...customOptions.yAxis
    },
    series: seriesData.map(s => ({
      name: s.name,
      type: getEChartsType(chartType),
      data: s.data,
      smooth: chartType === 'area',
      areaStyle: chartType === 'area' ? {} : undefined
    })),
    color: customOptions.color || ['#1890ff', '#52c41a', '#faad14', '#f5222d', '#722ed1']
  }
  
  return { ...baseOptions, ...customOptions }
}

// 获取ECharts图表类型
const getEChartsType = (type) => {
  const typeMap = {
    'line': 'line',
    'bar': 'bar',
    'area': 'line',
    'pie': 'pie',
    'scatter': 'scatter'
  }
  return typeMap[type] || 'line'
}

// 监听数据变化
watch(() => props.data, updateChart, { deep: true })
watch(() => props.config, updateChart, { deep: true })

// 销毁图表
onUnmounted(() => {
  if (chartInstance) {
    chartInstance.dispose()
    chartInstance = null
  }
  window.removeEventListener('resize', handleResize)
})
</script>

<style scoped>
.chart-component {
  display: flex;
  flex-direction: column;
}

.component-header {
  margin-bottom: 16px;
}

.component-header h4 {
  margin: 0;
  color: #333;
  font-size: 16px;
  font-weight: 500;
}

.chart-container {
  flex: 1;
  min-height: 200px;
}
</style>