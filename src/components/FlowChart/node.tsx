import { Cell, Graph, Node } from 'csr!@antv/x6'
import 'csr!@antv/x6-react-shape'
import FlowChart from '.'
import RectangleNode from './Component/RectangleNode'
import { FLOW_TYPE, Direction } from './config/flows'
import { register } from 'csr!@antv/x6-react-shape'; //x6 v2版本中使用方法
import { NODE_TYPE, NODE_TYPE_CONFIG } from './config/nodes'
import { GraphData, IBusiData, INodeData, IPosition } from './dataManager'
import $ from 'jquery'
import { Modal, message } from 'antd'
import nodeMenu from './Component/NodeMenu'
import { genBusiDataName } from '@/util/flow'

export const layoutMargin = {
  x: 60,
  // 太小的话 连接线会拐弯
  y: 86,
}

export const RECTANGLE_NODE = {
  name: 'custom-react-node',
  // name:'RECTANGLE_NODE',
  defaultWidth: 178,
  defaultHeight: 36,
}

export enum PORT_TYPE {
  'IN' = 'IN',
  'OUT' = 'OUT',
}

interface INodeManagerParam {
  flowRef: FlowChart
}

export default class NodeManager {
  graphRef: Graph
  flowRef: FlowChart
  layoutMargin = { //节点展开-收缩时的间距
    x: 60,
    y: 86,
  }
  constructor(data: INodeManagerParam) {
    this.flowRef = data?.flowRef  //flowRef
    this.graphRef = data?.flowRef?.getGraphRef() //flowRef._graphRef
    this.init()
  }

  private init() {
    this.registerNode()
  }
  setPortsConfig() {
    const inDegree = this.flowRef.direction == Direction.X ? 'left' : 'top' //入度的连接桩位置
    const outDegree = this.flowRef.direction == Direction.X ? 'right' : 'bottom' //出度的连接桩位置
    return {
      groups: {
        [PORT_TYPE.IN]: {
          position: inDegree,
          attrs: {
            circle: {
              r: 4,
              // 不能从这个链接桩出发去连接别人
              // 但是可以被连接
              magnet: 'passive',
              stroke: '#5F95FF',
              strokeWidth: 1,
              fill: '#fff',
            },
          },
        },
        [PORT_TYPE.OUT]: {
          position: outDegree,
          attrs: {
            circle: {
              r: 4,
              magnet: true,
              stroke: '#5F95FF',
              strokeWidth: 1,
              fill: '#fff',
            },
          },
        },
      },
      items: [
        {
          id: PORT_TYPE.IN,
          group: PORT_TYPE.IN,
        },
        {
          id: PORT_TYPE.OUT,
          group: PORT_TYPE.OUT,
        },
      ],
    }
  }

  private registerNode() {
    const self = this
    // Graph.registerNode(
    //   RECTANGLE_NODE.name,
    //   {
    //     inherit: 'react-shape',
    //     component(node: Node) {
    //       return (
    //         <RectangleNode
    //           node={node}
    //           childNode={self.flowRef.nodeManager.getChildNode(node.id)}
    //           flowType={self.flowRef.options.type}
    //           addNodeTool={self.flowRef.nodeManager.addNodeTool}
    //           renderNodeContent={self.flowRef.options.renderNodeContent}
    //           toggleCallback={(node, collapsed) => self.toggleCollapse(node, collapsed)}
    //         />
    //       )
    //     },
    //     ports: this.setPortsConfig(),
    //     zIndex: 1,
    //     attrs: {
    //       root: {
    //         magnet: false,
    //       },
    //       body: {
    //         fill: '#fff',
    //         // stroke: '#000',
    //       },
    //     },
    //     data: {
    //       nodeData: {},
    //       busiData: {},
    //     },
    //   },
    //   true
    // )
    // 自定义节点-x6 v2方法
    register({
      shape: 'custom-react-node',
      component({ node }) {
        return (
          <RectangleNode
            node={node}
            childNode={self.flowRef.nodeManager.getChildNode(node.id)}
            flowType={self.flowRef.options.type}
            addNodeTool={self.flowRef.nodeManager.addNodeTool}
            renderNodeContent={self.flowRef.options.renderNodeContent}
            toggleCallback={(node, collapsed) => self.toggleCollapse(node, collapsed)}
          />
        )
      },
      ports: this.setPortsConfig(),
      zIndex: 1,
      attrs: {
        root: {
          magnet: false,
        },
        body: {
          fill: '#fff',
          // stroke: '#000',
        },
      },
      data: {
        nodeData: {},
        busiData: {},
      },

    })
  }

  /**
   * 新增节点、边
   * @param nodeType
   * @param parentNodeId
   */
  addNode = (nodeType: NODE_TYPE, parentNodeId?: string) => {
    // 新增节点是服务节点时，需要校验：当前流图中的服务节点类型是否达到上限值
    if (nodeType == NODE_TYPE.SERVICE) {
      // 流图类型：非条件路由--校验数量限制即可
      if (this.flowRef.options.type != 'SERVICE') {
        const parentNode = this.graphRef.getCellById(this.flowRef.rootNodeId)
        const allChildren = this.graphRef.getSuccessors(parentNode)
        const serviceNodesNum = allChildren?.filter((item) => {
          const { nodeData } = item.getData<INodeData>() || {}
          return nodeData.type === nodeType
        })
        if (serviceNodesNum.length >= this.flowRef.options?.maxServiceNodesNum) {
          message.info('当前服务节点数目达到上限,禁止添加服务节点')
          return
        }
      } else { //  流图类型：条件路由--同一路由节点下接入服务节点不超过最大数量限制
        const serviceNodesNum = this.getChildNode(parentNodeId, NODE_TYPE.SERVICE)
        if (serviceNodesNum.length >= this.flowRef.options?.maxServiceNodesNum) {
          message.info('禁止添加！同一路由节点下,接入服务节点书面不超过服务配置数目')
          return
        }
      }
    }

    const self = this
    const isRootNode = nodeType === NODE_TYPE.START
    const nodeConfig = NODE_TYPE_CONFIG[nodeType]
    const { name } = nodeConfig || {}

    const target = this.graphRef.addNode({
      id: isRootNode ? this.flowRef.rootNodeId : undefined,
      position: this.flowRef.layout?.calculateNodePositon(parentNodeId),
      width: NODE_TYPE_CONFIG[nodeType].style.width,
      height: NODE_TYPE_CONFIG[nodeType].style.height,
      shape: RECTANGLE_NODE.name,
      component(node: Node) {
        return (
          <RectangleNode
            node={node}
            childNode={self.flowRef.nodeManager.getChildNode(node.id)}
            flowType={self.flowRef.options.type}
            addNodeTool={self.flowRef.nodeManager.addNodeTool}
            renderNodeContent={self.flowRef.options.renderNodeContent}
            toggleCallback={(node, collapsed) => self.toggleCollapse(node, collapsed)}
          />
        )
      },
      data: {
        nodeData: {
          type: nodeType,
          name,
        },
        busiData: {},
      },
    })
    parentNodeId &&
      this.flowRef.edgeManager.addEdge({
        source: {
          cell: parentNodeId,
          port: PORT_TYPE.OUT,
        },
        target: {
          cell: target?.id,
          port: PORT_TYPE.IN,
        },
      })

    if (this.flowRef.direction == Direction.X) {
      this.flowRef.layout.forLayoutWhenAddNodeForX(target?.id)
    }


    //如果添加的是路由节点，查看兄弟节点中是否有default节点，没有的话再同步增加默认节点
    if (nodeType === NODE_TYPE.ROUTE) {
      const defaultNodes = this.getChildNode(parentNodeId, NODE_TYPE.ROUTE_DEFAULT)
      if (!defaultNodes?.length) {
        this.addNode(NODE_TYPE.ROUTE_DEFAULT, parentNodeId)
      }
    }
    //添加完子节点后，需要再更新下父节点，父节点上有个状态需要重新渲染
    const currentNode = this.graphRef.getCellById(parentNodeId) as Node
    const data = currentNode?.getData() || {}
    const tmpstr = new Date().getTime() //随便改一点，让它重新触发父节点render，这个字段tmpstr没什么用的
    this.updateNodeData(parentNodeId, { ...data.busiData, 'tmpstr': tmpstr })

  }

  /**
   * 节点收缩/展开
   */
  toggleCollapse(node: Node, collapsed: boolean) {
    const graphData = this.flowRef.dataManager.getGraphData()
    const { nodes } = graphData
    // step0:准备工作,管理父子关系 -- 部分节点可能会有多个父亲，先格式化，让每个节点只有一个父节点
    const { edges, needPickOutEdge } = this.flowRef.layout.initEdge(graphData?.edges) //初始化边
    graphData.edges = edges
    // step1:找到当前节点的后续所有节点，改变其收缩/展开的状态
    const allChilds = this.flowRef.nodeManager.getSuccessors(node.id)
    const childsMap = {}
    allChilds.forEach((element) => {
      childsMap[element.id] = element
      if (!collapsed == true) {
        //展开状态要把节点上的，展开收缩标识重置下
        element.prop().isCollapsed = true
      }
      element.toggleVisible(!collapsed)
    })
    // step2:在串行/并行流图中，收缩/展开不会出现节点重叠现象，以下只针对非并行\串行流图
    // 如果是X方向的树，收缩时，点击节点下方的所有节点要平移上去；
    //                       展开时，点击节点下方的所有节点要平移下去，且后续子节点位置要计算，否则会出现节点重叠等(在串行、并行时，不可能发生这种情况)
    if (this.flowRef.direction == Direction.X && ![FLOW_TYPE.SERVICE_PARALLEL, FLOW_TYPE.SERVICE_SERIAL].includes(this.flowRef.options.type)) {
      if (allChilds.length <= 1) {
        //只有一个子节点不需要调整相临节点的高度
        return
      }
      allChilds?.sort((a, b) => { // 节点按照Y排序
        const aY = a.getProp().position?.y
        const bY = b.getProp().position?.y
        return aY - bY
      })
      const endY = allChilds[allChilds.length - 1].getProp().position.y
      const beginY = node.getProp().position.y
      let first1 = [] //保存所有需要移动的下方节点
      first1 = nodes.filter((item) => {
        if (item.id == 'start') return false
        const { position } = item
        if (position.y > beginY) {
          return true
        }
      })
      // 情况一：收缩 --当前节点之下的整体往上移
      if (!collapsed == false) {
        first1?.forEach((item) => {
          const { position } = item
          position.y = position.y - (endY - beginY)
          const nodeitem = this.graphRef.getCellById(item.id)
          nodeitem.setProp('position', {
            ...position,
          })
        })
      }
      // 情况二: 展开 -- 当前节点之下的整体往下移 + 子节点坐标计算
      if (!collapsed == true) {
        // 1.去掉当前节点本身的子节点，这些节点高度不做移动
        first1 = first1.filter((item) => {
          if (childsMap[item.id]) {
            return false
          }
          return true
        })
        // 2.设置当前节点本身的子节点的位置 
        const sortedLeafNodes: any = []
        //函数功能:递归找到所点击节点的叶子节点
        const getLeafNodesByRouterLevel = (nodeId: string, graphData: GraphData, level: number) => { //level为当前节点距离根节点的层数
          const directChildNodes = this.flowRef.dataManager.sortChildNodeByRouteLevel(nodeId, graphData)
          if (directChildNodes.length > 0) {
            directChildNodes.map(childNode => {
              getLeafNodesByRouterLevel(childNode.id, graphData, level + 1)
            })
          } else {
            const nodeitem = this.graphRef.getCellById(nodeId)
            sortedLeafNodes.push({
              ...nodeitem,
              level: level //表示距离根节点的层数
            })
          }
        }
        // 2.1 深度优先遍历找到当前节点的叶子节点 --叶子节点排序，且保证同一父亲的叶子节点相邻
        getLeafNodesByRouterLevel(node.id, graphData, 0)
        // 2.2 设置叶子节点的Y位置--确保叶子节点不重叠，否则后续一定会重叠
        sortedLeafNodes.map((leafNode: any, index: number) => {
          const nodeitem = this.graphRef.getCellById(leafNode.id)
          nodeitem.setProp('position', {
            x: nodeitem.getProp().position.x,
            y: node.getProp().position.y + index * this.layoutMargin.y
          })
        })
        //   2.3递归，从叶子节点往前处理，直到所点击的节点
        const dealedChilds = {} //保存已经处理过的节点
        sortedLeafNodes.map((item: any) => {
          this.flowRef.nodeManager.dealExpandNodesPosition(item, dealedChilds, node)
        })
        // 2.44: 其余节点整体下移
        first1?.forEach((item) => {
          const { position } = item
          position.y = position.y + (sortedLeafNodes.length - 1) * (this.layoutMargin.y)
          const nodeitem = this.graphRef.getCellById(item.id)
          nodeitem.setProp('position', {
            ...position,
          })
        })

      }


    }

  }


  /**
   * 删除指定节点
   */
  deleteNode = (nodeId: string) => {
    // 根节点不可以删除
    if (nodeId === this.flowRef.rootNodeId) return
    const node = this.graphRef.getCellById(nodeId)
    this.flowRef.highlight([nodeId])
    Modal.confirm({
      maskClosable: true,
      centered: true,
      content: '确认删除该节点吗',
      onOk: () => {
        const { nodeData } = (node?.data as INodeData) || {}
        const [parentNode] = this.getParentNode(nodeId) || []
        if (nodeData?.type === NODE_TYPE.ROUTE) {
          const routeNodes = this.getChildNode(parentNode?.id, NODE_TYPE.ROUTE)
          const defaultNodes = this.getChildNode(parentNode?.id, NODE_TYPE.ROUTE_DEFAULT)
          if (defaultNodes?.length && routeNodes?.length <= 1) {
            // 移除路由default节点
            defaultNodes[0]?.remove()
          }
        }
        // 移除当前节点
        node?.remove()
        if (parentNode) {
          const data = parentNode?.getData() || {}
          const tmpstr = new Date().getTime() //随便改一点，让它重新触发父节点render，这个字段tmpstr没什么用的
          this.updateNodeData(parentNode.id, { ...data.busiData, 'tmpstr': tmpstr })
        }
      },
      onCancel: () => {
        this.flowRef.unHighlight([nodeId])
      },
    })
  }

  /**
   * 复制指定节点
   */
  copyNode = (nodeId: string) => {
    const tmpCell = this.graphRef.getCellById(nodeId)
    if (!tmpCell) {
      return
    }
    //先复制
    this.graphRef.copy([tmpCell])
    const cells = this.graphRef.paste({ offset: 32 })
    //把ID改一下
    const newName = genBusiDataName(cells[0].data.nodeData.type)
    cells[0].data.busiData.name = newName
    //先移除原有的工具
    cells[0].removeTools()
    //再添加上新工具
    this.flowRef.nodeManager.addNodeTool(cells[0])
    this.graphRef.cleanSelection()
    this.graphRef.select(cells)
  }

  updateNodeData(nodeId: string, data: IBusiData) {
    const cell = this.graphRef.getCellById(nodeId)
    const curData = cell?.getData<INodeData>()
    cell?.setData(
      {
        ...curData,
        busiData: {
          ...data,
        },
      },
      { overwrite: true }
    )
    // if (Direction.X == this.flowRef.direction) {
    //   //横向坐标系下，更新了节点，还要同步处理它下方的节点
    //   //为什么要加下200毫秒延迟，发现上方cell.setData执行完之后，立即取的时候没拿到最新的，
    //   setTimeout(() => {
    //     this.transNodeYForUpdate(cell)
    //   }, 200)

    // }
  }

  /**递归处理父节点的位置*/
  dealExpandNodesPosition(curnode: any, dealedChilds: any, clickNode: any) {
    const parentNode = this.flowRef.nodeManager.getParentNode(curnode.id)[0]
    if (!dealedChilds.hasOwnProperty(parentNode.id)) { //dealedChilds需要考虑如果两个孩子都有同一个父亲，那么其实父亲已经处理过了，那么就不处理了
      // 设置父亲的Y轴位置和最上面的孩子一样，x坐标不变
      const nodeitem = this.graphRef.getCellById(curnode.id)
      parentNode.setProp('position', {
        x: parentNode.getProp().position.x,
        y: nodeitem.getProp().position.y //y是点击的节点
      })
      // 把处理过的节点加进去
      dealedChilds[parentNode?.id] = parentNode

      // 现在开始递归处理父亲的父亲,直到处理到所点击的收缩/展开节点
      if (parentNode.id != clickNode.id) {
        this.flowRef.nodeManager.dealExpandNodesPosition(parentNode, dealedChilds, clickNode)
      }
    }
  }


  /**
  * 给定节点id
  * 从当前id开始，往下爬
  * 返回所有包含该节点的下游路径
  * 其中路径列表不包含当前节点的id
  * */
  getDownPathNodes(nodeId: string, paths: Cell[][] = [], index = 0, isIncludeCurNode = false) {
    const childNodes = this.getChildNode(nodeId)
    const curNode = this.graphRef.getCellById(nodeId)
    if (childNodes?.length) {
      paths[index] = paths[index] || []
      const curPath = paths[index]
      const pathCopy = [...curPath]
      childNodes.forEach((item, i) => {
        // 如果有多个子节点
        // 复制出一条新路径，并追加当前子节点
        if (i > 0) {
          paths.push([...pathCopy, item])
          return this.getDownPathNodes(item?.id, paths, paths?.length - 1)
        } else {
          curPath.push(item)
          return this.getDownPathNodes(item?.id, paths, index)
        }
      })
    }
    if (isIncludeCurNode) {
      paths?.forEach((item) => item.unshift(curNode))
    }
    return paths
  }

  /**
   * 给定节点id
   * 从当前id开始，往上爬
   * 返回包含该节点的上游路径
   * @param paths 初始路径列表
   * @param index 需要处理第几条路径
   * @param isIncludeCurNode 返回的路径列表 里是否包含当前节点 默认不包含
   * */
  getUpPathNodes(
    nodeId: string,
    paths: Cell[][] = [],
    index = 0,
    isIncludeCurNode = false
  ): Cell<Cell.Properties>[][] {
    const parentNodes = this.getParentNode(nodeId)
    const curNode = this.graphRef.getCellById(nodeId)
    if (parentNodes?.length) {
      paths[index] = paths[index] || []
      const curPath = paths[index]
      const pathCopy = [...curPath]
      parentNodes.forEach((item, i) => {
        // 如果有多个父节点
        // 复制出一条新路径，并追加当前父节点
        if (i > 0) {
          paths.push([...pathCopy, item])
          return this.getUpPathNodes(item?.id, paths, paths?.length - 1)
        } else {
          curPath.push(item)
          return this.getUpPathNodes(item?.id, paths, index)
        }
      })
    }
    // 现在节点路径的顺序 是从下游指向上游
    // 做个反转，改成顺序： 上游  => 下游
    const reversePaths = paths?.map((item) => item.reverse())
    if (isIncludeCurNode) {
      reversePaths?.forEach((item) => item.push(curNode))
    }
    return reversePaths
  }

  /** 获取父节点 */
  getParentNode(nodeId: string): Cell[] {
    if (!nodeId) return []
    const parentNodeId = this.flowRef
      .getGraphData()
      ?.edges?.filter((item) => item?.target?.cell === nodeId)
      ?.map((item) => item?.source?.cell)
    //! 自带函数有问题； 自动连线时，节点直接连到根节点时 返回的父节点有时不包含根节点
    // return this.graphRef.getPredecessors(node, { distance: 1, deep: true })
    return parentNodeId?.map((item) => this.graphRef.getCellById(item))
  }

  /**
   * 函数功能：获取指定id的所有子节点/指定类型子节点
   * */
  getChildNode(parentNodeId: string, nodeType?: NODE_TYPE): Cell[] {
    if (!parentNodeId) return []
    const parentNode = this.graphRef.getCellById(parentNodeId)
    const allChildren = this.graphRef.getSuccessors(parentNode, { distance: 1, breadthFirst: true })
    if (nodeType)
      return allChildren?.filter((item) => {
        const { nodeData } = item.getData<INodeData>() || {}
        return nodeData.type === nodeType
      })
    return allChildren || []
  }

  /** 获取节大小 */
  getNodeBBoxSize(nodeId: string): { width: number; height: number } {
    const node = this.graphRef.getCellById(nodeId)
    const view = this.graphRef.findViewByCell(node)
    const bbox = view?.getBBox() //获取节点的包围盒
    // 计算先于渲染的话，返回的节点宽度不准确
    const defaultWidth = RECTANGLE_NODE.defaultWidth
    return {
      width: Math.max(bbox?.width, defaultWidth),
      height: Math.max(bbox?.height, RECTANGLE_NODE.defaultHeight),
    }
  }

  /**
   * 主要是给路由节点 排序用
   * 查找路由节点的优先级
   */
  getRouteNodeLevel(nodeId: string) {
    const edge = this.flowRef.getGraphData().edges?.find((item) => item.target?.cell === nodeId)
    return edge?.data?.level
  }

  /**
   * 更新节点位置
   */
  updateNodePosition(
    nodeId: string,
    newPosition: Partial<IPosition>,
    options?: { isRelative: boolean }
  ) {
    const { isRelative = false } = options || {}
    const node = this.graphRef.getCellById(nodeId)
    const position = node?.getProp('position')
    if (isRelative) {
      Object.keys(newPosition).forEach((key: keyof IPosition) => {
        newPosition[key] = position[key] + newPosition[key]
      })
    }
    node.setProp('position', {
      ...position,
      ...newPosition,
    })
  }

  /**获取除开始节点以外的其他根节点 */
  getOtherRootNode() {
    const rootNodes = this.graphRef.getRootNodes()
      ?.filter((item) => item.id !== this.flowRef.rootNodeId)
    return rootNodes
  }
  /**
   * 获取所有游离节点
   */
  getFreeNode() {
    const rootNodes = this.getOtherRootNode()
    let nodes = [...rootNodes]
    rootNodes?.forEach((item) => {
      const childNodes = this.graphRef.getSuccessors(item) as unknown as Node[]
      nodes = [...nodes, ...childNodes]
    })
    return nodes
  }
  /** 获取叶子节点 */
  getLeafNodes() {
    return this.graphRef.getLeafNodes()
  }

  /** 获取根节点 */
  getRootNodes() {
    return this.graphRef.getRootNodes()
  }


  /** 节点的后续节点 不包含当前节点 */
  getSuccessors(nodeId: string): Cell[] {
    if (!nodeId) return []
    const node = this.graphRef.getCellById(nodeId)
    return this.graphRef.getSuccessors(node)
  }


  /**添加节点小工具--增加节点左侧的 展开/收缩 btn
   *在指定位置处渲染一个按钮 button，支持自定义按钮的点击交互
  */
  addNodeTool = (node: Cell) => {
    if (node.hasTool('button')) return
    node.addTools({
      name: 'button',
      args: {
        markup: [
          {
            tagName: 'foreignObject',
            attrs: {
              y: this.flowRef.direction == Direction.X ? 25 : -20, //沿X排布tools往下点，不然会挡住联接桩
              x: this.flowRef.direction == Direction.X ? 70 : node.getSize()?.width - 40,//x坐标70是试出来的，没什么逻辑，主要是不遮挡tools
              // 随便写的小宽度 下面有 overflow: 'visible'
              // 太大的话hover后 不好离开
              width: 1,
              height: 1,
              nodeToolForeignObjectId: node?.id,
              overflow: 'hidden',
            },
            children: [
              {
                tagName: 'body',
                ns: 'http://www.w3.org/1999/xhtml',
                attrs: {
                  xmlns: 'http://www.w3.org/1999/xhtml',
                  style: 'width: 100%; height: 100%; background: transparent;',
                },
                children: [
                  {
                    tagName: 'div',
                    className: 'node-menu',
                    attrs: {
                      id: node?.id,
                      style: 'width: 0; height: 0;',
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
    })
  }
  /**
   * 增加菜单--鼠标悬浮在节点上时，出现选项菜单
   */
  addNodeMenu = (node: Node) => {
    // node-tool-foreign-object-id 这个属性 取自addNodeTool里的nodeToolForeignObjectId
    // const view = this.graphRef.view.$(`foreignObject[node-tool-foreign-object-id='${node?.id}']`) //V2中这种写法不支持了
    const toolNode = $(`foreignObject[node-tool-foreign-object-id='${node?.id}']`)
    toolNode.css('overflow', 'visible')
    nodeMenu(node, document.getElementById(node?.id), this.flowRef)
  }
  /**
   * 删除菜单--鼠标离开节点时，菜单消失
   */
  deleteNodeMenu = (node: Node) => {
    const toolNode = $(`foreignObject[node-tool-foreign-object-id='${node?.id}']`)
    toolNode.css('overflow', 'hidden')
  }




}