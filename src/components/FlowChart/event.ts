/**
 * 事件监听处理
 */
import { Cell, Edge, Graph, Node } from 'csr!@antv/x6'
import { Size } from 'csr!@antv/x6'
import Flowhart from '.'
import { Direction, FLOW_CONFIG, FLOW_TYPE, IFLOW_CONFIG_ITEM } from './config/flows'
import { NODE_TYPE } from './config/nodes'
import { INode, INodeData } from './dataManager'

interface IEventManagerParam {
  flowRef: Flowhart
  type: FLOW_TYPE
}

export default class EventManager {
  graphRef: Graph
  flowRef: Flowhart
  graphType: FLOW_TYPE
  graphTypeConfig: IFLOW_CONFIG_ITEM
  constructor(props: IEventManagerParam) {
    this.flowRef = props.flowRef
    this.graphRef = props.flowRef?.getGraphRef()
    this.graphType = props.flowRef?.getGraphType()
    this.graphTypeConfig = FLOW_CONFIG[this.graphType]
    this.init()
  }

  private init() {
    if (!this.graphRef) return
    //节点单击事件
    this.graphRef.on("node:click", ({ e, x, y, node, view, cell }) => {
      // 新增：检查禁用状态
      if (this.flowRef.clickEventsDisabled) return;

      if (e.target.className == 'sum') {
        //如果点击区域是展开收缩按钮，则不处理，交给组件的点击事件处理
        return
      }
      this.handleNodeClick(node, e)
    })
    //节点双击事件
    this.graphRef.on('node:dblclick', ({ e, node }) => {
      // 新增：检查禁用状态
      if (this.flowRef.clickEventsDisabled) return;

      if (e.target.className == 'sum') {
        //如果点击区域是展开收缩按钮，则不处理，交给组件的点击事件处理
        return
      }
      this.handleNodeDblclick(node, e)
    })
    //鼠标进入节点--出现menu菜单 
    this.graphRef.on('node:mouseenter', ({ e, node }) => {
      // 新增：检查禁用状态
      if (this.flowRef.clickEventsDisabled) return;

      if (e.target.className == 'sum') {
        return
      }
      if (this.flowRef.mode == 'edit') {
        this.handleNodeMouseenter(node)
      }
    })
    this.graphRef.on('node:mouseleave', ({ e, node }) => {
      // 新增：检查禁用状态
      if (this.flowRef.clickEventsDisabled) return;

      if (e.target.className == 'sum') {
        //如果点击区域是展开收缩按钮，则不处理，交给组件的点击事件处理
        return
      }
      if (this.flowRef.mode == 'edit') {
        this.handleNodeMouseleave(node)
      }
    })
    // 更新节点内容后，节点的高度可能会变大
    // 所以重新更新其下后代节点的y坐标
    this.graphRef.on('node:change:size', (data) => {
      // 点大小变化，与点击无关，不需要检查禁用状态
      if (this.flowRef.direction == Direction.X) {
        //X轴排列的画布，不需要调整大小
        return
      }

      if (this.flowRef.direction == Direction.Y) {
        // 高度差很小的话，表面并不是节点的内容更新，不需要调整大小
        const heightDiff = Math.abs(data.previous.height - data.current.height)
        if (heightDiff < 8) { //8只是随便定的一个小数字，因为根据规律发现，节点从展开->收缩，高度会增加4px
          //Y轴排列的画布，不需要调整大小
          return
        }
      }
    })
    // ---------------------------边事件-----------------------------------
    this.graphRef.on('edge:mouseenter', ({ edge }) => {
      // 新增：检查禁用状态
      if (this.flowRef.clickEventsDisabled) return;
      this.handleEdgeMouseenter(edge)
    })
    this.graphRef.on('edge:mouseleave', ({ edge }) => {
      // 新增：检查禁用状态
      if (this.flowRef.clickEventsDisabled) return;
      this.handleEdgeMouseleave(edge)
    })
    this.graphRef.on('edge:connected', ({ edge }) => {
      // 新增：检查禁用状态
      if (this.flowRef.clickEventsDisabled) return;
      this.handleEdgeConnected(edge)
    })
    // --------------------------键盘事件------------------------------------
    this.graphRef.bindKey(['backspace', 'delete'], () => {
      // 新增：检查禁用状态
      if (this.flowRef.clickEventsDisabled) return;
      const cells = this.graphRef.getSelectedCells()
      if (cells.length) {
        if (cells[0]?.id == 'start') return //开始节点不可删
        this.graphRef.removeCells(cells)
      }
    })

  }

  /** 单击 */
  handleNodeClick(node: Node, event: Event) {
    this.flowRef.highlight([node?.id])
    const { nodeData, busiData } = node?.getData<INodeData>() || {}
    this.flowRef?.onNodeClick(node?.id, { nodeData, busiData }, event)
  }
  /** 双击 */
  handleNodeDblclick(node: Node, event: Event) {
    const { nodeData, busiData } = node?.getData<INodeData>() || {}
    this.flowRef.nodeManager.deleteNodeMenu(node) // 把节点工具删去
    this.flowRef?.onNodeDbClick(node?.id, { nodeData, busiData }, event)
  }
  /** 鼠标驶入 --出现menu */
  handleNodeMouseenter(node: Node) {
    this.flowRef.nodeManager.addNodeMenu(node)
  }
  /** 鼠标离开 --删除menu */
  handleNodeMouseleave(node: Node) {
    this.flowRef.nodeManager.deleteNodeMenu(node)
  }
  /**鼠标进入边 */
  handleEdgeMouseenter = (edge: Edge) => {
    if (this.flowRef.mode === 'edit') {
      this.flowRef.edgeManager.addEdgeDeleteBtn(edge)
    }
  }
  /**鼠标离开边 */
  handleEdgeMouseleave = (edge: Edge) => {
    this.flowRef.edgeManager.deleteEdgeDeleteBtn(edge)
  }
  /** 边链接--当拖动边的起始/终止箭头将边连接到节点/边时 */
  handleEdgeConnected(edge: Edge) {
    const node = this.flowRef.dataManager.getCellById(edge?.target?.cell) as INode
    const { nodeData } = node?.data || {}
    if (nodeData?.type === NODE_TYPE.ROUTE) {
      this.flowRef.edgeManager.addLabel(edge?.id)
    }
  }
  /** 点击节点时，更新邻边的颜色*/
  updateEdgeColor(cell: Cell) {
    // 清除之前高亮的样式
    this.graphRef.getCells().forEach((cell) => {
      if (cell.isEdge()) {
        cell.attr('line/stroke', '#E9E9E9'); // 恢复边的颜色
      }
    });
    // 获取点击的节点相连的边
    const edges = this.graphRef.getConnectedEdges(cell);
    // 高亮显示相连的边
    edges.forEach((edge) => {
      edge.attr('line/stroke', '#09ed27'); // 09ed27 绿色 
    });
  }
}
