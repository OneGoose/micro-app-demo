<template>
  <div class="home">
    <h1>子应用1 - 首页</h1>
    <nav>
      <router-link to="/">首页</router-link>
      <router-link to="/about">关于</router-link>
      <router-link to="/profile">个人中心</router-link>
      <router-link to="/vehicle-signals">车辆信号</router-link>
    </nav>
    <div class="content">
      <p>这是子应用1的首页</p>
      <input v-model="message" placeholder="输入内容测试保活功能" />
      <p>输入的内容：{{ message }}</p>
      <button @click="count++">点击次数：{{ count }}</button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const message = ref('')
const count = ref(0)
</script>

<style scoped>
.home {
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
input {
  margin: 10px 0;
  padding: 8px;
  width: 200px;
}
button {
  margin: 10px 0;
  padding: 8px 16px;
  background: #42b883;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}
</style>
