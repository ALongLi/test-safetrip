/**
 * 流图相关
 */
import { NODE_TYPE } from '@/components/FlowChart/config/nodes'

export enum NODE_NAME_TYPE {
  // 开始
  START = 'ST',
  // 路由
  ROUTE = 'RO',
  // 路由default
  ROUTE_DEFAULT = 'RT',
  //接入服务
  SERVICE = 'SE'
}


export function genBusiDataName(type: string) {
  let name = ''
  switch (type) {
    case NODE_TYPE.ROUTE:
      name = NODE_NAME_TYPE.ROUTE + `_${Date.now()}`
      break
    case NODE_TYPE.ROUTE_DEFAULT:
      name = NODE_NAME_TYPE.ROUTE_DEFAULT + `_${Date.now()}`
      break
    case NODE_TYPE.SERVICE:
      name = NODE_NAME_TYPE.SERVICE + `_${Date.now()}`
      break
  }
  return name

}