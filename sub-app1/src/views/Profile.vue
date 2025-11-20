<template>
  <div class="profile">
    <h1>子应用1 - 个人中心</h1>
    <nav>
      <router-link to="/">首页</router-link>
      <router-link to="/about">关于</router-link>
      <router-link to="/profile">个人中心</router-link>
    </nav>
    <div class="content">
      <p>这是子应用1的个人中心页面</p>
      <form>
        <div>
          <label>用户名：</label>
          <input v-model="profile.username" />
        </div>
        <div>
          <label>邮箱：</label>
          <input v-model="profile.email" />
        </div>
        <div>
          <label>年龄：</label>
          <input v-model="profile.age" type="number" />
        </div>
      </form>
      <p>用户信息：{{ JSON.stringify(profile, null, 2) }}</p>
    </div>
  </div>
</template>

<script setup>
import { reactive } from 'vue'

const profile = reactive({
  username: 'user1',
  email: 'user1@example.com',
  age: 25
})
</script>

<style scoped>
.profile {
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
form div {
  margin: 10px 0;
}
label {
  display: inline-block;
  width: 80px;
}
input {
  padding: 4px 8px;
}
pre {
  background: #f5f5f5;
  padding: 10px;
  border-radius: 4px;
  margin-top: 10px;
}
</style>
