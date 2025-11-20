<template>
  <div class="root-node" @click="onNodeClick">
    <div class="node-header">
      <div class="node-icon">
        <HomeOutlined />
      </div>
      <div class="node-title">
        <span class="label">{{ data.label }}</span>
        <span class="type-badge root">根节点</span>
      </div>
    </div>
    
    <div class="node-content">
      <p class="description">{{ data.description }}</p>
      <div class="config-preview" v-if="data.config">
        <div class="config-item">
          <span class="key">规则名称:</span>
          <span class="value">{{ data.config.name }}</span>
        </div>
        <div class="config-item">
          <span class="key">状态:</span>
          <span class="value" :class="data.config.enabled ? 'enabled' : 'disabled'">
            {{ data.config.enabled ? '启用' : '禁用' }}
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
      
      <a-tooltip title="编辑节点">
        <a-button 
          size="small" 
          shape="circle"
          @click.stop="onEdit"
        >
          <EditOutlined />
        </a-button>
      </a-tooltip>
    </div>
    
    <!-- 连接点 -->
    <Handle type="source" position="bottom" class="source-handle" />
  </div>
</template>

<script setup>
import { defineProps, defineEmits } from 'vue'
import { Handle } from '@vue-flow/core'
import { HomeOutlined, PlusOutlined, EditOutlined } from '@ant-design/icons-vue'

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

const emit = defineEmits(['add-child', 'edit-node'])

function onNodeClick() {
  // 双击编辑
}

function onEdit() {
  emit('edit-node', props.nodeId)
}
</script>

<style scoped>
.root-node {
  min-width: 240px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(102, 126, 234, 0.3);
  color: #fff;
  position: relative;
  cursor: pointer;
  transition: all 0.3s ease;
}

.root-node:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 48px rgba(102, 126, 234, 0.4);
}

.node-header {
  display: flex;
  align-items: center;
  padding: 12px 16px 8px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.2);
}

.node-icon {
  font-size: 20px;
  margin-right: 12px;
  background: rgba(255, 255, 255, 0.2);
  width: 36px;
  height: 36px;
  border-radius: 8px;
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
  font-size: 14px;
  margin-bottom: 4px;
}

.type-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 10px;
  font-weight: 500;
  text-transform: uppercase;
}

.type-badge.root {
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
}

.node-content {
  padding: 8px 16px 12px;
}

.description {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.8);
  margin: 0 0 8px 0;
  line-height: 1.4;
}

.config-preview {
  font-size: 11px;
}

.config-item {
  display: flex;
  justify-content: space-between;
  margin-bottom: 4px;
}

.key {
  color: rgba(255, 255, 255, 0.7);
}

.value {
  font-weight: 500;
}

.value.enabled {
  color: #52c41a;
}

.value.disabled {
  color: #ff4d4f;
}

.node-actions {
  position: absolute;
  top: -12px;
  right: -12px;
  display: flex;
  gap: 6px;
  opacity: 0;
  transition: opacity 0.3s;
}

.root-node:hover .node-actions {
  opacity: 1;
}

.source-handle {
  width: 12px;
  height: 12px;
  background: #1890ff;
  border: 2px solid #fff;
  bottom: -6px;
}
</style>
