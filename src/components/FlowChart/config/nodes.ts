/*
 *节点类型字典
 */

export enum NODE_TYPE {
  START = 'START',// 开始
  ROUTE = 'ROUTE', // 路由
  ROUTE_DEFAULT = 'ROUTE_DEFAULT', // 路由-DEFAULT
  SERVICE = 'SERVICE' ///接入服务
}

export const NODE_TYPE_CONFIG = {
  [NODE_TYPE.START]: {
    type: NODE_TYPE.START,
    name: '开始',
    style: {
      width: 178,
      height: 36,
      themeColor: 'rgba(0,0,0,0)',// 边框主题色
    },
  },
  [NODE_TYPE.ROUTE_DEFAULT]: {
    type: NODE_TYPE.ROUTE_DEFAULT,
    name: 'default',
    style: {
      width: 178,
      height: 36,
      themeColor: '#bdbdbd',
    },
  },
  [NODE_TYPE.ROUTE]: {
    type: NODE_TYPE.ROUTE,
    name: '路由',
    style: {
      width: 178,
      height: 36,
      themeColor: '#46d024',
    },
  },
  [NODE_TYPE.SERVICE]: {
    type: NODE_TYPE.SERVICE,
    name: '接入服务',
    style: {
      width: 178,
      height: 36,
      themeColor: '#FFb6ea',
    },
  },

}

