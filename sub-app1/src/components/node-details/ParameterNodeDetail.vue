<template>
  <div class="parameter-node-detail">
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
      
      <a-divider>参数配置</a-divider>
      
      <a-form-item label="参数名称">
        <a-select 
          v-model:value="data.config.parameterName" 
          style="width: 100%"
          show-search
          placeholder="选择或输入参数名称"
          :filter-option="filterOption"
        >
          <a-select-option value="engine_temp">发动机温度</a-select-option>
          <a-select-option value="oil_pressure">机油压力</a-select-option>
          <a-select-option value="battery_voltage">电池电压</a-select-option>
          <a-select-option value="fuel_level">燃油液位</a-select-option>
          <a-select-option value="coolant_temp">冷却液温度</a-select-option>
          <a-select-option value="tire_pressure">轮胎压力</a-select-option>
          <a-select-option value="brake_fluid">制动液位</a-select-option>
          <a-select-option value="transmission_temp">变速箱温度</a-select-option>
        </a-select>
      </a-form-item>
      
      <a-form-item label="数据源">
        <a-select v-model:value="data.config.dataSource" style="width: 100%">
          <a-select-option value="vehicle_sensor">车辆传感器</a-select-option>
          <a-select-option value="ecu_data">ECU数据</a-select-option>
          <a-select-option value="can_bus">CAN总线</a-select-option>
          <a-select-option value="obd_port">OBD接口</a-select-option>
          <a-select-option value="external_api">外部API</a-select-option>
        </a-select>
      </a-form-item>
      
      <a-row :gutter="16">
        <a-col :span="12">
          <a-form-item label="更新间隔 (ms)">
            <a-input-number 
              v-model:value="data.config.updateInterval" 
              style="width: 100%"
              :min="100"
              :step="100"
            />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="超时时间 (ms)">
            <a-input-number 
              v-model:value="data.config.timeout" 
              style="width: 100%"
              :min="1000"
              :step="1000"
            />
          </a-form-item>
        </a-col>
      </a-row>
      
      <a-form-item label="数据类型">
        <a-select v-model:value="data.config.dataType" style="width: 100%">
          <a-select-option value="number">数值</a-select-option>
          <a-select-option value="string">字符串</a-select-option>
          <a-select-option value="boolean">布尔值</a-select-option>
          <a-select-option value="object">对象</a-select-option>
        </a-select>
      </a-form-item>
      
      <a-form-item label="数据单位">
        <a-input v-model:value="data.config.unit" placeholder="如: °C, bar, V等" />
      </a-form-item>
      
      <a-form-item label="数据范围">
        <a-row :gutter="8">
          <a-col :span="11">
            <a-input-number 
              v-model:value="data.config.minValue" 
              placeholder="最小值"
              style="width: 100%"
            />
          </a-col>
          <a-col :span="2" style="text-align: center; line-height: 32px;">
            ~
          </a-col>
          <a-col :span="11">
            <a-input-number 
              v-model:value="data.config.maxValue" 
              placeholder="最大值"
              style="width: 100%"
            />
          </a-col>
        </a-row>
      </a-form-item>
      
      <a-form-item label="缓存策略">
        <a-switch 
          v-model:checked="data.config.enableCache"
          checked-children="启用"
          un-checked-children="禁用"
        />
        <template #extra>
          启用后将缓存读取的参数值以提高性能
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

function filterOption(input, option) {
  return option.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
}

// 确保默认值
if (!props.data.config.updateInterval) {
  props.data.config.updateInterval = 1000
}
if (!props.data.config.timeout) {
  props.data.config.timeout = 5000
}
if (!props.data.config.dataType) {
  props.data.config.dataType = 'number'
}
if (props.data.config.enableCache === undefined) {
  props.data.config.enableCache = true
}
if (props.data.config.enabled === undefined) {
  props.data.config.enabled = true
}
</script>

<style scoped>
.parameter-node-detail {
  padding: 16px 0;
}
</style>
