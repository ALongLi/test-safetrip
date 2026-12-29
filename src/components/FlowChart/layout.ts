/** 布局相关 */
import { Graph, Node } from 'csr!@antv/x6'
import FlowChart from '.'
import { NODE_TYPE, NODE_TYPE_CONFIG } from './config/nodes'
import { FLOW_TYPE, Direction } from './config/flows'
import { GraphData, IEdge, IEdgeData, INode, INodeData } from './dataManager'
import { RECTANGLE_NODE } from './Component/RectangleNode'
import { IToolBarType } from './Component/ToolBar'
import { isFull } from './Component/FullScreen'
import { showLoading, hideLoading } from '@/components/SpinLoading'
import './layout.scss'

interface INodeManagerParam {
  flowRef: FlowChart
}

interface IPosition {
  x: number
  y: number
}

export default class Layout {
  graphRef: Graph
  flowRef: FlowChart
  layoutMargin = {
    x: 60,
    y: 86 // 太小的话 连接线会拐弯
  }
  constructor(data: INodeManagerParam) {
    this.flowRef = data?.flowRef
    this.graphRef = data?.flowRef?.getGraphRef()
  }

  //高亮 边/节点
  highlight = (
    nodeIds: string[],
    style?: {
      borderColor: string
    }
  ) => {
    const { borderColor = '#FEB663' } = style || {}
    if (!nodeIds?.length) return
    nodeIds.forEach((item) => {
      const cell = this.graphRef.getCellById(item)
      const ieEdge = this.graphRef.isEdge(cell)

      if (ieEdge) {
        cell.setData({
          lineStroke: cell.getAttrs()?.line.stroke,
        })
        cell.attr('line/stroke', borderColor || 'red')
      } else {
        cell.setData<INodeData>({
          ...cell.getData<INodeData>(),
          nodeData: {
            ...cell.getData<INodeData>()?.nodeData,
            isHighLight: true,
            highLightColor: borderColor,
          },
        })
      }
    })
  }
  //取消高亮
  unHighlight = (nodeIds: string[]) => {
    nodeIds.forEach((item) => {
      const cell = this.graphRef.getCellById(item)
      const ieEdge = this.graphRef.isEdge(cell)
      if (ieEdge) {
        const { lineStroke } = cell.getData<IEdgeData>()
        cell.attr('line/stroke', lineStroke)
        return
      }
      cell.setData<INodeData>({
        ...cell.getData<INodeData>(),
        nodeData: {
          ...cell.getData<INodeData>()?.nodeData,
          isHighLight: false,
        },
      })
    })
  }
  fullScreen() {
    const graphContainerRef = this.flowRef.graphContainerRef//id="flow-strategy"
    const rootWrap = graphContainerRef?.parentElement?.parentElement?.parentElement //找到最外层--包裹id="flow-strategy"的div
    const className = rootWrap.className

    if (className.indexOf('fullScreenCustom') > -1) {
      //当前是全屏状态，则去掉样式fullScreenCustom
      rootWrap.className = className.replace('fullScreenCustom', '')
      graphContainerRef.className = graphContainerRef.className.replace('flowStrategyFull', '')
    } else {
      //非全屏，则增加全屏样式fullScreenCustom
      rootWrap.className = `${className} fullScreenCustom`
      graphContainerRef.className = `${graphContainerRef.className} flowStrategyFull`

    }

    // x6-graph-scroller这个div要重新设下高度，因为全屏是是整个显示器宽高为基准容器，非全屏时是页面上的一个div为容器
    for (let i = 0; i < rootWrap.childNodes.length; i++) {
      if (rootWrap.childNodes[i].className.indexOf('x6-graph-scroller') > -1) {
        rootWrap.childNodes[i].style.height = '100%'
        return
      }
    }
  }
  adaptive() {
    const graphContainerRef = this.flowRef.graphContainerRef
    const isFullScreen = isFull(this.flowRef.graphContainerRef)
    const parentElement = graphContainerRef?.parentElement?.parentElement?.parentElement
    // 切换全屏后，容器的大小会变 所以需要重置下，否则计算的居中位置 视觉上有误差
    this.flowRef
      .getGraphRef()
      ?.resize(
        isFullScreen ? screen.width : parentElement?.offsetWidth,
        isFullScreen ? screen.height : parentElement?.offsetHeight
      )
    if (this.flowRef.direction == Direction.X) {
      //模向坐标跟容器对齐全，因为它是从最左侧开始
      this.graphRef.positionContent('top-left', { padding: { left: 30, top: 100 } })
    } else {
      //竖上坐标跟内容视口对齐全，它是居中展示
      this.graphRef.positionContent('top', { padding: { top: 20 } })
    }
  }

  //-------------------------------------布局计算相关-------------------------
  /**
  * 计算新增节点的坐标
  * @param parentNodeId
  * @returns
  */
  calculateNodePositon = (parentNodeId?: string) => {
    let position = {}
    if (this.flowRef.direction == Direction.X) {
      position = this.calculateForX(parentNodeId)
    } else {
      position = this.calculateForY(parentNodeId)
    }
    return position
  }

  //Y方向，计算新节点的坐标 --x:最右侧节点右边 y:同其他孩子一样
  calculateForY = (parentNodeId?: string) => {
    // 没有父节点，按根节点对待
    const defaultWidth = RECTANGLE_NODE.defaultWidth
    const rootNodeNewX = (this.flowRef.graphContainerRef?.offsetWidth - defaultWidth) / 2
    if (!parentNodeId)
      return {
        x: Number(rootNodeNewX.toFixed(1)),
        y: 30,
      }
    const sortedChildNodes = this.flowRef.dataManager.sortSuccessorsByPositionX(
      parentNodeId,
      this.flowRef.getGraphData()
    )
    const rightestNode = sortedChildNodes[sortedChildNodes?.length - 1]
    const node = this.flowRef.dataManager.getCellById(parentNodeId) as INode
    const { x, y } = node?.position || {}
    const { x: rightmostX, } = rightestNode?.position || {}
    const newX = rightmostX
      ? rightmostX +
      this.layoutMargin.x +
      this.flowRef.nodeManager.getNodeBBoxSize(rightestNode?.id)?.width
      : x
    const newY =
      y + this.layoutMargin.y + this.flowRef.nodeManager.getNodeBBoxSize(node?.id)?.height
    return {
      x: Number(newX.toFixed(1)),
      y: Number(newY.toFixed(1)),
    }
  }
  //X方向，计算新节点的坐标
  calculateForX = (parentNodeId?: string) => {
    // 没有父节点，按根节点对待
    //决策流用两倍宽度的配置
    let newX, newY
    const node = this.flowRef.dataManager.getCellById(parentNodeId) as INode
    const { x, y } = node?.position || {}
    if (!parentNodeId)
      return {
        x: 200,
        y: 30,
      }
    const childNodesList = this.flowRef.dataManager.sortChildNodesByPositionY(
      parentNodeId,
      this.flowRef.getGraphData()
    )
    if (childNodesList.length == 0) {
      newX = x + this.layoutMargin.x + node.size.width
      newY = y
    } else {
      const lastChild = childNodesList[childNodesList?.length - 1]
      const { x: rightmostX, y: rightmostY } = lastChild?.position || {}
      newX = rightmostX
      newY = rightmostY + this.layoutMargin.y + node.size.height
    }

    return {
      x: Number(newX.toFixed(1)),
      y: Number(newY.toFixed(1)),
    }
  }

  /*
   * 添加完新节点后，格式化布局--上下居中
  */
  forLayoutWhenAddNode = () => {
    if (this.flowRef.direction == Direction.Y) {
      // 如果是串行的--不需要格式化
      if (this.flowRef.options.type == FLOW_TYPE['SERVICE_SERIAL']) return
      // 如果是并行的--简单格式化
      if (this.flowRef.options.type == FLOW_TYPE['SERVICE_PARALLEL']) {
        this.forLayoutYForParallel()
      } else {//条件路由
        this.formatLayoutY()
      }
    }
  }
  //新增节点时：x方向格式化布局 =》把在当前节点之下的节点全部平移
  forLayoutWhenAddNodeForX(nodeId: string) {
    if (nodeId === this.flowRef.rootNodeId) return
    const graphData = this.flowRef.getGraphData()
    const currentNode = this.flowRef.dataManager.getCellById(nodeId)
    const fatherNode = this.flowRef.nodeManager.getParentNode(nodeId)
    const {
      position: { x, y },
      data: { nodeData },
    } = currentNode
    //第一步筛选出Y轴上大于出所有当前节点的数据，这些节点需要随着新加节点动态调整
    const first1 = graphData.nodes.filter((item) => {
      const { position } = item
      if ([NODE_TYPE.ROUTE, NODE_TYPE.ROUTE_DEFAULT].includes(nodeData.type)) {
        if (position.y > y) {
          //因为路由节点是是在Y轴增加，且画布中节点位于当前节点Y轴下方，把这些节点筛选出来，这些节点需要重新计算下高度
          return true
        }
      }
    })
    const first2 = first1?.map((item) => {
      const { position } = item
      let yVal = position.y + this.layoutMargin.y + currentNode?.size?.height
      if (fatherNode[0]?.getProp().position.y == y) {
        //添加第一个路由节点，此时跟父级节点在同一个Y轴上，此时它后续节点只要加个layout.y即可， 不然加太多页面不好看
        yVal = position.y + 5
      }
      return {
        ...item,
        position: {
          x: position.x,
          y: yVal,
        },
      }
    })
    if (first2.length > 0) {
      this.updateGraphNodePosition(first2)
    }
    if (fatherNode[0]) {
      //最后再更新下父节点，主要目的是更新下显示的数字
      const data = fatherNode[0]?.getData()
      this.flowRef.nodeManager.updateNodeData(fatherNode[0].id, data.busiData)
    }
  }

  /**流图类型是"接入服务-并行"时，Y方向格式化
   *每个节点的坐标根据索引直接计算
  */
  forLayoutYForParallel() {
    const graphData = this.flowRef.getGraphData();
    const rootNode = this.flowRef.dataManager.getCellById(
      this.flowRef.rootNodeId,
      graphData?.nodes
    );

    if (!rootNode) {
      console.error("根节点未找到:", this.flowRef.rootNodeId);
      return;
    }

    // 1. 构建节点层级映射
    const nodeLevels = new Map<string, number>();
    const nodeChildren = new Map<string, any[]>();

    // 递归函数计算节点层级和子节点
    const calculateNodeLevels = (nodeId: string, level: number) => {
      nodeLevels.set(nodeId, level);

      const children = this.flowRef.nodeManager.getChildNode(nodeId);
      nodeChildren.set(nodeId, children);

      children.forEach(child => {
        calculateNodeLevels(child.id, level + 1);
      });
    };

    // 从根节点开始计算
    calculateNodeLevels(this.flowRef.rootNodeId, 0);

    // 2. 找到最大层级深度
    const maxLevel = Math.max(...Array.from(nodeLevels.values()));

    // 3. 按层级分组节点
    const levelGroups = new Map<number, any[]>();
    for (let level = 0; level <= maxLevel; level++) {
      levelGroups.set(level, []);
    }

    nodeLevels.forEach((level, nodeId) => {
      const node = this.flowRef.dataManager.getCellById(nodeId, graphData?.nodes);
      if (node) {
        levelGroups.get(level)?.push(node);
      }
    });

    // 4. 计算每个层级的布局
    const rootX = rootNode.position.x;
    const rootY = rootNode.position.y;

    // 设置根节点位置
    rootNode.position = { x: rootX, y: rootY };

    // 计算每个层级的布局
    for (let level = 1; level <= maxLevel; level++) {
      const nodes = levelGroups.get(level) || [];
      const parentLevel = level - 1;

      // 计算该层级节点在X轴上的分布
      const centerIndex = (nodes.length - 1) / 2;

      nodes.forEach((node, index) => {
        // 计算X位置（水平居中分布）
        const xPosition = rootX - (centerIndex - index) *
          (this.layoutMargin.x + NODE_TYPE_CONFIG[NODE_TYPE.SERVICE].style.width);

        // 计算Y位置（基于层级深度）
        const yPosition = rootY + level *
          (this.layoutMargin.y + NODE_TYPE_CONFIG[NODE_TYPE.SERVICE].style.height);

        node.position = { x: xPosition, y: yPosition };
      });

      // 调整父节点位置使其位于子节点中心上方
      if (level > 1) {
        const parentNodes = levelGroups.get(parentLevel) || [];

        parentNodes.forEach(parentNode => {
          const children = nodeChildren.get(parentNode.id) || [];
          if (children.length > 0) {
            // 计算子节点的平均X位置
            const childrenXSum = children.reduce((sum, child) => {
              const childNode = this.flowRef.dataManager.getCellById(child.id, graphData?.nodes);
              return sum + (childNode?.position.x || 0);
            }, 0);

            const avgX = childrenXSum / children.length;

            // 更新父节点位置
            parentNode.position.x = avgX;
            parentNode.position.y = rootY + parentLevel *
              (this.layoutMargin.y + NODE_TYPE_CONFIG[NODE_TYPE.SERVICE].style.height);
          }
        });
      }
    }

    // 5. 更新画布数据
    this.graphRef.fromJSON(graphData);

    // 6. 验证布局
    this.flowRef.verifyGraph();
  }

  /**流图类型是"接入服务-串行"时，Y方向格式化
   *每个节点的坐标根据索引直接计算
  */
  forLayoutYForSerial() {
    const graphData = this.flowRef.getGraphData()
    const formatedNodes: INode[] = [] //保存修改过位置坐标的节点，最后统一graphRef.fromJSON
    const rootNode = this.flowRef.dataManager.getCellById(this.flowRef.rootNodeId, graphData?.nodes)
    const { x: rootNodePositionX, y: rootNodePositionY } = rootNode.position

    const setChildNodePosition = (parentNodeId: string, parentNodePositionX: number, parentNodePositionY: number) => {
      // 串行--每个节点的子节点只有一个
      const childfNodeArr = this.flowRef.nodeManager.getChildNode(parentNodeId)
      if (childfNodeArr && childfNodeArr.length != 0) {
        const itemNode = this.flowRef.dataManager.getCellById(childfNodeArr[0].id) as unknown as INode
        itemNode.position.x = parentNodePositionX
        itemNode.position.y = parentNodePositionY + this.layoutMargin.y + NODE_TYPE_CONFIG[NODE_TYPE.SERVICE].style.height
        formatedNodes.push(itemNode)
        // 存在子节点就继续递归
        setChildNodePosition(itemNode.id, itemNode.position.x, itemNode.position.y)
      }
    }

    setChildNodePosition(this.flowRef.rootNodeId, rootNodePositionX, rootNodePositionY)
    graphData.nodes = [...formatedNodes, rootNode]
    this.graphRef.fromJSON(graphData)

  }


  /**
  * 指定节点id
  * 将节点id所在树的右侧节点 集体右移
  * 右移距离
  * @param nodeId
  * @param graphData 要移动的画布数据
  * @returns GraphData 返回移动后的画布数据
  */
  getFormatAtNodeTreeRightNodesData(nodeId: string, graphData: GraphData, parentNodeId: string) {
    //根据x坐标排序
    const sortedChildNodes = this.flowRef.dataManager.sortChildNodesByPositionX(
      parentNodeId,
      graphData
    )
    const getAtNodeTreeRightNodes = () => {
      // 没有子节点 则直接返回
      // 不需要新空间 无需重排
      if (sortedChildNodes?.length <= 1) return []
      let rightMostChildNode = {}
      if (this.isFormating) {
        rightMostChildNode = sortedChildNodes.filter((item) => {
          return item.id == nodeId
        })[0]
      } else {
        rightMostChildNode = sortedChildNodes[sortedChildNodes?.length - 1]
      }

      const rightMostNodeX = rightMostChildNode?.position?.x
      const atRightNodes = graphData?.nodes?.filter((item) => {
        const itemX = item.position?.x
        const isNodeSibling = sortedChildNodes?.find(
          (sortedChildNodesItem) => sortedChildNodesItem?.id === item.id
        )
        return itemX >= rightMostNodeX && !isNodeSibling
      })

      return atRightNodes
    }
    //找到在新增节点右侧的所有节点，并向右平移translateX
    const atRightNodes = getAtNodeTreeRightNodes()
    const nodes = sortedChildNodes?.length <= 1 ? [] : atRightNodes
    const translateX = this.layoutMargin.x + this.flowRef.nodeManager.getNodeBBoxSize(nodeId)?.width
    // 集体右移,给新增节点腾地方
    nodes?.forEach((item) => {
      this.flowRef.dataManager.updateNodePositionMeta(item, { x: translateX }, { isRelative: true })
    })
    return graphData
  }


  //y方向格式化布局
  isFormating = false
  formatLayoutY() {
    if (this.isFormating) return
    this.isFormating = true
    this.showAllNodes()
    let graphData = this.flowRef.getGraphData()
    const { edges, needPickOutEdge } = this.initEdge(graphData?.edges)
    graphData.edges = edges
    graphData = this.getFormatLayoutXData(this.flowRef.rootNodeId, graphData)
    //将根节点居中
    const rootNodeChild = this.flowRef.dataManager.sortChildNodeByRouteLevel(this.flowRef.rootNodeId, graphData)
    let currentRootX
    if (rootNodeChild.length > 1) {
      const newXEnd = (rootNodeChild[rootNodeChild.length - 1].position.x)  //子节点最后结束位置
      const newXBegin = rootNodeChild[0].position.x
      currentRootX = rootNodeChild[0].position.x + Number(((newXEnd - newXBegin) / 2).toFixed())
      graphData.nodes[0].position.x = currentRootX
    }
    // 此时根节点虽然在其子节点的中间，但不在画布中间，整体平移
    const targetRootX = (this.flowRef.graphContainerRef?.offsetWidth - RECTANGLE_NODE.defaultWidth) / 2
    const diffValueX = targetRootX - currentRootX
    graphData.nodes = graphData.nodes.map((item) => {
      this.flowRef.dataManager.updateNodePositionMeta(
        item,
        {
          x: diffValueX,
        },
        { isRelative: true }
      )
      return item
    })

    //格式化完，再把线加上，不然线会丢失
    needPickOutEdge.forEach((edge) => {
      edges.push(edge)
    })
    this.isFormating = false
    this.graphRef.clearCells()
    this.graphRef.fromJSON(graphData)
    this.formatFreeNode()
  }

  //x方向格式化布局
  formatLayoutX() {
    this.showAllNodes()
    let graphData = this.flowRef.getGraphData()
    const { edges, needPickOutEdge } = this.initEdge(graphData?.edges) //初始化边
    graphData.edges = edges  //格式化时只保留第一条线，因为有多条线的时候节点会乱
    graphData = this.getFormatLayoutXData_COORD_X(this.flowRef.rootNodeId, graphData)
    //格式化完，再把线加上，不然线会丢失
    needPickOutEdge.forEach((edge) => {
      edges.push(edge)
    })
    this.graphRef.clearCells()
    this.graphRef.fromJSON(graphData)
    this.formatFreeNode()
  }

  /**
   * Y树->x树时，计算坐标
   */
  getFormatLayoutXData_COORD_X(nodeId = this.flowRef.rootNodeId, graphData: GraphData) {
    const node = this.flowRef.dataManager.getCellById(nodeId, graphData?.nodes)
    const childNodes = this.flowRef.dataManager.sortChildNodeByRouteLevel(nodeId, graphData) //按照路由大小排序的孩子
    const preSize = this.flowRef.nodeManager.getNodeBBoxSize(node.id) //获取节点的size

    if (childNodes.length == 1) {
      childNodes[0].position = {
        x: node.position.x + preSize.width + this.layoutMargin.x,
        y: node.position.y,
      }
      //如果节点高度非标准高度，后面的节点需要加上差值高度，不然会遮挡
      if (childNodes[0].size.height - preSize.height > 0) {
        const translateY = childNodes[0].size.height - preSize.height
        //因为要统一下移，给新增节点腾地方
        const atBottomNodes = graphData?.nodes?.filter((item) => {
          const itemY = item.position?.y
          return itemY > childNodes[0].position.y
        })
        // 集体下移,给新增节点腾地方
        atBottomNodes?.forEach((item) => {
          this.flowRef.dataManager.updateNodePositionMeta(
            item,
            { y: translateY },
            { isRelative: true }
          )
        })
      }
    } else {
      childNodes.forEach((childNode, i) => {
        if (i == 0) {
          //第一个子节点,y坐标保持和父节点一致
          childNode.position = {
            x: node.position.x + preSize.width + this.layoutMargin.x,
            y: node.position.y,
          }
        } else {
          //其它节点，以前一个兄弟节点为基准
          const preSiblingNode = childNodes[i - 1]
          const { position: preSiblingNodePosition, size: preSiblingNodeSize } = preSiblingNode
          //调整节点之前，先获取下以基准节点Y轴为基准， y轴在它以下的节点
          //因为要统一下移，给新增节点腾地方
          const atBottomNodes = graphData?.nodes?.filter((item) => {
            const itemY = item.position?.y
            return itemY > preSiblingNodePosition.y
          })
          const translateY = this.layoutMargin.y + preSize.height
          // 在下方的节点集体下移,给新增节点腾地方
          atBottomNodes?.forEach((item) => {
            this.flowRef.dataManager.updateNodePositionMeta(
              item,
              { y: translateY },
              { isRelative: true }
            )
          })
          //调整子节点坐标 => 前一个兄弟节点的y+间距+节点高度
          if (preSiblingNodePosition) {
            childNode.position = {
              x: preSiblingNodePosition.x,
              y: preSiblingNodePosition.y + preSiblingNodeSize.height + this.layoutMargin.y,
            }
          }
        }
      })
    }

    //持续往下递归到叶子结点
    childNodes.forEach((childNode) => {
      graphData = this.getFormatLayoutXData_COORD_X(childNode?.id, graphData)
    })
    return graphData
  }

  /**
  * 指定节点
  *  1 从节点开始 往下查询；依据路由节点的优先级排序
  *  2 从节点开始 依次遍历子节点 重新计算子节点 x坐标,并将其右边的节点统一右移
  * @param nodeId
  */
  getFormatLayoutXData(
    nodeId = this.flowRef.rootNodeId,
    graphData: GraphData,
    newChilds?: INode[]
  ) {
    const node = this.flowRef.dataManager.getCellById(nodeId, graphData?.nodes)
    const childNodes =
      newChilds || this.flowRef.dataManager.sortChildNodeByRouteLevel(nodeId, graphData)
    //右侧节点，画布上绘制节点后，它后则的节点要统一往后移，不然会遮挡
    childNodes.forEach((childNode, i) => {
      const y = node?.position.y + this.layoutMargin.y + node.size.height
      //取它相临节点所有子节点
      let x = 0
      if (i > 0) {
        x = this.lastNode.position.x + childNode.size.width + this.layoutMargin.x
        console.log('位置结算', i, this.lastNode.position.x, childNode.size.width, x)
      } else {
        x = node.position.x
        console.log('位置结算', i, x)
      }
      this.flowRef.dataManager.updateNodePositionMeta(childNode, {
        x,
        y,
      })
      this.lastNode = childNode
      const newChild = this.flowRef.dataManager.sortChildNodeByRouteLevel(childNode?.id, graphData)
      if (newChild.length > 0) {
        //有子节点，再次递归
        this.getFormatLayoutXData(childNode?.id, graphData, newChild)
        if (newChild.length > 1) {
          //递归完成，子节点数量大于1，父节点再移下，让其居中
          const newXEnd = newChild[newChild.length - 1].position.x //子节点最后结束位置
          const newXBegin = newChild[0].position.x
          childNode.position.x =
            newChild[0].position.x + Number(((newXEnd - newXBegin) / 2).toFixed())
        }
      }
    })
    return graphData
  }

  //格式化之前，把节点都显示出来，隐藏状态的节点拿不到它的尺寸
  showAllNodes() {
    const graphData = this.flowRef.getGraphData()
    graphData.nodes.forEach((item) => {
      const cell = this.graphRef.getCellById(item.id)
      cell.show()
    })
  }
  /**
   * 主要是 管理父子关系
   * 去掉某些边，让节点只可以查到一个父节点【方便计算节点的坐标】
   * 哪些边会被去掉：
   * 指向了同一个节点的边们，按graph.tojson返回的边的顺序【边被添加的顺序】
   * 保留第一个，剩余的剔除
   * @param edges
   * @returns
   */
  initEdge(edges: IEdge[]) {
    const targetMap: Record<string, IEdge[]> = {}
    edges?.forEach((item) => {
      const targetMapVal = targetMap[item.target.cell] || []
      targetMap[item.target.cell] = targetMapVal.concat(item)
    })
    /** 有多个父节点的节点id */
    const moreEdgeTargeNode = Object.keys(targetMap)?.filter((item) => targetMap[item].length > 1)
    let needPickOutEdge: IEdge[] = []
    moreEdgeTargeNode.forEach((item) => {
      const [first, ...other] = targetMap[item]
      needPickOutEdge = [...needPickOutEdge, ...other]
    })
    const needPickOutEdgeId = this.flowRef.dataManager.transNode2NodeId(needPickOutEdge)
    const newEdges = edges?.filter((item) => {
      return !needPickOutEdgeId.includes(item.id)
    })
    //返回结构：edges格式化时用到的线，如有多个父节点，只保留第一条线，
    //needPickOutEdge,节点其它父节点的线
    return {
      edges: newEdges,
      needPickOutEdge,
    }
  }

  /**
   * 把游离节点堆到画布左上角
   */
  formatFreeNode = () => {
    const freeNode = this.flowRef.nodeManager.getFreeNode()
    freeNode?.forEach((item: Node) => {
      this.flowRef.nodeManager.updateNodePosition(item?.id, {
        x: this.layoutMargin.x * Math.random(),
        y: this.layoutMargin.y * Math.random() + 20, //加20是留点安全距离，防止太靠顶，工具tips被遮挡
      })
    })
  }

  /**
   * 获取开始根节点的坐标
   * @returns
   */
  getRootNodePosition() {
    const rootNode = this.graphRef.getCellById(this.flowRef.rootNodeId) as Node
    const { x, y } = rootNode?.getPosition() || {}
    return {
      x,
      y,
    }
  }

  /**
  * 更新画布上节点坐标
  * @param nodeId
  */
  updateGraphNodePosition(nodes: INode[]) {
    nodes.forEach((nodeItem) => {
      const node = this.graphRef.getCellById(nodeItem?.id)
      const { x, y } = nodeItem.position
      if (typeof x === 'number' && !Number.isNaN(x) && typeof y === 'number' && !Number.isNaN(y))
        node.setProp('position', {
          ...nodeItem.position,
        })
    })
  }

  toolBarTap = (type: IToolBarType) => {
    switch (type) {
      case IToolBarType.ZOOM_IN:
        this.graphRef.zoom(0.1)
        break
      case IToolBarType.ZOOM_OUT:
        this.graphRef.zoom(-0.1)
        break
      case IToolBarType.ADAPTIVE:
        this.adaptive()
        break
      case IToolBarType.FULLSCREEN:
        this.fullScreen()
        break
      case IToolBarType.COORD_X:
        showLoading({ tip: '正在转换坐标' })
        setTimeout(() => {
          this.flowRef.convertTOX()
          this.formatLayoutX()
          hideLoading()
        }, 200)
        break
      case IToolBarType.COORD_Y:
        showLoading({ tip: '正在转换坐标' })
        setTimeout(() => {
          this.flowRef.convertTOY()
          debugger
          // 如果之前是X树的话，链接桩位置要改变
          if (this.flowRef.options.type == FLOW_TYPE['SERVICE_PARALLEL']) {
            this.forLayoutYForParallel()
          } else if (this.flowRef.options.type == FLOW_TYPE['SERVICE_SERIAL']) {
            this.forLayoutYForSerial()
          }
          else {//条件路由
            this.formatLayoutY()
          }
          // this.adaptive()
          hideLoading()
        }, 200)
        break

      default:
        break
    }
    //
  }

}
