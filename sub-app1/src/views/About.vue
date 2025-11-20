<template>
  <div class="about">
    <h1>子应用1 - 关于页面</h1>
    <nav>
      <router-link to="/">首页</router-link>
      <router-link to="/about">关于</router-link>
      <router-link to="/profile">个人中心</router-link>
    </nav>
    <div class="content">
      <p>这是子应用1的关于页面</p>
      <textarea v-model="description" placeholder="编辑关于信息" rows="4"></textarea>
      <p>关于信息：{{ description }}</p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const description = ref('这是一个微前端子应用示例')
</script>

<style scoped>
.about {
  padding: 20px;
}
nav {
  margin: 20px 0;
}
nav a {
  margin-right: 10px;
  padding: 8px 16px;
  text-decoration: none;
  background: #42b883;
  color: white;
  border-radius: 4px;
}
nav a.router-link-active {
  background: #369870;
}
.content {
  margin-top: 20px;
}
textarea {
  margin: 10px 0;
  padding: 8px;
  width: 300px;
}
</style>
