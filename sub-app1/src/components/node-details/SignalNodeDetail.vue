<template>
  <div class="signal-node-detail">
    <a-form layout="vertical">
      <a-form-item label="节点名称">
        <a-input v-model:value="data.label" placeholder="请输入节点名称" />
      </a-form-item>
      
      <a-form-item label="描述">
        <a-textarea 
          v-model:value="data.description" 
          placeholder="请输入节点描述"
          :rows="2"
        />
      </a-form-item>
      
      <a-divider>信号配置</a-divider>
      
      <a-form-item label="信号类型">
        <a-select v-model:value="data.config.signalType" style="width: 100%">
          <a-select-option value="speed">车速</a-select-option>
          <a-select-option value="temperature">温度</a-select-option>
          <a-select-option value="pressure">压力</a-select-option>
          <a-select-option value="voltage">电压</a-select-option>
          <a-select-option value="fuel">油量</a-select-option>
          <a-select-option value="rpm">转速</a-select-option>
        </a-select>
      </a-form-item>
      
      <a-row :gutter="16">
        <a-col :span="8">
          <a-form-item label="操作符">
            <a-select v-model:value="data.config.operator" style="width: 100%">
              <a-select-option value=">">&gt;</a-select-option>
              <a-select-option value=">=">&gt;=</a-select-option>
              <a-select-option value="<">&lt;</a-select-option>
              <a-select-option value="<=">&lt;=</a-select-option>
              <a-select-option value="==">==</a-select-option>
              <a-select-option value="!=">!=</a-select-option>
            </a-select>
          </a-form-item>
        </a-col>
        <a-col :span="10">
          <a-form-item label="阈值">
            <a-input-number 
              v-model:value="data.config.threshold" 
              style="width: 100%"
              :precision="2"
            />
          </a-form-item>
        </a-col>
        <a-col :span="6">
          <a-form-item label="单位">
            <a-input v-model:value="data.config.unit" placeholder="单位" />
          </a-form-item>
        </a-col>
      </a-row>
      
      <a-form-item label="检测间隔 (ms)">
        <a-input-number 
          v-model:value="data.config.checkInterval" 
          style="width: 100%"
          :min="100"
          :step="100"
        />
      </a-form-item>
      
      <a-form-item label="连续触发次数">
        <a-input-number 
          v-model:value="data.config.consecutiveCount" 
          style="width: 100%"
          :min="1"
          :max="10"
        />
        <template #extra>
          连续满足条件多少次后触发告警
        </template>
      </a-form-item>
      
      <a-form-item label="启用状态">
        <a-switch 
          v-model:checked="data.config.enabled"
          checked-children="启用"
          un-checked-children="禁用"
        />
      </a-form-item>
    </a-form>
  </div>
</template>

<script setup>
import { defineProps, defineEmits } from 'vue'

const props = defineProps({
  data: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['update:data'])

// 确保默认值
if (!props.data.config.checkInterval) {
  props.data.config.checkInterval = 1000
}
if (!props.data.config.consecutiveCount) {
  props.data.config.consecutiveCount = 1
}
if (props.data.config.enabled === undefined) {
  props.data.config.enabled = true
}
</script>

<style scoped>
.signal-node-detail {
  padding: 16px 0;
}
</style>
