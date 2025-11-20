<template>
  <div class="notification-node" @click="onNodeClick">
    <div class="node-header">
      <div class="node-icon">
        <BellOutlined />
      </div>
      <div class="node-title">
        <span class="label">{{ data.label }}</span>
        <span class="type-badge notification">通知</span>
      </div>
    </div>
    
    <div class="node-content">
      <p class="description">{{ data.description }}</p>
      <div class="config-preview" v-if="data.config">
        <div class="config-item">
          <span class="key">通知类型:</span>
          <span class="value">{{ getNotificationTypeName(data.config.notificationType) }}</span>
        </div>
        <div class="config-item">
          <span class="key">优先级:</span>
          <span class="value" :class="`priority-${data.config.priority}`">
            {{ getPriorityName(data.config.priority) }}
          </span>
        </div>
        <div class="config-item" v-if="data.config.recipients?.length">
          <span class="key">接收者:</span>
          <span class="value">{{ data.config.recipients.length }} 人</span>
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
  </div>
</template>

<script setup>
import { defineProps, defineEmits } from 'vue'
import { Handle } from '@vue-flow/core'
import { BellOutlined, PlusOutlined, DeleteOutlined } from '@ant-design/icons-vue'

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

function getNotificationTypeName(type) {
  const typeNames = {
    email: '邮件',
    sms: '短信',
    push: '推送',
    webhook: 'Webhook',
    dingtalk: '钉钉'
  }
  return typeNames[type] || type
}

function getPriorityName(priority) {
  const priorityNames = {
    low: '低',
    medium: '中',
    high: '高',
    critical: '紧急'
  }
  return priorityNames[priority] || priority
}
</script>

<style scoped>
.notification-node {
  min-width: 220px;
  background: linear-gradient(135deg, #1890ff 0%, #096dd9 100%);
  border-radius: 10px;
  box-shadow: 0 6px 24px rgba(24, 144, 255, 0.3);
  color: #fff;
  position: relative;
  cursor: pointer;
  transition: all 0.3s ease;
}

.notification-node:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 32px rgba(24, 144, 255, 0.4);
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

.type-badge.notification {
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

.priority-low {
  color: #52c41a;
}

.priority-medium {
  color: #faad14;
}

.priority-high {
  color: #ff7a45;
}

.priority-critical {
  color: #ff4d4f;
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

.notification-node:hover .node-actions {
  opacity: 1;
}

.target-handle {
  width: 10px;
  height: 10px;
  background: #1890ff;
  border: 2px solid #fff;
  top: -5px;
}
</style>
