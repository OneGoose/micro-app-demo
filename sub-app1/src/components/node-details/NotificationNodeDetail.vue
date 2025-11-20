<template>
  <div class="notification-node-detail">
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
      
      <a-divider>通知配置</a-divider>
      
      <a-form-item label="通知类型">
        <a-select v-model:value="data.config.notificationType" style="width: 100%">
          <a-select-option value="email">邮件通知</a-select-option>
          <a-select-option value="sms">短信通知</a-select-option>
          <a-select-option value="push">推送通知</a-select-option>
          <a-select-option value="webhook">Webhook</a-select-option>
          <a-select-option value="dingtalk">钉钉通知</a-select-option>
          <a-select-option value="wechat">微信通知</a-select-option>
        </a-select>
      </a-form-item>
      
      <a-form-item label="优先级">
        <a-select v-model:value="data.config.priority" style="width: 100%">
          <a-select-option value="low">
            <a-tag color="green">低</a-tag>
            普通通知
          </a-select-option>
          <a-select-option value="medium">
            <a-tag color="orange">中</a-tag>
            重要通知
          </a-select-option>
          <a-select-option value="high">
            <a-tag color="red">高</a-tag>
            紧急通知
          </a-select-option>
          <a-select-option value="critical">
            <a-tag color="purple">紧急</a-tag>
            严重告警
          </a-select-option>
        </a-select>
      </a-form-item>
      
      <a-form-item label="接收者">
        <a-select
          v-model:value="data.config.recipients"
          mode="tags"
          style="width: 100%"
          placeholder="请输入接收者（邮箱、手机号等）"
          :token-separators="[',', ';']"
        >
          <!-- 预设一些常用接收者 -->
          <a-select-option value="admin@company.com">管理员</a-select-option>
          <a-select-option value="alert@company.com">告警组</a-select-option>
          <a-select-option value="13800138000">运维手机</a-select-option>
        </a-select>
        <template #extra>
          支持多个接收者，用逗号或分号分隔
        </template>
      </a-form-item>
      
      <a-form-item label="通知模板">
        <a-select v-model:value="data.config.template" style="width: 100%">
          <a-select-option value="default">默认模板</a-select-option>
          <a-select-option value="simple">简洁模板</a-select-option>
          <a-select-option value="detailed">详细模板</a-select-option>
          <a-select-option value="custom">自定义模板</a-select-option>
        </a-select>
      </a-form-item>
      
      <a-form-item v-if="data.config.template === 'custom'" label="自定义内容">
        <a-textarea 
          v-model:value="data.config.customContent" 
          placeholder="请输入自定义通知内容，支持变量：{vehicleId}, {alertTime}, {alertType}, {alertValue}"
          :rows="4"
        />
      </a-form-item>
      
      <a-row :gutter="16">
        <a-col :span="12">
          <a-form-item label="重试次数">
            <a-input-number 
              v-model:value="data.config.retryCount" 
              style="width: 100%"
              :min="0"
              :max="5"
            />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="重试间隔 (秒)">
            <a-input-number 
              v-model:value="data.config.retryInterval" 
              style="width: 100%"
              :min="10"
              :step="10"
            />
          </a-form-item>
        </a-col>
      </a-row>
      
      <a-form-item label="静默期 (分钟)">
        <a-input-number 
          v-model:value="data.config.silencePeriod" 
          style="width: 100%"
          :min="0"
          :step="5"
        />
        <template #extra>
          同一告警在静默期内不会重复发送
        </template>
      </a-form-item>
      
      <a-form-item label="工作时间限制">
        <a-switch 
          v-model:checked="data.config.workTimeOnly"
          checked-children="启用"
          un-checked-children="禁用"
        />
        <template #extra>
          仅在工作时间发送通知（9:00-18:00）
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
if (!props.data.config.recipients) {
  props.data.config.recipients = []
}
if (!props.data.config.template) {
  props.data.config.template = 'default'
}
if (!props.data.config.retryCount) {
  props.data.config.retryCount = 3
}
if (!props.data.config.retryInterval) {
  props.data.config.retryInterval = 30
}
if (!props.data.config.silencePeriod) {
  props.data.config.silencePeriod = 10
}
if (props.data.config.workTimeOnly === undefined) {
  props.data.config.workTimeOnly = false
}
if (props.data.config.enabled === undefined) {
  props.data.config.enabled = true
}
</script>

<style scoped>
.notification-node-detail {
  padding: 16px 0;
}
</style>
