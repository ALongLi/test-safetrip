export const BackAppEnum = {
  RISKAUTO: 'RISKAUTO', //风险自动排查后端标识,
  WEBPORTAL: 'WEBPORTAL', //门户涉及后端标识
  FWSWEBPORTAL: 'FWSWEBPORTAL', //门户涉及后端标识
  EVENTCONFIG: 'EVENTCONFIG', //事件配置后端标识
  EVENTLANDING: 'EVENTLANDING', //事件落地后端标识
  NSECONFIG: 'NSECONFIG', //NSE涉及到的接口
  MONITORCONFIG: 'MONITORCONFIG', //NSE涉及到的接口
  WIDETABLE: 'WIDETABLE', //名单对外服务-实时宽表
  GRAPHADMIN: 'GRAPHADMIN', //图配置/图分析后端标识
}

// {label:'App',value:'App'}
export const channel = ['App', 'H5', 'Wechat', 'PC', 'quickApp']
export const platform = ['Ctrip', 'Trip', 'qunar', 'zhixing', 'finance']
export const site = ['nse', 'offline-4j']
export const period = ['period']
export const riskType = ['全部', '代理', '黄牛', '羊毛党', '众包', '刷单']

export const dealTypeEnum = {
  arr: [
    { label: '无需处理', key: 'noNeed' },
    { label: '处理完毕', key: 'finish' },
    { label: '批量处理-情报标记', key: 'mark' },
  ],
  dealOptionArr: [
    { label: '无需处理', key: 'noNeed' },
    { label: '处理完毕', key: 'finish' },
    { label: '内部分配', key: 'allocate' },
    { label: '外部协查', key: 'assist' },
  ], //情报处理框的四个按钮
  map: {
    noNeed: '无需处理',
    noNeedBatch: '无需处理',
    finish: '处理完毕',
    finishBatch: '处理完毕',
    mark: '批量处理-情报标记',
    allocate: '分配',
    assist: '协查工具箱',
  }, //批量处理的（5种）
}
// 流图节点名称缩写
export const NODE_NAME_TYPE = {
  // 开始
  START: 'ST',
  // 路由
  ROUTE: 'RO',
  ROUTE_DEFAULT: 'RT',
  //服务
  SERVICE: 'SR',
}
