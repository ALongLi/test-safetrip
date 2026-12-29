import { Graph } from 'csr!@antv/x6'
import { Scroller } from "csr!@antv/x6-plugin-scroller"
import { Keyboard } from 'csr!@antv/x6-plugin-keyboard'
import { Selection } from 'csr!@antv/x6-plugin-selection'
import { Clipboard } from 'csr!@antv/x6-plugin-clipboard'
import { ReactNode } from 'react'
import { FLOW_TYPE, graphConfig, highlightingConfig, INodesRule, Direction } from './config/flows'
import DataManager, { INodeData, IBusiData, INode, GraphData } from './dataManager'
import { connectingConfig } from './config/edge'
import { NODE_TYPE } from './config/nodes'
import toolBar from './Component/ToolBar'
import { RECTANGLE_NODE } from './Component/RectangleNode'
import onEdgeLabelRendered from './Component/EdgeLevelInput'
import EdgeManager from './edge'
import NodeManager from './node'
import EventManager from './event'
import Verify from './verify'
import Layout from './layout'
import { isFull } from './Component/FullScreen'

export type ICommonCallBack = (nodeId: string, data: INodeData, event: Event) => void
export type IRenderNodeContent = (nodeId: string, data: INodeData) => ReactNode
interface IUpdateOption {
  /** 布局是否要格式化 */
  isFormatLayout?: boolean
}
export interface IOptions {
  /** 画布容器id命名 */
  containerId: string
  /**
   * 开始节点 id
   * 不传默认 start
   * */
  rootNodeId?: string
  /** 初始化数据 */
  graphData?: GraphData
  /**
   * 初始化画布数据时，是否格式化布局
   * 默认true
   * */
  isFormatLayout?: boolean
  mode?: string
  type: FLOW_TYPE
  maxServiceNodesNum: number  //记录当前接入服务配置的最大服务节点数，从而决定是否新增
  /**
   * 节点校验规则
   * 在 新增 节点、连线时使用
   * 与组件内的规则做 深merge
   * */
  nodesRule?: INodesRule
  onNodeClick?: ICommonCallBack
  onNodeDbClick?: ICommonCallBack
  onNodeEdit: ICommonCallBack
  renderNodeContent: IRenderNodeContent
  /** 新增：初始是否禁用所有点击事件 */
  disableClickEvents?: boolean
}

export default class FlowChart {
  private _graphRef: Graph
  options: IOptions
  private eventManager: EventManager
  nodeManager: NodeManager
  edgeManager: EdgeManager
  dataManager: DataManager
  layout: Layout
  verifyManager: Verify

  containerId: string
  graphContainerRef: HTMLElement
  toolBarContainRef: HTMLElement
  rootNodeId: string
  mode: string
  direction: string
  clickEventsDisabled = false // 新增：点击事件禁用状态标志

  constructor(options: IOptions) {
    this.options = options
    this.containerId = options.containerId || ''
    this.rootNodeId = options.rootNodeId || 'start'
    this.mode = options.mode || 'edit'
    const graphData = this.options.graphData

    this.graphContainerRef = document.getElementById(this.containerId)
    //先把节点清空，以防重复塞入内容
    this.graphContainerRef.innerHTML = ''
    //创建一个div容器，用来放toolbar
    const toolbarId = this.containerId == 'childFlow-strategy' ? 'toolbar-cla-children' : 'toolbar-cla'
    //节点存在的话，先删掉，防止创建多个
    if (document.getElementById(toolbarId)) {
      document.getElementById(toolbarId).remove()
    }
    const father = this.graphContainerRef.parentNode
    const toolbarDiv = document.createElement('div')
    toolbarDiv.id = toolbarId
    father.insertBefore(toolbarDiv, father.firstChild)
    this.toolBarContainRef = toolbarDiv
    //toolbar创建结束

    this.direction = graphData.direction || Direction.Y //初始时图形的排列方向，默认以Y轴排列

    // 新增：初始化时设置禁用状态
    if (options.disableClickEvents) {
      this.clickEventsDisabled = true;
    }

    this.init()
  }

  /**
   * 校验初始化参数是否合法--如 type必须是已有类型等等
   */
  private initVerify() {
    const { containerId, type, onNodeEdit } = this.options
    const isPass = type && containerId && typeof onNodeEdit === 'function'
    switch (true) {
      case !FLOW_TYPE[type]:
        throw new Error('类型错误，请输入正确[type]值')
      case !this.graphContainerRef:
        throw new Error('无法找到容器元素，请确认[containerId]值')
      case typeof onNodeEdit !== 'function':
        throw new Error('[onNodeEdit]不合法，请确认')
      default:
        break
    }
    return isPass
  }

  private initToolBar() {
    const toolContainer = document.createElement('div')
    toolBar(toolContainer, this)
    this.toolBarContainRef.appendChild(toolContainer)
  }

  private initGraph() {
    const connecting = connectingConfig(this.direction)
    this._graphRef = new Graph({
      ...graphConfig,
      container: this.graphContainerRef,
      autoResize: this.graphContainerRef.parentElement,
      onEdgeLabelRendered: (args) => { //路由节点上面的routeLevel
        onEdgeLabelRendered(args, this)
      },
      // 连线规则
      connecting: {
        ...connecting,
        validateConnection: (data) => {
          return this.verifyManager.validateConnection(data)
        },
      },
      highlighting: {
        ...highlightingConfig,
      },
    })
    // 滚轮拖拽--版本2.x中采取单独用插件
    this._graphRef.use(
      new Scroller({
        enabled: true,
        autoResize: true,
        pannable: true, //是否启用画布平移能力
      })
    ).use(
      new Keyboard({
        enabled: true,
      })
    ).use(
      new Selection({
        enabled: true,
      })
    ).use(
      new Clipboard({
        enabled: true,
      })
    )
  }

  private initManager() {
    this.nodeManager = this.nodeManager
      ? this.nodeManager
      : new NodeManager({
        flowRef: this,
      })
    this.edgeManager = this.edgeManager
      ? this.edgeManager
      : new EdgeManager({
        flowRef: this,
      })
    this.eventManager = this.eventManager
      ? this.eventManager
      : new EventManager({
        flowRef: this,
        type: this.options?.type,
      })
    this.layout = this.layout
      ? this.layout
      : new Layout({
        flowRef: this,
      })
    this.verifyManager = this.verifyManager
      ? this.verifyManager
      : new Verify({
        flowRef: this,
      })
    this.dataManager = this.dataManager
      ? this.dataManager
      : new DataManager({
        flowRef: this,
      })
  }

  /**
   * 初始化画布数据
   * 有数据则 按传入数据更新
   * 否则 默认增加一个开始节点
   */
  private initGraphData() {
    const { graphData, isFormatLayout = true } = this.options
    if (graphData?.edges?.length || graphData?.nodes?.length) {
      this.updateGraphData(graphData, { isFormatLayout })
    } else {
      this.nodeManager.addNode(NODE_TYPE.START)
    }
    this.layout.adaptive()
  }

  private init() {
    if (!this.initVerify()) return
    this.initGraph()
    this.initManager()
    this.initToolBar()
    this.initGraphData()
    // !debug
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    window._graphRef = this._graphRef
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    window.flowRef = this
  }

  /** 指定节点id 更新节点上的业务数据 */
  updateNodeData = (nodeId: string, busiData: IBusiData) => {
    this.nodeManager.updateNodeData(nodeId, busiData)
  }
  /** 获取某节点的数据 */
  getNodeData = (nodeId: string): INodeData => {
    const { data } = (this.dataManager.getCellById(nodeId) as unknown as INode) || {}
    return data
  }

  getGraphRef = (): Graph => {
    return this._graphRef
  }

  getGraphData = (): GraphData => {
    return this.dataManager.getGraphData()
  }

  //返回类型
  getGraphType() {
    return this.options.type
  }

  /** 更新画布数据 */
  updateGraphData = (graphData: GraphData, options?: IUpdateOption) => {
    this._graphRef.direction = graphData.direction //更新画布方向
    this.direction = graphData.direction
    const connecting = connectingConfig(graphData.direction || this.direction)
    this._graphRef.connecting = {
      ...this._graphRef.connecting,
      ...connecting,
    }
    this._graphRef.fromJSON(graphData)

  }

  //节点单击
  onNodeClick = (nodeId: string, data: INodeData, event: Event) => {
    this.options.onNodeClick && this.options.onNodeClick(nodeId, data, event)
  }

  //节点双击
  onNodeDbClick = (nodeId: string, data: INodeData, event: Event) => {
    if (this.options.onNodeDbClick) {
      this.options.onNodeDbClick(nodeId, data, event)
    } else {
      this.options.onNodeEdit(nodeId, data, event)
    }
  }

  //节点编辑
  onNodeEdit = (nodeId: string, data: INodeData, event: Event) => {
    this.options.onNodeEdit(nodeId, data, event)
  }

  /** 高亮 */
  highlight = (
    cellIds: string[],
    style?: {
      borderColor: string
    }
  ) => {
    this.layout.highlight(cellIds, style)
  }
  /** 取消高亮 */
  unHighlight = (cellIds: string[]) => {
    const { edges, nodes } = this.getGraphData() || {}
    cellIds = cellIds || this.dataManager.transNode2NodeId([...edges, ...nodes])
    if (cellIds) {
      this.layout.unHighlight(cellIds)
    }
  }
  highlightNodesAndEdges = (
    cellIds: string[],
    style?: {
      borderColor: string
    }
  ) => {
    const borderColor = style?.borderColor || '#ffa940';
    const graphRef = this._graphRef;

    cellIds.forEach(id => {
      const cell = graphRef.getCellById(id);
      if (cell && cell.isNode()) {
        // Update node data to trigger React re-render with border
        const nodeData = cell.getData<INodeData>();
        cell.setData({
          ...nodeData,
          nodeData: {
            ...nodeData?.nodeData,
            isHighLight: true,
            highLightColor: borderColor,
          },
        }, { overwrite: true });
        cell.toFront();
      }
    });

    const highlightNodeSet = new Set(cellIds);
    const highlightEdges = new Set<string>();

    graphRef.getEdges().forEach(edge => {
      const sourceNode = edge.getSourceNode();
      const targetNode = edge.getTargetNode();

      if (sourceNode && targetNode &&
        highlightNodeSet.has(sourceNode.id) &&
        highlightNodeSet.has(targetNode.id)) {
        highlightEdges.add(edge.id);
      }
    });

    highlightEdges.forEach(edgeId => {
      const edge = graphRef.getCellById(edgeId);
      if (edge && edge.isEdge()) {
        edge.setData({
          lineStroke: edge.getAttrs()?.line?.stroke || '#5F95FF',
        });

        edge.attr('line/stroke', borderColor);
        edge.toFront();
      }
    });
  }

  unHighlightNodesAndEdges = (cellIds?: string[]) => {
    const graphRef = this._graphRef;

    if (!cellIds) {
      const graphData = this.getGraphData();
      cellIds = [
        ...(graphData.nodes?.map(node => node.id) || []),
        ...(graphData.edges?.map(edge => edge.id) || [])
      ];
    }

    cellIds.forEach(id => {
      const cell = graphRef.getCellById(id);
      if (!cell) return;

      if (cell.isNode()) {
        const nodeData = cell.getData<INodeData>();
        cell.setData({
          ...nodeData,
          nodeData: {
            ...nodeData?.nodeData,
            isHighLight: false,
            highLightColor: undefined,
          },
        }, { overwrite: true });
      }
      else if (cell.isEdge()) {
        const originalColor = cell.getData()?.lineStroke || '#5F95FF';
        cell.attr('line/stroke', originalColor);
      }
    });
  }
  convertTOX() {
    const { edges, nodes } = this.getGraphData() || {}
    const isFullScreen = isFull(this.graphContainerRef)
    if (this.direction == Direction.Y) {
      // step1.改变方向
      this.direction = Direction.X
      // step2.清空画布
      this.graphContainerRef.innerHTML = ''
      this.toolBarContainRef.innerHTML = '' //放工具栏的节点也清空
      this._graphRef.dispose() //销毁画布
      //step3:重新实例化画布
      this.initGraph()
      //step4:新实例化节点、边、事件 => 否则，当从X转成Y之后，新增节点时，节点的连接桩位置等都没变
      this.nodeManager = new NodeManager({
        flowRef: this,
      })
      this.edgeManager = new EdgeManager({
        flowRef: this,
      })
      this.eventManager = new EventManager({
        flowRef: this,
        type: this.options?.type,
      })
      //setp4:画布上加工具栏
      this.initToolBar()
      // 如果之前是全屏的话，此时重新实例化后，和全屏有关的变量都初始化为false,如工具栏的位置等，因此重新设置下
      if (isFullScreen) {
        this.graphContainerRef.className = `${this.graphContainerRef.className} flowStrategyFull`
      }

      /*step5:
       layout、verifyManager、dataManager这些不涉及初始操作，就是一些工具方法，把新创建的graphRefW传进去即可
       这一步不做的话，类里面引用的graphRef还是旧的
      */
      this.layout.graphRef = this._graphRef
      this.verifyManager.graphRef = this._graphRef
      this.dataManager.graphRef = this._graphRef
      window._graphRef = this._graphRef

      //step6:把之前的图数据的节点、边重新设置连接桩
      nodes?.forEach((item) => {
        if (item.id == this.rootNodeId) {
          //根节点赋一个初始坐标
          item.position = {
            x: 50,
            y: 100,
          }
        }
        item.isCollapsed = true
        item.ports.groups.IN.position = 'left'
        item.ports.groups.OUT.position = 'right'
        item.tools.items[0].args.markup[0].attrs.x = 70
        item.tools.items[0].args.markup[0].attrs.y = 25
      })
      edges?.forEach((item) => {
        item.defaultLabel.attrs.fo = {
          x: 30,
          y: -15,
        }
        item.labels[0].attrs.fo = {
          x: 30,
          y: -15,
          width: 60,
          // 元素面积太大的话 触发edge hover事件面积也会变大
          height: 1,
          overflow: 'visible',
        }
      })

      this.updateGraphData({
        edges,
        nodes,
        direction: Direction.X,
      })
    }

  }

  convertTOY() {
    const { edges, nodes } = this.getGraphData() || {}
    const isFullScreen = isFull(this.graphContainerRef)
    if (this.direction == Direction.X) {
      // step1.改变方向
      this.direction = Direction.Y
      // step2.清空画布
      this.graphContainerRef.innerHTML = ''
      this.toolBarContainRef.innerHTML = '' //放工具栏的节点也清空
      this._graphRef.dispose() //销毁画布
      //step3:重新实例化画布
      this.initGraph()
      //step4:新实例化节点、边、事件 => 否则，当从X转成Y之后，新增节点时，节点的连接桩位置等都没变
      this.nodeManager = new NodeManager({
        flowRef: this,
      })
      this.edgeManager = new EdgeManager({
        flowRef: this,
      })
      this.eventManager = new EventManager({
        flowRef: this,
        type: this.options?.type,
      })
      //setp4:画布上加工具栏
      this.initToolBar()
      if (isFullScreen) {
        this.graphContainerRef.className = `${this.graphContainerRef.className} flowStrategyFull`
      }
      /*
       step5:
       layout、verifyManager、dataManager这些不涉及初始操作，就是一些工具方法，把新创建的graphRefW传进去即可
       这一步不做的话，类里面引用的graphRef还是旧的
     */
      this.layout.graphRef = this._graphRef
      this.verifyManager.graphRef = this._graphRef
      this.dataManager.graphRef = this._graphRef
      window._graphRef = this._graphRef

      //  step6:把之前的图数据的节点、边重新设置连接桩
      nodes?.forEach((item) => {
        const { width } = item.size
        if (item.id == this.rootNodeId) {
          //根节点赋一个初始坐标
          const rootNodeNewX = (this.graphContainerRef?.offsetWidth - RECTANGLE_NODE.defaultWidth) / 2
          item.position = {
            x: Number(rootNodeNewX.toFixed(1)),
            y: 30,
          }
        }
        item.isCollapsed = true
        item.ports.groups.IN.position = 'top'
        item.ports.groups.OUT.position = 'bottom'
        item.tools.items[0].args.markup[0].attrs.x = width - 40
        item.tools.items[0].args.markup[0].attrs.y = -20
      })

      edges?.forEach((item) => {
        item.defaultLabel.attrs.fo = {
          x: 30,
          y: -15,
        }
        item.labels[0].attrs.fo = {
          x: 30,
          y: -15,
          width: 60,
          // 元素面积太大的话 触发edge hover事件面积也会变大
          height: 1,
          overflow: 'visible',
        }
      })

      this.updateGraphData({
        edges,
        nodes,
        direction: Direction.Y,
      })
    }

  }

  reInit() {
    // step1.改变方向
    this.direction = Direction.Y
    // step2.清空画布
    this.graphContainerRef.innerHTML = ''
    this.toolBarContainRef.innerHTML = '' //放工具栏的节点也清空
    this._graphRef.dispose() //销毁画布
    //step3:重新实例化画布
    this.initGraph()
    //step4:新实例化节点、边、事件 => 否则，当从X转成Y之后，新增节点时，节点的连接桩位置等都没变
    this.nodeManager = new NodeManager({
      flowRef: this,
    })
    this.edgeManager = new EdgeManager({
      flowRef: this,
    })
    this.eventManager = new EventManager({
      flowRef: this,
      type: this.options?.type,
    })
    this.verifyManager = new Verify({ //需要重新去校验、渲染每个节点可增加的子节点类型
      flowRef: this
    })
    //setp4:画布上加工具栏
    this.initToolBar()
    /*
     step5:layout、dataManager这些不涉及初始操作，就是一些工具方法，把新创建的graphRefW传进去即可
   */
    this.layout.graphRef = this._graphRef
    this.dataManager.graphRef = this._graphRef
    window._graphRef = this._graphRef

    // 增加一个开始节点
    this.nodeManager.addNode(NODE_TYPE.START)
  }

  changeServiceNum(newCount: number) {
    this.options.maxServiceNodesNum = newCount
  }

  verifyGraph = () => {
    return this.verifyManager.verifyGraph()
  }

  getParentNodes = (nodeId: string) => {
    return this.nodeManager.getParentNode(nodeId)
  }

  getChildNodes = (nodeId: string) => {
    return this.nodeManager.getChildNode(nodeId)
  }

  getLeafNodes = () => {
    return this.nodeManager.getLeafNodes()
  }
}
