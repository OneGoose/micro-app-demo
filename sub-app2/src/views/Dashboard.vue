<template>
  <div class="dashboard">
    <h1>子应用2 - 仪表盘</h1>
    <nav>
      <router-link to="/">仪表盘</router-link>
      <router-link to="/settings">设置</router-link>
      <router-link to="/reports">报告</router-link>
    </nav>
    <div class="content">
      <div class="cards">
        <div class="card">
          <h3>访问量</h3>
          <p class="number">{{ stats.visits }}</p>
          <button @click="stats.visits++">增加访问</button>
        </div>
        <div class="card">
          <h3>用户数</h3>
          <p class="number">{{ stats.users }}</p>
          <button @click="stats.users++">增加用户</button>
        </div>
        <div class="card">
          <h3>订单数</h3>
          <p class="number">{{ stats.orders }}</p>
          <button @click="stats.orders++">增加订单</button>
        </div>
      </div>
      <div class="note">
        <h4>备注：</h4>
        <textarea v-model="note" placeholder="记录一些信息" rows="3"></textarea>
        <p>当前备注：{{ note }}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'

const stats = reactive({
  visits: 1234,
  users: 89,
  orders: 45
})

const note = ref('')
</script>

<style scoped>
.dashboard {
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
.cards {
  display: flex;
  gap: 20px;
  margin: 20px 0;
}
.card {
  background: #f5f5f5;
  padding: 20px;
  border-radius: 8px;
  text-align: center;
  flex: 1;
}
.number {
  font-size: 2em;
  font-weight: bold;
  color: #1976d2;
  margin: 10px 0;
}
button {
  padding: 6px 12px;
  background: #1976d2;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}
.note {
  margin-top: 30px;
}
textarea {
  width: 100%;
  margin: 10px 0;
  padding: 8px;
}
</style>
