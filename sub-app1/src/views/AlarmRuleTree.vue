<template>
  <div class="alarm-rule-tree">
    <div class="tree-header">
      <h2>车辆告警规则树</h2>
      <a-space>
        <a-button type="primary" @click="saveRuleTree">
          <SaveOutlined />
          保存规则
        </a-button>
        <a-button @click="clearTree">
          <ClearOutlined />
          清空画布
        </a-button>
      </a-space>
    </div>
    
    <div class="tree-container">
      <VueFlow
        v-model="elements"
        @node-click="onNodeClick"
        @edge-click="onEdgeClick"
        class="vue-flow"
        :default-zoom="1"
        :min-zoom="0.2"
        :max-zoom="4"
        :snap-to-grid="true"
        :snap-grid="[20, 20]"
        :nodes-draggable="false"
        :nodes-connectable="false"
        :elements-selectable="true"
        :no-wheel-class-name="'node-content'"
      >
        <Background pattern-color="#aaa" :gap="20" />
        <Controls />
        <MiniMap />
        
        <!-- 自定义节点模板 -->
        <template #node-root="{ data, id }">
          <RootNode :data="data" :node-id="id" @add-child="showAddNodeModal" @delete-node="deleteNode" />
        </template>
        
        <template #node-signal="{ data, id }">
          <SignalNode :data="data" :node-id="id" @add-child="showAddNodeModal" @delete-node="deleteNode" />
        </template>
        
        <template #node-parameter="{ data, id }">
          <ParameterNode :data="data" :node-id="id" @add-child="showAddNodeModal" @delete-node="deleteNode" />
        </template>
        
        <template #node-notification="{ data, id }">
          <NotificationNode :data="data" :node-id="id" @add-child="showAddNodeModal" @delete-node="deleteNode" />
        </template>
      </VueFlow>
    </div>
    
    <!-- 添加节点弹窗 -->
    <a-modal
      v-model:open="addNodeModalVisible"
      title="选择节点类型"
      :footer="null"
      width="400px"
    >
      <div class="node-type-selector">
        <a-row :gutter="[16, 16]">
          <a-col :span="24">
            <a-card 
              hoverable 
              @click="addNode('signal')"
              class="node-type-card"
            >
              <template #cover>
                <div class="node-icon signal-icon">
                  <ThunderboltOutlined />
                </div>
              </template>
              <a-card-meta title="信号原则元素" description="设置车辆信号的判断规则" />
            </a-card>
          </a-col>
          
          <a-col :span="24">
            <a-card 
              hoverable 
              @click="addNode('parameter')"
              class="node-type-card"
            >
              <template #cover>
                <div class="node-icon parameter-icon">
                  <SettingOutlined />
                </div>
              </template>
              <a-card-meta title="参数读取元素" description="读取和处理车辆参数数据" />
            </a-card>
          </a-col>
          
          <a-col :span="24">
            <a-card 
              hoverable 
              @click="addNode('notification')"
              class="node-type-card"
            >
              <template #cover>
                <div class="node-icon notification-icon">
                  <BellOutlined />
                </div>
              </template>
              <a-card-meta title="通知元素" description="配置告警通知的方式和内容" />
            </a-card>
          </a-col>
        </a-row>
      </div>
    </a-modal>
    
    <!-- 节点详情弹窗 -->
    <a-modal
      v-model:open="nodeDetailModalVisible"
      :title="currentNodeDetail?.label || '节点详情'"
      @ok="updateNodeDetail"
      width="600px"
    >
      <component 
        :is="getDetailComponent(currentNodeDetail?.type)"
        v-if="currentNodeDetail"
        v-model:data="currentNodeDetail"
      />
    </a-modal>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, nextTick, h } from 'vue'
import { VueFlow, useVueFlow } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import { Controls } from '@vue-flow/controls'
import { MiniMap } from '@vue-flow/minimap'
import { 
  SaveOutlined, 
  ClearOutlined, 
  ThunderboltOutlined, 
  SettingOutlined, 
  BellOutlined 
} from '@ant-design/icons-vue'
import { message, Modal } from 'ant-design-vue'

// 导入自定义节点组件
import RootNode from '../components/flow-nodes/RootNode.vue'
import SignalNode from '../components/flow-nodes/SignalNode.vue'
import ParameterNode from '../components/flow-nodes/ParameterNode.vue'
import NotificationNode from '../components/flow-nodes/NotificationNode.vue'

// 导入节点详情组件
import RootNodeDetail from '../components/node-details/RootNodeDetail.vue'
import SignalNodeDetail from '../components/node-details/SignalNodeDetail.vue'
import ParameterNodeDetail from '../components/node-details/ParameterNodeDetail.vue'
import NotificationNodeDetail from '../components/node-details/NotificationNodeDetail.vue'
import { mockRuleTree } from '../utils/ruleTreeMock'
import { convertTreeToFlow } from '../utils/ruleTreeConverter'

const { findNode, addNodes, addEdges, removeNodes, removeEdges, getNodes, getEdges, applyNodeChanges, applyEdgeChanges, onNodesChange, onEdgesChange, updateNode } = useVueFlow()

// 节点布局常量
const LAYOUT_CONFIG = {
  NODE_WIDTH: 220,           // 节点固定宽度
  NODE_HEIGHT: 140,          // 节点固定高度
  HORIZONTAL_SPACING: 280,   // 水平间距（节点中心点距离）
  VERTICAL_SPACING: 200,     // 垂直间距（节点中心点距离）
  MIN_SPACING: 260,          // 最小水平间距
  MAX_SPACING: 320           // 最大水平间距
}

// 响应式数据
const elements = ref([])
const addNodeModalVisible = ref(false)
const nodeDetailModalVisible = ref(false)
const currentParentNode = ref(null)
const currentNodeDetail = ref(null)

// 初始化根节点
onMounted(() => {
  // 用mock数据渲染流程图
  const { nodes, edges } = convertTreeToFlow(mockRuleTree)
  elements.value = [...nodes, ...edges]
  console.log(elements.value);
  
  setupNodeChangeHandlers()
})

// 设置节点变化处理器
function setupNodeChangeHandlers() {
  // 监听节点变化
  onNodesChange((changes) => {
    applyNodeChanges(changes)
  })

  // 监听边变化  
  onEdgesChange((changes) => {
    applyEdgeChanges(changes)
  })
}

// 初始化根节点
function initializeRootNode() {
  const rootNode = {
    id: 'root-1',
    type: 'root',
    position: { x: 400, y: 100 },
    data: {
      label: '告警规则根节点',
      description: '车辆告警规则的起始节点',
      config: {
        name: '主告警规则',
        enabled: true,
        priority: 'high'
      }
    }
  }
  
  elements.value = [rootNode]
}

// 节点点击事件
function onNodeClick({ node }) {
  console.log('节点点击:', node)
  // 双击显示节点详情
  currentNodeDetail.value = { ...node.data, id: node.id, type: node.type }
  
  nodeDetailModalVisible.value = true
}

// 边点击事件
function onEdgeClick({ edge }) {
  console.log('边点击:', edge)
}

// 显示添加节点弹窗
function showAddNodeModal(parentNodeId) {
  currentParentNode.value = parentNodeId
  addNodeModalVisible.value = true
}

// 添加节点
function addNode(nodeType) {
  if (!currentParentNode.value) {
    message.error('请选择父节点')
    return
  }
  
  const parentNode = findNode(currentParentNode.value)
  if (!parentNode) {
    message.error('父节点不存在')
    return
  }
  
  const nodeId = `${nodeType}-${Date.now()}`
  
  // 获取当前父节点的子节点数量
  const currentChildCount = getDirectChildCount(currentParentNode.value)
  
  // 使用高级位置计算算法
  let newPosition = calculateChildPositionAdvanced(
    parentNode.position, 
    currentChildCount, 
    currentChildCount + 1
  )
  
  // 验证并调整位置，避免重叠
  newPosition = validateAndAdjustPosition(newPosition)
  
  const newNode = createNodeByType(nodeType, nodeId, newPosition)
  const newEdge = {
    id: `edge-${currentParentNode.value}-${nodeId}`,
    source: currentParentNode.value,
    target: nodeId,
    type: 'smoothstep',
    animated: true,
    style: { stroke: '#1890ff', strokeWidth: 2 }
  }
  
  addNodes([newNode])
  addEdges([newEdge])
  
  // 重新计算父节点的所有子节点位置
  smartRecalculatePositions()
  // recalculateAllPositions() // BFS版本

  addNodeModalVisible.value = false
  message.success(`已添加${getNodeTypeName(nodeType)}`)
}

// 根据类型创建节点
function createNodeByType(type, id, position) {
  const baseNode = {
    id,
    type,
    position,
    data: {}
  }
  
  switch (type) {
    case 'signal':
      baseNode.data = {
        label: '信号原则元素',
        description: '车辆信号判断规则',
        config: {
          signalType: 'speed',
          operator: '>',
          threshold: 80,
          unit: 'km/h'
        }
      }
      break
    case 'parameter':
      baseNode.data = {
        label: '参数读取元素',
        description: '车辆参数数据读取',
        config: {
          parameterName: 'engine_temp',
          dataSource: 'vehicle_sensor',
          updateInterval: 1000
        }
      }
      break
    case 'notification':
      baseNode.data = {
        label: '通知元素',
        description: '告警通知配置',
        config: {
          notificationType: 'email',
          recipients: [],
          template: 'default',
          priority: 'medium'
        }
      }
      break
  }
  
  return baseNode
}

// 计算子节点位置（优化版本）
function calculateChildPosition(parentPosition, childIndex) {
  const { NODE_WIDTH, NODE_HEIGHT, HORIZONTAL_SPACING, VERTICAL_SPACING } = LAYOUT_CONFIG
  
  // 单个子节点直接在父节点正下方
  if (childIndex === 0) {
    return {
      x: parentPosition.x,
      y: parentPosition.y + VERTICAL_SPACING
    }
  }
  
  // 多个子节点时，按照父节点水平轴居中分布
  const parentNodeId = findNodeByPosition(parentPosition)?.id
  if (!parentNodeId) return { x: parentPosition.x, y: parentPosition.y + VERTICAL_SPACING }
  
  const totalChildNodes = getDirectChildCount(parentNodeId)
  const totalWidth = (totalChildNodes - 1) * HORIZONTAL_SPACING
  const startX = parentPosition.x - totalWidth / 2
  
  return {
    x: startX + childIndex * HORIZONTAL_SPACING,
    y: parentPosition.y + VERTICAL_SPACING
  }
}

// 获取直接子节点数量
function getDirectChildCount(nodeId) {
  return getEdges.value.filter(edge => edge.source === nodeId).length
}

// 根据位置查找节点（辅助函数）
function findNodeByPosition(position) {
  return getNodes.value.find(node => 
    Math.abs(node.position.x - position.x) < 5 && 
    Math.abs(node.position.y - position.y) < 5
  )
}

// 验证并调整节点位置，避免重叠
function validateAndAdjustPosition(newPosition, excludeNodeId = null) {
  const { NODE_WIDTH, NODE_HEIGHT } = LAYOUT_CONFIG
  const existingNodes = getNodes.value.filter(node => node.id !== excludeNodeId)
  
  for (const node of existingNodes) {
    const xDistance = Math.abs(newPosition.x - node.position.x)
    const yDistance = Math.abs(newPosition.y - node.position.y)
    
    // 检查是否有重叠
    if (xDistance < NODE_WIDTH && yDistance < NODE_HEIGHT) {
      // 如果重叠，向右偏移
      newPosition.x = node.position.x + NODE_WIDTH + 20
    }
  }
  
  return newPosition
}

// 重新计算所有节点位置 - BFS版本（推荐用于大型规则树）
function recalculateAllPositions() {
  const processed = new Set()
  const queue = []
  
  // 从根节点开始
  const rootNode = getNodes.value.find(node => node.id === 'root-1')
  if (!rootNode) return
  
  queue.push(rootNode.id)
  processed.add(rootNode.id)
  
  console.log('开始BFS位置重计算，根节点:', rootNode.id)
  
  while (queue.length > 0) {
    const currentNodeId = queue.shift() // 取出队列第一个元素
    const currentNode = findNode(currentNodeId)
    
    if (!currentNode) continue
    
    // 获取当前节点的所有直接子节点
    const childEdges = getEdges.value.filter(edge => edge.source === currentNodeId)
    const childNodes = childEdges.map(edge => findNode(edge.target)).filter(Boolean)
    
    if (childNodes.length > 0) {
      console.log(`处理节点 ${currentNodeId} 的 ${childNodes.length} 个子节点`)
      
      // 批量计算当前层级的所有子节点位置
      childNodes.forEach((childNode, index) => {
        if (!processed.has(childNode.id)) {
          // 计算位置
          const newPosition = calculateChildPositionAdvanced(
            currentNode.position, 
            index, 
            childNodes.length
          )
          childNode.position = validateAndAdjustPosition(newPosition, childNode.id)
          
          // 将子节点加入队列，等待后续处理
          queue.push(childNode.id)
          processed.add(childNode.id)
          
          console.log(`更新节点 ${childNode.id} 位置:`, newPosition)
        }
      })
    }
  }
  
  console.log('BFS位置重计算完成，处理节点数:', processed.size)
}

// 保留 DFS 版本作为备选（适用于小型规则树）
function recalculateAllPositionsDFS() {
  const processed = new Set()
  
  // 从根节点开始递归计算
  const rootNode = getNodes.value.find(node => node.id === 'root-1')
  if (rootNode) {
    recalculateNodePosition(rootNode.id, processed)
  }
}

// 递归计算节点位置（DFS版本 - 带深度保护）
function recalculateNodePosition(nodeId, processed = new Set(), depth = 0) {
  // 深度保护：防止栈溢出
  const MAX_DEPTH = 50 // 最大递归深度
  if (depth > MAX_DEPTH) {
    console.warn(`节点 ${nodeId} 超过最大递归深度 ${MAX_DEPTH}，切换到BFS模式`)
    recalculateAllPositions() // 切换到BFS
    return
  }
  
  if (processed.has(nodeId)) return
  processed.add(nodeId)
  
  const node = findNode(nodeId)
  if (!node) return
  
  // 获取直接子节点
  const childEdges = getEdges.value.filter(edge => edge.source === nodeId)
  const childNodes = childEdges.map(edge => findNode(edge.target)).filter(Boolean)
  
  if (childNodes.length === 0) return
  
  // 重新计算子节点位置
  childNodes.forEach((childNode, index) => {
    let newPosition = calculateChildPositionAdvanced(node.position, index, childNodes.length)
    childNode.position = validateAndAdjustPosition(newPosition, childNode.id)
    
    // 递归计算子节点的子节点，传递深度参数
    recalculateNodePosition(childNode.id, processed, depth + 1)
  })
}

// 高级位置计算算法（优化版本）
function calculateChildPositionAdvanced(parentPosition, childIndex, totalChildren) {
  const { 
    NODE_WIDTH, 
    NODE_HEIGHT, 
    HORIZONTAL_SPACING, 
    VERTICAL_SPACING, 
    MIN_SPACING, 
    MAX_SPACING 
  } = LAYOUT_CONFIG
  
  // 根据子节点数量动态调整水平间距，确保布局美观
  let dynamicSpacing = HORIZONTAL_SPACING
  
  if (totalChildren > 1) {
    // 子节点数量较多时，适当减小间距，但不小于最小值
    const spacingFactor = Math.max(0.7, 1 - (totalChildren - 2) * 0.1)
    dynamicSpacing = Math.max(MIN_SPACING, HORIZONTAL_SPACING * spacingFactor)
    dynamicSpacing = Math.min(MAX_SPACING, dynamicSpacing)
  }
  
  if (totalChildren === 1) {
    // 单个子节点直接居中
    return {
      x: parentPosition.x,
      y: parentPosition.y + VERTICAL_SPACING
    }
  }
  
  // 多个子节点水平居中分布
  const totalWidth = (totalChildren - 1) * dynamicSpacing
  const startX = parentPosition.x - totalWidth / 2
  
  return {
    x: startX + childIndex * dynamicSpacing,
    y: parentPosition.y + VERTICAL_SPACING
  }
}

// 按绝对索引计算同层节点位置（用于重新排列）
function calculateSiblingPosition(parentPosition, nodeIndex, totalSiblings) {
  const { HORIZONTAL_SPACING, VERTICAL_SPACING } = LAYOUT_CONFIG
  
  // 使用固定间距，从左到右排列
  // 起始位置：父节点左侧，然后每个节点向右偏移固定距离
  const startX = parentPosition.x - ((totalSiblings - 1) * HORIZONTAL_SPACING) / 2
  
  return {
    x: startX + nodeIndex * HORIZONTAL_SPACING,
    y: parentPosition.y + VERTICAL_SPACING
  }
}

// 获取子节点（递归）
function getChildNodes(nodeId) {
  const children = []
  const directChildren = getEdges.value
    .filter(edge => edge.source === nodeId)
    .map(edge => edge.target)
  
  directChildren.forEach(childId => {
    children.push(childId)
    children.push(...getChildNodes(childId))
  })
  
  return children
}

// 智能算法选择：根据树的规模自动选择最优算法
function getTreeMetrics() {
  const nodes = getNodes.value
  const edges = getEdges.value
  
  // 计算最大深度
  let maxDepth = 0
  let nodeCount = nodes.length
  
  function calculateDepth(nodeId, currentDepth = 0) {
    maxDepth = Math.max(maxDepth, currentDepth)
    const children = edges.filter(edge => edge.source === nodeId)
    children.forEach(child => {
      calculateDepth(child.target, currentDepth + 1)
    })
  }
  
  const rootNode = nodes.find(node => node.id === 'root-1')
  if (rootNode) {
    calculateDepth(rootNode.id)
  }
  
  return { maxDepth, nodeCount }
}

// 智能位置重计算：自动选择最优算法
function smartRecalculatePositions() {
  // recalculateAllPositions() // BFS版本
   recalculateAllPositionsDFS() // DFS版本
  // const { maxDepth, nodeCount } = getTreeMetrics()
  
  // console.log(`规则树指标 - 最大深度: ${maxDepth}, 节点数量: ${nodeCount}`)
  
  // // 算法选择策略
  // if (maxDepth > 20 || nodeCount > 100) {
  //   console.log('检测到大型规则树，使用BFS算法')
  //   recalculateAllPositions() // BFS版本
  // } else {
  //   console.log('检测到小型规则树，使用DFS算法')
  //   recalculateAllPositionsDFS() // DFS版本
  // }
}

// 删除节点（供按钮调用）
function deleteNode(nodeId) {
  if (nodeId === 'root-1') {
    message.warning('根节点不能删除')
    return
  }
  
  const node = findNode(nodeId)
  if (!node) {
    message.error('节点不存在')
    return
  }

  // 实现智能删除：子节点继承父节点位置
  const parentEdges = getEdges.value.filter(edge => edge.target === nodeId)
  const childEdges = getEdges.value.filter(edge => edge.source === nodeId)
  
  // 获取父节点
  const parentNode = parentEdges.length > 0 ? findNode(parentEdges[0].source) : null
  
  // 如果有子节点，需要重新连接到父节点
  if (childEdges.length > 0 && parentNode) {
    // 获取被删除节点在同层中的位置索引
    const sameLayerNodes = getNodes.value.filter(n => 
      getEdges.value.some(edge => edge.target === n.id && edge.source === parentNode.id) && 
      n.id !== nodeId
    ).sort((a, b) => a.position.x - b.position.x) // 按X坐标排序获取当前顺序
    
    // 找到被删除节点的索引位置
    let deletedNodeIndex = 0
    const deletedNodeX = node.position.x
    for (let i = 0; i < sameLayerNodes.length; i++) {
      if (sameLayerNodes[i].position.x < deletedNodeX) {
        deletedNodeIndex++
      }
    }
    
    // 重新计算所有节点位置：先放置子节点，再调整其他节点
    const totalNodesAfterDeletion = sameLayerNodes.length + childEdges.length
    
    // 1. 先处理子节点，按顺序插入到被删除节点的位置
    childEdges.forEach((childEdge, index) => {
      const childNode = findNode(childEdge.target)
      if (childNode) {
        const newChildIndex = deletedNodeIndex + index // 从删除节点的索引开始插入
        let newPosition = calculateSiblingPosition(parentNode.position, newChildIndex, totalNodesAfterDeletion)
        childNode.position = validateAndAdjustPosition(newPosition, childNode.id)
      }
    })
    
    // 2. 调整原有同层节点的位置
    sameLayerNodes.forEach((sameLayerNode, originalIndex) => {
      let newIndex
      if (originalIndex < deletedNodeIndex) {
        // 在删除位置之前的节点，索引不变
        newIndex = originalIndex
      } else {
        // 在删除位置之后的节点，索引需要加上子节点数量
        newIndex = originalIndex + childEdges.length
      }
      
      let newPosition = calculateSiblingPosition(parentNode.position, newIndex, totalNodesAfterDeletion)
      sameLayerNode.position = validateAndAdjustPosition(newPosition, sameLayerNode.id)
    })
    
    // 创建新的边，连接父节点和所有子节点
    const newEdges = childEdges.map(childEdge => ({
      id: `edge-${parentNode.id}-${childEdge.target}`,
      source: parentNode.id,
      target: childEdge.target,
      type: 'smoothstep',
      animated: true,
      style: { stroke: '#1890ff', strokeWidth: 2 }
    }))
    
    // 添加新边
    addEdges(newEdges)
  }
  
  // 删除当前节点相关的所有边
  const edgesToDelete = getEdges.value.filter(edge => 
    edge.source === nodeId || edge.target === nodeId
  ).map(edge => edge.id)
  
  removeEdges(edgesToDelete)
  
  // 删除节点
  removeNodes([nodeId])
  
  message.success('节点已删除')
}

// 获取节点类型名称
function getNodeTypeName(type) {
  const typeNames = {
    root: '根节点',
    signal: '信号原则元素',
    parameter: '参数读取元素',
    notification: '通知元素'
  }
  return typeNames[type] || type
}

// 获取节点类型颜色
function getNodeTypeColor(type) {
  const typeColors = {
    root: 'purple',
    signal: 'orange',
    parameter: 'green',
    notification: 'blue'
  }
  return typeColors[type] || 'default'
}

// 获取详情组件
function getDetailComponent(type) {
  const components = {
    root: RootNodeDetail,
    signal: SignalNodeDetail,
    parameter: ParameterNodeDetail,
    notification: NotificationNodeDetail
  }
  return components[type]
}

// 更新节点详情
function updateNodeDetail() {
  if (!currentNodeDetail.value) return
  
  const node = findNode(currentNodeDetail.value.id)
  if (node) {
    node.data = { ...currentNodeDetail.value }
    message.success('节点更新成功')
  }
  
  nodeDetailModalVisible.value = false
}

// 保存规则树
function saveRuleTree() {
  const treeData = {
    nodes: getNodes.value,
    edges: getEdges.value,
    timestamp: new Date().toISOString()
  }
  
  console.log('保存规则树:', treeData)
  
  // 这里可以调用API保存到后端
  localStorage.setItem('alarm-rule-tree', JSON.stringify(treeData))
  message.success('规则树已保存')
}

// 清空画布
function clearTree() {
  Modal.confirm({
    title: '确认清空画布',
    content: '此操作将清空整个规则树，包括所有节点和连接线，且不可恢复。是否继续？',
    okText: '确认清空',
    cancelText: '取消',
    okType: 'danger',
    onOk() {
      elements.value = []
      nextTick(() => {
        initializeRootNode()
      })
      message.success('画布已清空')
    }
  })
}
</script>

<style scoped>
.alarm-rule-tree {
  height: 100vh;
  display: flex;
  flex-direction: column;
}

.tree-header {
  padding: 16px 24px;
  background: #fff;
  border-bottom: 1px solid #f0f0f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.tree-header h2 {
  margin: 0;
  color: #1890ff;
}

.tree-container {
  flex: 1;
  position: relative;
}

.vue-flow {
  background-color: #fafafa;
}

/* 节点固定尺寸样式 */
.vue-flow .vue-flow__node {
  width: 220px !important;
  height: 140px !important;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.vue-flow .vue-flow__node .node-content {
  width: 100%;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 12px;
  box-sizing: border-box;
}

/* 滚动条样式优化 */
.node-content::-webkit-scrollbar {
  width: 4px;
}

.node-content::-webkit-scrollbar-track {
  background: transparent;
}

.node-content::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.2);
  border-radius: 2px;
}

.node-content::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.3);
}

.node-type-selector {
  padding: 16px 0;
}

.node-type-card {
  cursor: pointer;
  transition: all 0.3s;
}

.node-type-card:hover {
  border-color: #1890ff;
  box-shadow: 0 4px 12px rgba(24, 144, 255, 0.15);
}

.node-icon {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 60px;
  font-size: 24px;
  border-radius: 8px 8px 0 0;
}

.signal-icon {
  background: linear-gradient(135deg, #ffa940, #fa8c16);
  color: #fff;
}

.parameter-icon {
  background: linear-gradient(135deg, #52c41a, #389e0d);
  color: #fff;
}

.notification-icon {
  background: linear-gradient(135deg, #1890ff, #096dd9);
  color: #fff;
}

/* 删除确认弹窗样式 */
.delete-confirm-content {
  padding: 8px 0;
}

.delete-warning {
  margin-bottom: 16px;
}

.delete-info {
  margin-top: 16px;
}

.delete-info h4 {
  margin: 12px 0 8px 0;
  color: #262626;
  font-size: 14px;
}

.node-info {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: #f5f5f5;
  border-radius: 6px;
  margin-bottom: 12px;
}

.node-name {
  font-weight: 500;
  color: #262626;
}

.children-info {
  border-top: 1px solid #f0f0f0;
  padding-top: 12px;
}

.children-list {
  max-height: 200px;
  overflow-y: auto;
  border: 1px solid #f0f0f0;
  border-radius: 6px;
  padding: 8px;
}

.child-node {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 8px;
  margin: 2px 0;
  background: #fafafa;
  border-radius: 4px;
  font-size: 12px;
}

.child-node:hover {
  background: #f0f0f0;
}
</style>
