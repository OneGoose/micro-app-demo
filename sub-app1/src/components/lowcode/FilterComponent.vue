<template>
  <div class="filter-component" :style="componentStyle">
    <div class="component-header" v-if="config.title">
      <h4>{{ config.title }}</h4>
    </div>
    <a-form
      :model="filterForm"
      :layout="formLayout"
      @finish="handleSubmit"
      @valuesChange="handleValuesChange"
    >
      <template v-for="filter in config.filterConfig.filters" :key="filter.key">
        <!-- 文本输入框 -->
        <a-form-item 
          v-if="filter.type === 'input'"
          :label="filter.label"
          :name="filter.key"
          :rules="getFieldRules(filter)"
        >
          <a-input
            v-model:value="filterForm[filter.key]"
            :placeholder="filter.placeholder"
            allow-clear
          />
        </a-form-item>
        
        <!-- 数字输入框 -->
        <a-form-item 
          v-else-if="filter.type === 'number'"
          :label="filter.label"
          :name="filter.key"
          :rules="getFieldRules(filter)"
        >
          <a-input-number
            v-model:value="filterForm[filter.key]"
            :placeholder="filter.placeholder"
            style="width: 100%"
          />
        </a-form-item>
        
        <!-- 下拉选择 -->
        <a-form-item 
          v-else-if="filter.type === 'select'"
          :label="filter.label"
          :name="filter.key"
          :rules="getFieldRules(filter)"
        >
          <a-select
            v-model:value="filterForm[filter.key]"
            :placeholder="filter.placeholder"
            allow-clear
          >
            <a-select-option 
              v-for="option in filter.options" 
              :key="option.value" 
              :value="option.value"
            >
              {{ option.label }}
            </a-select-option>
          </a-select>
        </a-form-item>
        
        <!-- 日期选择 -->
        <a-form-item 
          v-else-if="filter.type === 'date'"
          :label="filter.label"
          :name="filter.key"
          :rules="getFieldRules(filter)"
        >
          <a-date-picker
            v-model:value="filterForm[filter.key]"
            :placeholder="filter.placeholder"
            style="width: 100%"
          />
        </a-form-item>
        
        <!-- 日期范围选择 -->
        <a-form-item 
          v-else-if="filter.type === 'dateRange'"
          :label="filter.label"
          :name="filter.key"
          :rules="getFieldRules(filter)"
        >
          <a-range-picker
            v-model:value="filterForm[filter.key]"
            :placeholder="['开始日期', '结束日期']"
            style="width: 100%"
          />
        </a-form-item>
      </template>
      
      <!-- 操作按钮 -->
      <a-form-item v-if="!config.filterConfig.autoSubmit">
        <a-space>
          <a-button type="primary" html-type="submit">
            {{ config.filterConfig.submitText || '查询' }}
          </a-button>
          <a-button @click="handleReset">
            {{ config.filterConfig.resetText || '重置' }}
          </a-button>
        </a-space>
      </a-form-item>
    </a-form>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { Form, Input, InputNumber, Select, DatePicker, Button, Space } from 'ant-design-vue'

const props = defineProps({
  config: {
    type: Object,
    required: true
  },
  modelValue: {
    type: Object,
    default: () => ({})
  }
})

const emit = defineEmits(['update:modelValue', 'submit', 'reset', 'change'])

// 表单数据
const filterForm = reactive({})

// 计算样式
const componentStyle = computed(() => ({
  width: '100%',
  height: 'auto',
  border: '1px solid #e8e8e8',
  borderRadius: '6px',
  backgroundColor: '#fff',
  padding: '16px'
}))

// 表单布局
const formLayout = computed(() => {
  const layout = props.config.filterConfig.layout
  if (layout === 'inline') return 'inline'
  if (layout === 'vertical') return 'vertical'
  return 'horizontal'
})

// 初始化表单
onMounted(() => {
  initializeForm()
})

// 初始化表单数据
const initializeForm = () => {
  props.config.filterConfig.filters.forEach(filter => {
    if (filter.defaultValue !== undefined) {
      filterForm[filter.key] = filter.defaultValue
    } else if (props.modelValue[filter.key] !== undefined) {
      filterForm[filter.key] = props.modelValue[filter.key]
    }
  })
}

// 获取字段验证规则
const getFieldRules = (filter) => {
  const rules = []
  if (filter.required) {
    rules.push({
      required: true,
      message: `请输入${filter.label}`
    })
  }
  return rules
}

// 处理表单提交
const handleSubmit = () => {
  const formData = { ...filterForm }
  emit('update:modelValue', formData)
  emit('submit', formData)
}

// 处理表单重置
const handleReset = () => {
  // 重置为默认值
  Object.keys(filterForm).forEach(key => {
    const filter = props.config.filterConfig.filters.find(f => f.key === key)
    if (filter && filter.defaultValue !== undefined) {
      filterForm[key] = filter.defaultValue
    } else {
      delete filterForm[key]
    }
  })
  
  const formData = { ...filterForm }
  emit('update:modelValue', formData)
  emit('reset', formData)
}

// 处理字段值变化
const handleValuesChange = (changedFields, allFields) => {
  const formData = { ...allFields }
  emit('update:modelValue', formData)
  emit('change', formData)
  
  // 自动提交
  if (props.config.filterConfig.autoSubmit) {
    setTimeout(() => {
      emit('submit', formData)
    }, 300) // 防抖
  }
}

// 监听外部数据变化
watch(() => props.modelValue, (newVal) => {
  Object.keys(newVal).forEach(key => {
    filterForm[key] = newVal[key]
  })
}, { deep: true })
</script>

<style scoped>
.filter-component {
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

:deep(.ant-form-inline .ant-form-item) {
  margin-right: 16px;
  margin-bottom: 16px;
}
</style>