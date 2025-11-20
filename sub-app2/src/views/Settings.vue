<template>
  <div class="settings">
    <h1>子应用2 - 设置页面</h1>
    <nav>
      <router-link to="/">仪表盘</router-link>
      <router-link to="/settings">设置</router-link>
      <router-link to="/reports">报告</router-link>
    </nav>
    <div class="content">
      <div class="setting-group">
        <h3>通用设置</h3>
        <div class="setting-item">
          <label>
            <input type="checkbox" v-model="settings.notifications" />
            启用通知
          </label>
        </div>
        <div class="setting-item">
          <label>
            <input type="checkbox" v-model="settings.darkMode" />
            深色模式
          </label>
        </div>
        <div class="setting-item">
          <label>语言：</label>
          <select v-model="settings.language">
            <option value="zh">中文</option>
            <option value="en">English</option>
          </select>
        </div>
      </div>
      
      <div class="setting-group">
        <h3>个人设置</h3>
        <div class="setting-item">
          <label>显示名称：</label>
          <input v-model="settings.displayName" />
        </div>
        <div class="setting-item">
          <label>主题色：</label>
          <input type="color" v-model="settings.themeColor" />
        </div>
      </div>
      
      <div class="current-settings">
        <h4>当前设置：</h4>
        <pre>{{ JSON.stringify(settings, null, 2) }}</pre>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive } from 'vue'

const settings = reactive({
  notifications: true,
  darkMode: false,
  language: 'zh',
  displayName: '用户2',
  themeColor: '#1976d2'
})
</script>

<style scoped>
.settings {
  padding: 20px;
}
nav {
  margin: 20px 0;
}
nav a {
  margin-right: 10px;
  padding: 8px 16px;
  text-decoration: none;
  background: #1976d2;
  color: white;
  border-radius: 4px;
}
nav a.router-link-active {
  background: #1565c0;
}
.setting-group {
  margin: 30px 0;
  padding: 20px;
  background: #f9f9f9;
  border-radius: 8px;
}
.setting-item {
  margin: 15px 0;
}
label {
  display: inline-block;
  margin-right: 10px;
}
input, select {
  padding: 6px;
}
.current-settings {
  margin-top: 30px;
}
pre {
  background: #f5f5f5;
  padding: 15px;
  border-radius: 4px;
  overflow: auto;
}
</style>
