// 规则树数据结构定义

// 节点基础配置
export interface BaseNodeConfig {
  label: string;           // 节点名称
  description?: string;    // 节点描述
}

// 信号节点配置
export interface SignalNodeConfig extends BaseNodeConfig {
  signalType: 'speed' | 'temperature' | 'pressure' | 'voltage' | 'fuel' | 'rpm';
  operator: '>' | '>=' | '<' | '<=' | '==' | '!=';
  threshold: number;
  unit?: string;
  toleranceRange?: number;
}

// 参数节点配置
export interface ParameterNodeConfig extends BaseNodeConfig {
  parameterName: string;
  dataSource: 'vehicle_sensor' | 'ecu_data' | 'can_bus' | 'obd_port' | 'external_api';
  updateInterval: number;  // 更新间隔(ms)
  timeout: number;        // 超时时间(ms)
  dataType: 'number' | 'string' | 'boolean' | 'object';
  unit?: string;
  defaultValue?: any;
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
  };
}

// 通知节点配置
export interface NotificationNodeConfig extends BaseNodeConfig {
  notificationType: 'email' | 'sms' | 'push' | 'webhook' | 'dingtalk' | 'wechat';
  priority: 'low' | 'medium' | 'high' | 'critical';
  recipients: string[];   // 接收者列表
  template: 'default' | 'simple' | 'detailed' | 'custom';
  customContent?: string; // 自定义模板内容
  retryCount?: number;    // 重试次数
  retryInterval?: number; // 重试间隔(ms)
  enableDeduplication?: boolean; // 启用去重
}

// 根节点配置
export interface RootNodeConfig extends BaseNodeConfig {
  ruleId: string;         // 规则唯一标识
  ruleName: string;       // 规则名称
  version: string;        // 规则版本
  enabled: boolean;       // 是否启用
  triggerMode: 'realtime' | 'scheduled' | 'manual'; // 触发模式
  scheduleConfig?: {      // 定时配置（当triggerMode为scheduled时）
    cron: string;
    timezone?: string;
  };
}

// 节点类型联合
export type NodeConfig = 
  | SignalNodeConfig 
  | ParameterNodeConfig 
  | NotificationNodeConfig 
  | RootNodeConfig;

// 规则树节点定义
export interface RuleTreeNode {
  id: string;                                    // 节点唯一标识
  type: 'root' | 'signal' | 'parameter' | 'notification'; // 节点类型
  config: NodeConfig;                           // 节点配置数据
  children?: RuleTreeNode[];                    // 子节点列表
  parentId?: string;                            // 父节点ID（可选，用于扁平化存储时）
}

// 完整的规则树数据结构
export interface RuleTreeData {
  id: string;                    // 规则树唯一标识
  name: string;                  // 规则树名称
  description?: string;          // 规则树描述
  version: string;               // 版本号
  createdAt: string;            // 创建时间
  updatedAt: string;            // 更新时间
  createdBy: string;            // 创建者
  status: 'draft' | 'active' | 'inactive' | 'archived'; // 状态
  tree: RuleTreeNode;           // 树结构（根节点）
  metadata?: {                  // 元数据
    tags?: string[];            // 标签
    category?: string;          // 分类
    complexity?: 'simple' | 'medium' | 'complex'; // 复杂度
    estimatedExecutionTime?: number; // 预估执行时间(ms)
  };
}

// 扁平化的节点数据（可选的存储格式）
export interface FlatRuleNode {
  id: string;
  parentId: string | null;
  type: 'root' | 'signal' | 'parameter' | 'notification';
  config: NodeConfig;
  order: number;              // 在同层中的排序
  depth: number;              // 深度层级
}

// 扁平化的规则树数据
export interface FlatRuleTreeData {
  id: string;
  name: string;
  description?: string;
  version: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  status: 'draft' | 'active' | 'inactive' | 'archived';
  nodes: FlatRuleNode[];      // 扁平化的节点列表
  metadata?: {
    tags?: string[];
    category?: string;
    complexity?: 'simple' | 'medium' | 'complex';
    estimatedExecutionTime?: number;
  };
}

// API响应格式
export interface RuleTreeResponse {
  success: boolean;
  data: RuleTreeData;
  message?: string;
  timestamp: string;
}

// 保存规则树的请求格式
export interface SaveRuleTreeRequest {
  id?: string;                // 更新时提供，新建时不提供
  name: string;
  description?: string;
  tree: RuleTreeNode;
  metadata?: {
    tags?: string[];
    category?: string;
  };
}