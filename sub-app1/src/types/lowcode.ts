// Low-Code 可视化分析 DSL 定义

// 组件基础配置
export interface BaseComponent {
  id: string;                    // 组件唯一标识
  type: 'chart' | 'table' | 'filter';  // 组件类型
  title: string;                 // 组件标题
  description?: string;          // 组件描述
  layout: {                     // 布局配置
    x: number;                  // X坐标
    y: number;                  // Y坐标
    width: number;              // 宽度(网格单位)
    height: number;             // 高度(网格单位)
  };
  visible: boolean;             // 是否可见
  loading?: boolean;            // 加载状态
}

// 图表组件配置
export interface ChartComponent extends BaseComponent {
  type: 'chart';
  chartConfig: {
    chartType: 'line' | 'bar' | 'pie' | 'area' | 'scatter';  // 图表类型
    dataSource: {
      api?: string;             // 数据接口
      staticData?: any[];       // 静态数据
      fields: {                // 字段映射
        xAxis: string;          // X轴字段
        yAxis: string;          // Y轴字段
        series?: string;        // 系列字段
      };
    };
    options: {                  // ECharts配置
      title?: {
        text?: string;
        subtext?: string;
      };
      xAxis?: any;
      yAxis?: any;
      series?: any[];
      grid?: any;
      legend?: any;
      tooltip?: any;
      color?: string[];
    };
  };
}

// 表格组件配置
export interface TableComponent extends BaseComponent {
  type: 'table';
  tableConfig: {
    dataSource: {
      api?: string;             // 数据接口
      staticData?: any[];       // 静态数据
      pagination?: {            // 分页配置
        current: number;
        pageSize: number;
        total: number;
        showSizeChanger: boolean;
        showQuickJumper: boolean;
      };
    };
    columns: {                  // 列定义
      key: string;
      title: string;
      dataIndex: string;
      width?: number;
      align?: 'left' | 'center' | 'right';
      sorter?: boolean;
      filterable?: boolean;
      render?: 'text' | 'number' | 'date' | 'tag' | 'link';
    }[];
    features: {                 // 表格功能
      bordered: boolean;
      striped: boolean;
      showHeader: boolean;
      size: 'small' | 'middle' | 'large';
      scroll?: { x?: number; y?: number; };
    };
  };
}

// 筛选器组件配置
export interface FilterComponent extends BaseComponent {
  type: 'filter';
  filterConfig: {
    filters: {
      key: string;              // 筛选字段
      label: string;            // 显示标签
      type: 'input' | 'select' | 'date' | 'dateRange' | 'number';  // 筛选类型
      placeholder?: string;     // 占位符
      options?: {               // 选项(select类型)
        label: string;
        value: any;
      }[];
      defaultValue?: any;       // 默认值
      required?: boolean;       // 是否必填
    }[];
    layout: 'horizontal' | 'vertical' | 'inline';  // 布局方式
    submitText?: string;        // 提交按钮文本
    resetText?: string;         // 重置按钮文本
    autoSubmit?: boolean;       // 自动提交
  };
}

// 联合组件类型
export type ComponentConfig = ChartComponent | TableComponent | FilterComponent;

// 报表页面配置
export interface ReportPageConfig {
  id: string;                   // 页面唯一标识
  name: string;                 // 页面名称
  description?: string;         // 页面描述
  layout: {                     // 页面布局
    cols: number;               // 网格列数 (默认24)
    rowHeight: number;          // 行高 (px)
    margin: [number, number];   // 边距 [水平, 垂直]
    containerPadding: [number, number]; // 容器内边距
  };
  components: ComponentConfig[]; // 组件列表
  globalFilters?: {            // 全局筛选器关联
    [filterKey: string]: string[]; // 筛选器key -> 影响的组件id列表
  };
  theme?: {                    // 主题配置
    primaryColor?: string;
    backgroundColor?: string;
    cardBackground?: string;
    textColor?: string;
  };
  metadata: {                  // 元数据
    version: string;
    createdAt: string;
    updatedAt: string;
    createdBy: string;
  };
}

// 数据源配置
export interface DataSourceConfig {
  id: string;
  name: string;
  type: 'api' | 'static' | 'mock';
  config: {
    url?: string;               // API地址
    method?: 'GET' | 'POST';    // 请求方法
    headers?: Record<string, string>; // 请求头
    params?: Record<string, any>;     // 请求参数
    data?: any[];               // 静态数据
    transform?: string;         // 数据转换函数字符串
  };
}

// 组件模板定义
export interface ComponentTemplate {
  id: string;
  name: string;
  type: 'chart' | 'table' | 'filter';
  icon: string;
  description: string;
  defaultConfig: Partial<ComponentConfig>;
  preview?: string;             // 预览图片
}

// 保存/加载数据结构
export interface SaveReportRequest {
  id?: string;                  // 更新时提供
  name: string;
  description?: string;
  config: ReportPageConfig;
}

export interface LoadReportResponse {
  success: boolean;
  data: ReportPageConfig;
  message?: string;
}