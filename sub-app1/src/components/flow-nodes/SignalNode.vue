<template>
  <div class="signal-node" @click="onNodeClick">
    <div class="node-header">
      <div class="node-icon">
        <ThunderboltOutlined />
      </div>
      <div class="node-title">
        <span class="label">{{ data.label }}</span>
        <span class="type-badge signal">信号</span>
      </div>
    </div>
    
    <div class="node-content">
      <p class="description">{{ data.description }}</p>
      <div class="config-preview" v-if="data.config">
        <div class="config-item">
          <span class="key">信号类型:</span>
          <span class="value">{{ getSignalTypeName(data.config.signalType) }}</span>
        </div>
        <div class="config-item">
          <span class="key">条件:</span>
          <span class="value">
            {{ data.config.operator }} {{ data.config.threshold }} {{ data.config.unit }}
          </span>
        </div>
      </div>
    </div>
    
    <div class="node-actions">
      <a-tooltip title="添加子节点">
        <a-button 
          type="primary" 
          size="small" 
          shape="circle"
          @click.stop="$emit('add-child', nodeId)"
        >
          <PlusOutlined />
        </a-button>
      </a-tooltip>
      
      <a-tooltip title="删除节点">
        <a-button 
          danger 
          size="small" 
          shape="circle"
          @click.stop="$emit('delete-node', nodeId)"
        >
          <DeleteOutlined />
        </a-button>
      </a-tooltip>
    </div>
    
    <!-- 连接点 -->
    <Handle type="target" position="top" class="target-handle" />
    <Handle type="source" position="bottom" class="source-handle" />
  </div>
</template>

<script setup>
import { defineProps, defineEmits } from 'vue'
import { Handle } from '@vue-flow/core'
import { ThunderboltOutlined, PlusOutlined, DeleteOutlined } from '@ant-design/icons-vue'

const props = defineProps({
  data: {
    type: Object,
    required: true
  },
  nodeId: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['add-child', 'delete-node'])

function onNodeClick() {
  // 双击编辑
}

function getSignalTypeName(type) {
  const typeNames = {
    speed: '车速',
    temperature: '温度',
    pressure: '压力',
    voltage: '电压',
    fuel: '油量'
  }
  return typeNames[type] || type
}
</script>

<style scoped>
.signal-node {
  min-width: 220px;
  background: linear-gradient(135deg, #ffa940 0%, #fa8c16 100%);
  border-radius: 10px;
  box-shadow: 0 6px 24px rgba(255, 169, 64, 0.3);
  color: #fff;
  position: relative;
  cursor: pointer;
  transition: all 0.3s ease;
}

.signal-node:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 32px rgba(255, 169, 64, 0.4);
}

.node-header {
  display: flex;
  align-items: center;
  padding: 10px 14px 6px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.2);
}

.node-icon {
  font-size: 18px;
  margin-right: 10px;
  background: rgba(255, 255, 255, 0.2);
  width: 32px;
  height: 32px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.node-title {
  flex: 1;
}

.label {
  display: block;
  font-weight: 600;
  font-size: 13px;
  margin-bottom: 3px;
}

.type-badge {
  display: inline-block;
  padding: 2px 6px;
  border-radius: 8px;
  font-size: 9px;
  font-weight: 500;
  text-transform: uppercase;
}

.type-badge.signal {
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
}

.node-content {
  padding: 6px 14px 10px;
}

.description {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.8);
  margin: 0 0 6px 0;
  line-height: 1.3;
}

.config-preview {
  font-size: 10px;
}

.config-item {
  display: flex;
  justify-content: space-between;
  margin-bottom: 3px;
}

.key {
  color: rgba(255, 255, 255, 0.7);
}

.value {
  font-weight: 500;
}

.node-actions {
  position: absolute;
  top: -10px;
  right: -10px;
  display: flex;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.3s;
}

.signal-node:hover .node-actions {
  opacity: 1;
}

.target-handle {
  width: 10px;
  height: 10px;
  background: #1890ff;
  border: 2px solid #fff;
  top: -5px;
}

.source-handle {
  width: 10px;
  height: 10px;
  background: #1890ff;
  border: 2px solid #fff;
  bottom: -5px;
}
</style>
