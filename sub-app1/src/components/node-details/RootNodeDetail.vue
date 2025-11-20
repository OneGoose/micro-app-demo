<template>
  <div class="root-node-detail">
    <a-form layout="vertical">
      <a-form-item label="规则名称">
        <a-input v-model:value="data.config.name" placeholder="请输入规则名称" />
      </a-form-item>
      
      <a-form-item label="描述">
        <a-textarea 
          v-model:value="data.description" 
          placeholder="请输入规则描述"
          :rows="3"
        />
      </a-form-item>
      
      <a-form-item label="优先级">
        <a-select v-model:value="data.config.priority" style="width: 100%">
          <a-select-option value="low">低</a-select-option>
          <a-select-option value="medium">中</a-select-option>
          <a-select-option value="high">高</a-select-option>
          <a-select-option value="critical">紧急</a-select-option>
        </a-select>
      </a-form-item>
      
      <a-form-item label="状态">
        <a-switch 
          v-model:checked="data.config.enabled"
          checked-children="启用"
          un-checked-children="禁用"
        />
      </a-form-item>
      
      <a-form-item label="创建时间">
        <a-input :value="formatDate(data.config.createdAt)" disabled />
      </a-form-item>
    </a-form>
  </div>
</template>

<script setup>
import { defineProps, defineEmits, watch } from 'vue'

const props = defineProps({
  data: {
    type: Object,
    required: true
  }
})
watch(() => props.data, (newVal) => {
  console.log(newVal,'newValnewValnewVal');
  
}, { deep: true,immediate:true })

const emit = defineEmits(['update:data'])

function formatDate(timestamp) {
  if (!timestamp) return '未设置'
  return new Date(timestamp).toLocaleString('zh-CN')
}

// 确保默认值
if (!props.data.config.createdAt) {
  props.data.config.createdAt = Date.now()
}
</script>

<style scoped>
.root-node-detail {
  padding: 16px 0;
}
</style>
