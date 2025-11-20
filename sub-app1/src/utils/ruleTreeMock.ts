import type { RuleTreeData } from '../types/ruleTree'

// 规则树 mock 数据
export const mockRuleTree: RuleTreeData = {
  id: 'rule-001',
  name: '车辆报警规则树',
  description: '用于车辆信号、参数采集与报警通知的规则树',
  version: '1.0.0',
  createdAt: '2025-09-22T10:00:00Z',
  updatedAt: '2025-09-22T10:00:00Z',
  createdBy: 'admin',
  status: 'active',
  tree: {
    id: 'root-1',
    type: 'root',
    config: {
      ruleId: 'rule-001',
      ruleName: '车辆报警规则树',
      version: '1.0.0',
      enabled: true,
      triggerMode: 'realtime',
      label: '报警规则根',
      description: '根节点描述'
    },
    children: [
      {
        id: 'signal-1',
        type: 'signal',
        config: {
          label: '车速信号',
          description: '监控车速',
          signalType: 'speed',
          operator: '>',
          threshold: 120,
          unit: 'km/h',
          toleranceRange: 5
        },
        children: [
          {
            id: 'notification-1',
            type: 'notification',
            config: {
              label: '超速通知',
              description: '超速后通知管理员',
              notificationType: 'email',
              priority: 'high',
              recipients: ['admin@company.com'],
              template: 'default',
              customContent: '车辆超速报警',
              retryCount: 2,
              retryInterval: 3000,
              enableDeduplication: true
            }
          }
        ]
      },
      {
        id: 'parameter-1',
        type: 'parameter',
        config: {
          label: '发动机温度',
          description: '监控发动机温度',
          parameterName: 'engine_temp',
          dataSource: 'vehicle_sensor',
          updateInterval: 1000,
          timeout: 5000,
          dataType: 'number',
          unit: '°C',
          defaultValue: 90,
          validation: { min: 60, max: 120 }
        },
        children: [
          {
            id: 'notification-2',
            type: 'notification',
            config: {
              label: '温度告警',
              description: '发动机温度异常告警',
              notificationType: 'sms',
              priority: 'critical',
              recipients: ['13800138000'],
              template: 'detailed',
              customContent: '发动机温度异常',
              retryCount: 3,
              retryInterval: 5000,
              enableDeduplication: false
            }
          }
        ]
      }
    ]
  },
  metadata: {
    tags: ['车辆', '报警', '信号', '参数'],
    category: '车辆监控',
    complexity: 'medium',
    estimatedExecutionTime: 50
  }
}
