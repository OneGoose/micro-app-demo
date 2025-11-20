import { ref } from 'vue'
import type { RuleTreeNode, RuleTreeData } from '../types/ruleTree'

// 布局配置
const LAYOUT_CONFIG = {
  NODE_WIDTH: 220,
  NODE_HEIGHT: 140,
  HORIZONTAL_SPACING: 280,
  VERTICAL_SPACING: 200
}

// VueFlow节点类型
interface FlowNode {
  id: string
  type: string
  position: { x: number, y: number }
  data: any
  style: any
}

// VueFlow边类型
interface FlowEdge {
  id: string
  source: string
  target: string
  type: string
  animated: boolean
  style: any
}

// 从树结构数据生成VueFlow节点和边
export function convertTreeToFlow(treeData: RuleTreeData) {
  const nodes = ref<FlowNode[]>([])
  const edges = ref<FlowEdge[]>([])
  
  // 递归转换树节点为VueFlow节点
  function convertNodeToFlow(node: RuleTreeNode, parentPosition = { x: 0, y: 0 }, depth = 0) {
    // 计算节点位置
    const position = calculateNodePosition(node, parentPosition, depth)
    
    // 创建VueFlow节点
    const flowNode: FlowNode = {
      id: node.id,
      type: node.type,
      position: position,
      data: {
        ...node.config,
        type: node.type
      },
      style: {
        width: `${LAYOUT_CONFIG.NODE_WIDTH}px`,
        height: `${LAYOUT_CONFIG.NODE_HEIGHT}px`,
        border: '2px solid #1890ff',
        borderRadius: '8px',
        backgroundColor: getNodeBackgroundColor(node.type),
        color: '#333',
        fontSize: '14px',
        fontWeight: 'bold'
      }
    }
    
    nodes.value.push(flowNode)
    
    // 处理子节点
    if (node.children && node.children.length > 0) {
      node.children.forEach((child, index) => {
        // 创建边连接
        const edge: FlowEdge = {
          id: `edge-${node.id}-${child.id}`,
          source: node.id,
          target: child.id,
          type: 'smoothstep',
          animated: true,
          style: {
            stroke: '#1890ff',
            strokeWidth: 2
          }
        }
        edges.value.push(edge)
        
        // 递归处理子节点
        const childPosition = calculateChildPosition(position, index, node.children!.length)
        convertNodeToFlow(child, childPosition, depth + 1)
      })
    }
  }
  
  // 从根节点开始转换
  if (treeData.tree) {
    const rootPosition = { x: 0, y: 0 }
    convertNodeToFlow(treeData.tree, rootPosition)
  }
  
  return {
    nodes: nodes.value,
    edges: edges.value
  }
}

// 计算节点位置
function calculateNodePosition(node: RuleTreeNode, parentPosition: { x: number, y: number }, depth: number) {
  if (depth === 0) {
    // 根节点居中
    return { x: 0, y: 0 }
  }
  
  return {
    x: parentPosition.x,
    y: parentPosition.y + LAYOUT_CONFIG.VERTICAL_SPACING
  }
}

// 计算子节点位置
function calculateChildPosition(parentPosition: { x: number, y: number }, childIndex: number, totalChildren: number) {
  const { HORIZONTAL_SPACING, VERTICAL_SPACING } = LAYOUT_CONFIG
  
  if (totalChildren === 1) {
    return {
      x: parentPosition.x,
      y: parentPosition.y + VERTICAL_SPACING
    }
  }
  
  // 多个子节点水平分布
  const totalWidth = (totalChildren - 1) * HORIZONTAL_SPACING
  const startX = parentPosition.x - totalWidth / 2
  
  return {
    x: startX + childIndex * HORIZONTAL_SPACING,
    y: parentPosition.y + VERTICAL_SPACING
  }
}

// 获取节点背景颜色
function getNodeBackgroundColor(type: string) {
  const colors: Record<string, string> = {
    root: '#f0f2ff',
    signal: '#fff7e6',
    parameter: '#f6ffed',
    notification: '#e6f7ff'
  }
  return colors[type] || '#ffffff'
}

// 从VueFlow数据转换回树结构（用于保存）
export function convertFlowToTree(nodes: any[], edges: any[]): RuleTreeNode | null {
  if (!nodes.length) return null
  
  // 找到根节点
  const rootNode = nodes.find(node => node.type === 'root')
  if (!rootNode) return null
  
  // 构建节点映射
  const nodeMap = new Map()
  nodes.forEach(node => {
    nodeMap.set(node.id, {
      id: node.id,
      type: node.type,
      config: node.data,
      children: []
    })
  })
  
  // 根据边构建父子关系
  edges.forEach(edge => {
    const parent = nodeMap.get(edge.source)
    const child = nodeMap.get(edge.target)
    if (parent && child) {
      parent.children.push(child)
    }
  })
  
  return nodeMap.get(rootNode.id)
}

// 验证树结构数据
export function validateTreeData(tree: RuleTreeNode): { valid: boolean, errors: string[] } {
  const errors: string[] = []
  
  // 递归验证节点
  function validateNode(node: RuleTreeNode, path: string = '') {
    const currentPath = path ? `${path}.${node.id}` : node.id
    
    // 基础验证
    if (!node.id) {
      errors.push(`${currentPath}: 节点ID不能为空`)
    }
    
    if (!node.type || !['root', 'signal', 'parameter', 'notification'].includes(node.type)) {
      errors.push(`${currentPath}: 节点类型无效`)
    }
    
    if (!node.config) {
      errors.push(`${currentPath}: 节点配置不能为空`)
    }
    
    // 根据类型验证配置
    if (node.config) {
      switch (node.type) {
        case 'root':
          if (!node.config.label) {
            errors.push(`${currentPath}: 根节点名称不能为空`)
          }
          break
        case 'signal':
          const signalConfig = node.config as any
          if (!signalConfig.signalType || !signalConfig.operator || signalConfig.threshold === undefined) {
            errors.push(`${currentPath}: 信号节点配置不完整`)
          }
          break
        case 'parameter':
          const paramConfig = node.config as any
          if (!paramConfig.parameterName || !paramConfig.dataSource) {
            errors.push(`${currentPath}: 参数节点配置不完整`)
          }
          break
        case 'notification':
          const notifyConfig = node.config as any
          if (!notifyConfig.notificationType || !notifyConfig.priority) {
            errors.push(`${currentPath}: 通知节点配置不完整`)
          }
          break
      }
    }
    
    // 递归验证子节点
    if (node.children) {
      node.children.forEach(child => validateNode(child, currentPath))
    }
  }
  
  validateNode(tree)
  
  return {
    valid: errors.length === 0,
    errors
  }
}

// 深度优先遍历树结构
export function traverseTree(tree: RuleTreeNode, callback: (node: RuleTreeNode, depth: number) => void) {
  function traverse(node: RuleTreeNode, depth: number = 0) {
    callback(node, depth)
    if (node.children) {
      node.children.forEach(child => traverse(child, depth + 1))
    }
  }
  
  traverse(tree)
}

// 获取树的统计信息
export function getTreeStats(tree: RuleTreeNode) {
  let nodeCount = 0
  let maxDepth = 0
  const nodeTypes = { root: 0, signal: 0, parameter: 0, notification: 0 }
  
  traverseTree(tree, (node, depth) => {
    nodeCount++
    maxDepth = Math.max(maxDepth, depth)
    nodeTypes[node.type] = (nodeTypes[node.type] || 0) + 1
  })
  
  return {
    nodeCount,
    maxDepth,
    nodeTypes,
    complexity: getComplexity(nodeCount, maxDepth)
  }
}

// 计算复杂度
function getComplexity(nodeCount: number, maxDepth: number): 'simple' | 'medium' | 'complex' {
  if (nodeCount <= 5 && maxDepth <= 3) return 'simple'
  if (nodeCount <= 15 && maxDepth <= 6) return 'medium'
  return 'complex'
}