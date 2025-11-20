<template>
  <div class="table-component" :style="componentStyle">
    <div class="component-header" v-if="config.title">
      <h4>{{ config.title }}</h4>
    </div>
    <a-table
      :columns="tableColumns"
      :data-source="tableData"
      :pagination="paginationConfig"
      :bordered="config.tableConfig.features.bordered"
      :size="config.tableConfig.features.size"
      :show-header="config.tableConfig.features.showHeader"
      :scroll="config.tableConfig.features.scroll"
      :row-class-name="getRowClassName"
    >
      <template #bodyCell="{ column, record, text }">
        <span v-if="column.render === 'tag'">
          <a-tag :color="getTagColor(text)">{{ text }}</a-tag>
        </span>
        <a v-else-if="column.render === 'link'" @click="handleLinkClick(record, column)">
          {{ text }}
        </a>
        <span v-else-if="column.render === 'date'">
          {{ formatDate(text) }}
        </span>
        <span v-else-if="column.render === 'number'">
          {{ formatNumber(text) }}
        </span>
        <span v-else>{{ text }}</span>
      </template>
    </a-table>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { Table, Tag } from 'ant-design-vue'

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

const emit = defineEmits(['linkClick', 'paginationChange'])

// 计算样式
const componentStyle = computed(() => ({
  width: '100%',
  height: '100%',
  border: '1px solid #e8e8e8',
  borderRadius: '6px',
  backgroundColor: '#fff',
  padding: '16px'
}))

// 表格列配置
const tableColumns = computed(() => {
  return props.config.tableConfig.columns.map(col => ({
    ...col,
    sorter: col.sorter ? (a, b) => {
      const aVal = a[col.dataIndex]
      const bVal = b[col.dataIndex]
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return aVal - bVal
      }
      return String(aVal).localeCompare(String(bVal))
    } : false,
    filters: col.filterable ? generateFilters(col.dataIndex) : undefined,
    onFilter: col.filterable ? (value, record) => {
      return String(record[col.dataIndex]).includes(value)
    } : undefined
  }))
})

// 表格数据
const tableData = computed(() => {
  return props.data.map((item, index) => ({
    ...item,
    key: item.id || index
  }))
})

// 分页配置
const paginationConfig = computed(() => {
  const pagination = props.config.tableConfig.dataSource.pagination
  if (!pagination) return false
  
  return {
    current: pagination.current,
    pageSize: pagination.pageSize,
    total: pagination.total || props.data.length,
    showSizeChanger: pagination.showSizeChanger,
    showQuickJumper: pagination.showQuickJumper,
    showTotal: (total, range) => `第 ${range[0]}-${range[1]} 条，共 ${total} 条`,
    onChange: (page, pageSize) => {
      emit('paginationChange', { page, pageSize })
    }
  }
})

// 生成筛选选项
const generateFilters = (dataIndex) => {
  const values = [...new Set(props.data.map(item => item[dataIndex]))]
  return values.map(value => ({
    text: String(value),
    value: String(value)
  }))
}

// 获取行样式类名
const getRowClassName = (record, index) => {
  const { striped } = props.config.tableConfig.features
  return striped && index % 2 === 1 ? 'table-row-striped' : ''
}

// 获取标签颜色
const getTagColor = (text) => {
  const colors = ['blue', 'green', 'orange', 'red', 'purple', 'cyan']
  const hash = text.toString().split('').reduce((a, b) => {
    a = ((a << 5) - a) + b.charCodeAt(0)
    return a & a
  }, 0)
  return colors[Math.abs(hash) % colors.length]
}

// 处理链接点击
const handleLinkClick = (record, column) => {
  emit('linkClick', { record, column })
}

// 格式化日期
const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN')
}

// 格式化数字
const formatNumber = (num) => {
  if (num === null || num === undefined) return '-'
  return Number(num).toLocaleString()
}
</script>

<style scoped>
.table-component {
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

:deep(.table-row-striped) {
  background-color: #fafafa;
}

:deep(.ant-table) {
  flex: 1;
}
</style>