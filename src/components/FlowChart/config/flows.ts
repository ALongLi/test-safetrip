/**
 * 流类型
 */

import { Options } from 'csr!@antv/x6/lib/graph/options'
import { NODE_TYPE } from './nodes'

export enum FLOW_TYPE {
  SERVICE = 'SERVICE', //接入服务配置_条件路由
  SERVICE_SERIAL = 'SERVICE_SERIAL', //接入服务配置_串行
  SERVICE_PARALLEL = 'SERVICE_PARALLEL', //接入服务配置_并行
}

export enum Direction {
  X = 'X', //沿X轴方向
  Y = 'Y'  //沿Y轴方向
}

// 每个画布都会有个开始节点
// 默认规则 会跟下面的规则做merge
export const DEFAULT_RULE = {
  nodeType: [NODE_TYPE.START],
}

export interface INodeRule {
  type: NODE_TYPE
  // 个数限制 闭区间
  // [0,3] 代表个数得在 [0,3]
  // Infinity 表示无限制
  limit: [number, number]
  // 是否可手动添加 默认true
  // 主要是 路由default节点不可以手动添加
  canAddedManually?: boolean
}
export type INodesRule = {
  [nodeType: string]: {
    /** 在一条路径上 最多有多少个 */
    maxLimitForPath?: number
    /** 入度 最多有多少个 默认无穷大 */
    connectInMax?: number
    /** 出度 最多有多少个 默认无穷大 */
    connectOutMax?: number
    /** 父节点可以有哪里类型 及其个数限制 */
    parentNode: INodeRule[]
    /** 子节点可以有哪里类型 及其个数限制 */
    childNode: INodeRule[]
    /**
     * 兄弟节点可以有哪里类型 及其个数限制
     * A类型的兄弟节点 可以是 B类型 个数限制是 [2,6]； 则 A的兄弟节点中有【2<= x <=6】个B类型节点
     * A类型的兄弟节点 还可以是 A类型 个数限制是 [2,6]； 则 A的兄弟节点中有【2<= x <=6】个A类型节点，但所有这些兄弟里 总有 【3<= x <=7】个A类型节点
     * */
    siblingNode: INodeRule[]
  }
}



interface IFLOW_RULE {
  nodeType: NODE_TYPE[]
  leafNode: string[]
  nodesRule: INodesRule
}
export interface IFLOW_CONFIG_ITEM {
  name: string
  type: FLOW_TYPE
  rule: IFLOW_RULE
}
type IFLOW_CONFIG = {
  [key in FLOW_TYPE]: IFLOW_CONFIG_ITEM
}
//每种流图的规则
export const FLOW_CONFIG: IFLOW_CONFIG = {
  [FLOW_TYPE.SERVICE]: { //接入配置页面的流配置
    name: '接入服务-路由',
    type: FLOW_TYPE.SERVICE,
    rule: {
      nodeType: [NODE_TYPE.ROUTE, NODE_TYPE.ROUTE_DEFAULT, NODE_TYPE.SERVICE],//允许的节点类型
      leafNode: [NODE_TYPE.SERVICE], //每条路径允许的叶子节点--接入服务节点
      nodesRule: { //每种节点的规则
        [NODE_TYPE.START]: {
          connectInMax: 0,
          connectOutMax: Infinity,
          parentNode: [],
          childNode: [
            {
              type: NODE_TYPE.ROUTE,
              // [0,3] 闭区间 代表个数得在 [0,3]
              // 如果子节点是路由 的话，可以>=0个
              // 其必须有个default的兄弟节点  ==> 默认为全局规则 在新增路由节点时 会默认增加一个default节点【如果没有的话】
              limit: [0, Infinity],
            },
            {
              type: NODE_TYPE.ROUTE_DEFAULT,
              limit: [0, 1],// 如果子节点是 default 的话，有且只能有一个
              canAddedManually: false,
            },
          ],
          siblingNode: [],
        },
        [NODE_TYPE.ROUTE]: {
          connectInMax: 1,
          connectOutMax: Infinity,
          parentNode: [
            {
              type: NODE_TYPE.START,
              limit: [0, 1],
            },
            {
              type: NODE_TYPE.ROUTE,
              limit: [0, 1],
            },
            {
              type: NODE_TYPE.ROUTE_DEFAULT,
              limit: [0, 1],
              canAddedManually: false,
            },
          ],
          childNode: [
            {
              type: NODE_TYPE.ROUTE,
              limit: [0, Infinity],
            },
            {
              type: NODE_TYPE.ROUTE_DEFAULT,
              limit: [0, 1],
              canAddedManually: false,
            },
            {
              type: NODE_TYPE.SERVICE,
              limit: [0, Infinity],
            },
          ],
          siblingNode: [
            {
              type: NODE_TYPE.ROUTE,
              limit: [0, Infinity],
            },
            {
              type: NODE_TYPE.ROUTE_DEFAULT,
              limit: [1, 1],
            },
          ],
        },
        [NODE_TYPE.ROUTE_DEFAULT]: {
          connectInMax: 1,
          connectOutMax: Infinity,
          parentNode: [
            {
              type: NODE_TYPE.START,
              limit: [0, 1],
            },
            {
              type: NODE_TYPE.ROUTE,
              limit: [0, 1],
            },
            {
              type: NODE_TYPE.ROUTE_DEFAULT,
              limit: [0, 1],
            },
          ],
          childNode: [
            {
              type: NODE_TYPE.ROUTE,
              limit: [0, Infinity],
            },
            {
              type: NODE_TYPE.ROUTE_DEFAULT,
              limit: [0, 1],
              canAddedManually: false
            },
            {
              type: NODE_TYPE.SERVICE,
              limit: [0, Infinity],
            },
          ],
          siblingNode: [
            {
              type: NODE_TYPE.ROUTE,
              limit: [0, Infinity],
            },
          ],
        },
        [NODE_TYPE.SERVICE]: {
          connectInMax: Infinity,
          connectOutMax: 0,
          parentNode: [
            {
              type: NODE_TYPE.ROUTE,
              limit: [0, Infinity],
            },
            {
              type: NODE_TYPE.ROUTE_DEFAULT,
              limit: [0, Infinity],
            },
            {
              type: NODE_TYPE.START,
              limit: [0, 1],
            },
          ],
          childNode: [
            {
              type: NODE_TYPE.SERVICE,
              limit: [0, Infinity],
            },
          ],
          siblingNode: [
            {
              type: NODE_TYPE.SERVICE,
              limit: [0, Infinity],
            }
          ],
        },

      }
    }
  },
  [FLOW_TYPE.SERVICE_SERIAL]: {
    name: '接入服务-串行',
    type: FLOW_TYPE.SERVICE_SERIAL,
    rule: {
      nodeType: [NODE_TYPE.SERVICE],//允许的节点类型
      leafNode: [NODE_TYPE.SERVICE], //每条路径允许的叶子节点--接入服务节点
      nodesRule: { //每种节点的规则
        [NODE_TYPE.START]: {
          connectInMax: 0,
          connectOutMax: 1,
          parentNode: [],
          childNode: [
            {
              type: NODE_TYPE.SERVICE,
              // 如果子节点是 接入服务节点的话，可以有无数个
              limit: [0, Infinity],
            },
          ],
          siblingNode: [],
        },
        [NODE_TYPE.SERVICE]: {
          connectInMax: 1,
          connectOutMax: Infinity,
          parentNode: [
            {
              type: NODE_TYPE.START,
              limit: [0, 1],
            },
            {
              type: NODE_TYPE.SERVICE,
              limit: [0, 1],
            },
          ],
          childNode: [
            {
              type: NODE_TYPE.SERVICE,
              limit: [0, 1],
            },
          ],
          siblingNode: [],
        },

      }
    }
  },
  [FLOW_TYPE.SERVICE_PARALLEL]: {
    name: '接入服务-并行',
    type: FLOW_TYPE.SERVICE_PARALLEL,
    rule: {
      nodeType: [NODE_TYPE.SERVICE],//允许的节点类型
      leafNode: [NODE_TYPE.SERVICE], //每条路径允许的叶子节点--接入服务节点
      nodesRule: { //每种节点的规则
        [NODE_TYPE.START]: {
          connectInMax: 0,
          connectOutMax: Infinity,
          parentNode: [],
          childNode: [
            {
              type: NODE_TYPE.SERVICE,
              // 如果子节点是 接入服务节点的话，可以有无数个
              limit: [0, Infinity],
            },
          ],
          siblingNode: [],
        },
        [NODE_TYPE.SERVICE]: {
          connectInMax: Infinity,
          connectOutMax: 0,
          parentNode: [
            {
              type: NODE_TYPE.START,
              limit: [0, 1],
            }
          ],
          childNode: [],
          siblingNode: [
            {
              type: NODE_TYPE.SERVICE,
              limit: [0, Infinity],
            },
          ],
        },
      }
    }
  },
}

/**画布配置 */
export const graphConfig: Partial<Options.Manual> = {
  // 开启画布可拖拽
  // scroller: {//2.x直接使用插件
  //   pannable: true,
  //   enabled: true,
  //   autoResize:true,
  //   //pageVisible: true,
  // },
  // // 对齐线
  // snapline: true, //2.x直接使用插件
  // 开启鼠标滚轮缩放
  // mousewheel: true,
  // autoResize: true,
  scaling: {
    min: 0.5,
    max: 5,
  },
  background: {
    color: '#fff',
  },
  // 后面可以按需要抛配置项
  grid: {
    size: 10, // 网格大小 10px
    visible: true, // 渲染网格背景
  },
  preventDefaultBlankAction: false,
}

/**高亮规则配置 */
export const highlightingConfig = {
  // 链接桩 可被链接时 的高亮规则
  magnetAvailable: {
    name: 'stroke',
    args: {
      attrs: {
        fill: '#fff',
        stroke: '#47C769',
      },
    },
  },
  // 连线过程中，自动吸附到链接桩时 的高亮规则
  magnetAdsorbed: {
    name: 'stroke',
    args: {
      attrs: {
        fill: '#fff',
        stroke: '#06f545',
      },
    },
  },
}
