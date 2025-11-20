<template>
  <div class="reports">
    <h1>子应用2 - 报告页面</h1>
    <nav>
      <router-link to="/">仪表盘</router-link>
      <router-link to="/settings">设置</router-link>
      <router-link to="/reports">报告</router-link>
    </nav>
    <div class="content">
      <div class="report-filters">
        <h3>报告筛选</h3>
        <div class="filter-row">
          <label>日期范围：</label>
          <input type="date" v-model="filters.startDate" />
          <span>至</span>
          <input type="date" v-model="filters.endDate" />
        </div>
        <div class="filter-row">
          <label>报告类型：</label>
          <select v-model="filters.type">
            <option value="sales">销售报告</option>
            <option value="user">用户报告</option>
            <option value="performance">性能报告</option>
          </select>
        </div>
        <button @click="generateReport">生成报告</button>
      </div>
      
      <div class="report-result" v-if="reportData.length > 0">
        <h3>报告结果</h3>
        <table>
          <thead>
            <tr>
              <th>日期</th>
              <th>类型</th>
              <th>数值</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in reportData" :key="item.id">
              <td>{{ item.date }}</td>
              <td>{{ item.type }}</td>
              <td>{{ item.value }}</td>
              <td>{{ item.status }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'

const filters = reactive({
  startDate: '2024-01-01',
  endDate: '2024-12-31',
  type: 'sales'
})

const reportData = ref([])

function generateReport() {
  // 模拟生成报告数据
  reportData.value = [
    { id: 1, date: '2024-01-01', type: filters.type, value: Math.floor(Math.random() * 1000), status: '正常' },
    { id: 2, date: '2024-01-02', type: filters.type, value: Math.floor(Math.random() * 1000), status: '正常' },
    { id: 3, date: '2024-01-03', type: filters.type, value: Math.floor(Math.random() * 1000), status: '异常' },
    { id: 4, date: '2024-01-04', type: filters.type, value: Math.floor(Math.random() * 1000), status: '正常' },
    { id: 5, date: '2024-01-05', type: filters.type, value: Math.floor(Math.random() * 1000), status: '正常' }
  ]
}
</script>

<style scoped>
.reports {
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
.report-filters {
  background: #f9f9f9;
  padding: 20px;
  border-radius: 8px;
  margin: 20px 0;
}
.filter-row {
  margin: 15px 0;
}
label {
  display: inline-block;
  width: 100px;
  margin-right: 10px;
}
input, select {
  padding: 6px;
  margin: 0 5px;
}
button {
  padding: 8px 16px;
  background: #1976d2;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  margin-top: 10px;
}
table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 20px;
}
th, td {
  border: 1px solid #ddd;
  padding: 12px;
  text-align: left;
}
th {
  background: #f5f5f5;
}
tr:nth-child(even) {
  background: #f9f9f9;
}
</style>
