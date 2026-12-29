//统一风控接入-事件配置 相关
import { FLOW_TYPE } from '@/components/FlowChart/config/flows'
export const statusEnum = { //事件配置 历史版本中使用这个逻辑
  DRAFT: { text: '草稿', color: 'green' },
  ONLINE_TRUE: { text: '生产(已上线)', color: 'cyan' },
  ONLINE_FALSE: { text: '生产(已下线)', color: 'red' },
  GRAY: { text: '发布中(灰度)', color: 'blue' },
  HISTORY: { text: '历史', color: 'magenta' },
}
export const statusEnumList = {
  //列表页的状态无历史
  DRAFT: { text: '草稿', color: 'green' },
  ONLINE: { text: '生产(启用)', color: 'red' },
  GRAY: { text: '发布中(灰度)', color: 'blue' },
  OFFLINE:{text: '生产(禁用)', color: 'blue' }
}
export const statusEnumContract = {
  DRAFT: { text: '草稿', color: 'green' },
  ONLINE: { text: '生产(启用)', color: 'cyan' },
  OFFLINE:{text: '生产(禁用)', color: 'blue' }
}
export const serviceEnum = {
  tenant_risk: { text: '风控引擎平台' },
  risk_label: { text: '实时画像标签平台' },
  hotel: { text: '酒店风控' },
  risk: { text: '反欺诈平台' },
  infosec: { text: '信安' },
  userprofile:{text:'神农'}
}
export const serviceEnumNoRisk = {
  tenant_risk: { text: '风控引擎平台' },
  hotel: { text: '酒店风控' },
  risk_label: { text: '实时画像标签平台' },
  infosec: { text: '信安' },
  userprofile:{text:'神农'}
}
export const serviceEnumList = [
  {
    label: '风控引擎平台',
    value: 'tenant_risk',
  },
  {
    label: '实时画像标签平台',
    value: 'risk_label',
  },
  // {
  //   label: '反欺诈平台',
  //   value: 'risk',
  // },
  {
    label: '酒店风控',
    value: 'hotel',
  },
  {
    label: '信安',
    value: 'infosec',
  },
  {
    label: '神农',
    value: 'userprofile',
  },
]

export const tempTypeEnum = {
  parallel: { text: '并行' },
  serial: { text: '串行' },
  condition: { text: '条件路由' },
}

export const tempTypeToFlowType = {
  serial: FLOW_TYPE.SERVICE_SERIAL,
  parallel: FLOW_TYPE.SERVICE_PARALLEL,
  condition: FLOW_TYPE.SERVICE,
}
