import React, { Component } from 'react'
import { Node, Cell } from 'csr!@antv/x6'
import { IRenderNodeContent } from '../..'
import { NODE_TYPE, NODE_TYPE_CONFIG } from '../../config/nodes'
import { ICustomerNodeData, INodeData } from '../../dataManager'
import 'csr!@antv/x6-react-components/es/menu/style/index.css'
import 'csr!@antv/x6-react-components/es/dropdown/style/index.css'
import './index.scss'

interface IProps {
  flowType: string
  node: Node
  addNodeTool: (node: Node) => void
  renderNodeContent: IRenderNodeContent
  toggleCallback: (node: Node, collapsed: boolean) => void
  childNode: Cell[]
}

interface IState {
  collapsed: boolean
}

export const RECTANGLE_NODE = {
  name: 'RECTANGLE_NODE',
  defaultWidth: 178,
  defaultHeight: 36,
}


class RectangleNode extends Component<IProps, IState> {
  containerRef: HTMLDivElement
  nodeData: INodeData
  state = {
    collapsed: true,
  }

  constructor(props: any) {
    super(props)
    // const propData = this.props.node.getProp() //指定属性数据 =>getProp('isCollapsed')
    // this.state.collapsed = propData.isCollapsed == undefined ? true : propData.isCollapsed
    const isCollapsed = this.props.node.getProp('isCollapsed')
    this.state.collapsed = isCollapsed == undefined ? true : isCollapsed

  }

  componentDidMount(): void {
    const { node } = this.props
    //resize
    node.setSize({ width: this.containerRef?.offsetWidth, height: this.containerRef?.offsetHeight })
    //addTool
    this.props.addNodeTool && this.props.addNodeTool(node)
  }

  shouldComponentUpdate(nextProps: Readonly<IProps>, nextData: Readonly<IState>) {
    const nextNodeData = nextProps?.node?.getData<INodeData>()?.nodeData
    const nextBusiData = nextProps?.node?.getData<INodeData>()?.busiData
    if (this.state.collapsed != nextData.collapsed) {
      //状态值变化直接返回true,以允许重新渲染
      return true
    }
    if (this.props.childNode.length != nextProps.childNode.length) {
      //子节点变化直接返回，需要更新下父节点的数字
      return true
    }
    const isNodeDataChange = () => {
      const needCompareKey = ['type', 'name', 'isHighLight', 'highLightColor']
      const nodeDataNotChange = needCompareKey
        .map((key: keyof ICustomerNodeData) => {
          return this.nodeData.nodeData[key] === nextNodeData[key]
        })
        ?.every((item) => item)
      const keys = [...Object.keys(nextBusiData), ...Object.keys(this.nodeData.busiData)]
      const busiDataNotChange = keys
        .map((key: keyof ICustomerNodeData) => {
          return this.nodeData.busiData[key] === nextBusiData[key]
        })
        ?.every((item) => item)
      return !nodeDataNotChange || !busiDataNotChange
    }
    return isNodeDataChange()
  }

  componentDidUpdate(): void {
    //resize
    const { node } = this.props
    node.setSize({ width: this.containerRef?.offsetWidth, height: this.containerRef?.offsetHeight })
  }

  getBorderStyle() {
    const { node } = this.props
    // const { isHighLight, highLightColor } = node?.getData<INodeData>()?.nodeData || {}
    const { isHighLight, highLightColor } = node?.getData<INodeData>()?.nodeData || {}
    if (isHighLight)
      return {
        borderColor: highLightColor || '#3118ff',
        borderWidth: 3,
        borderRadius: 5,
        padding: 0,
      }
  }

  toggleCollapse() {
    const isCollapsed = !this.state.collapsed
    this.setState({
      collapsed: isCollapsed
    })
    this.props.node.setProp('isCollapsed', isCollapsed)
  }

  renderCollapsed() {
    const { toggleCallback, node, childNode } = this.props
    const { collapsed } = this.state

    if (childNode.length == 0) {
      //没有子节点了
      return <></>
    }
    return (
      <>
        <div className="collapsed">
          <a
            onClick={() => {
              toggleCallback(node, collapsed)
              this.toggleCollapse()
            }}>
            {collapsed ? <div className='sum'>-</div> : <div className='sum'>{childNode.length}</div>}
          </a>
        </div>
      </>
    )
  }


  render() {
    const { node, renderNodeContent } = this.props
    const data = node?.getData<INodeData>()
    const { nodeData } = data || {}
    const { type, isHighLight } = nodeData || {}
    const nodeConfig = NODE_TYPE_CONFIG[type]
    const { style, name } = nodeConfig || {}

    // ?为什么存下来
    // 直接从props拿的话， 每次拿到的都是最新的
    // 这会导致 shouldComponentUpdate 里无法判断是否要更新组件
    this.nodeData = data


    return (
      <div
        className="cfCustomerReactNode"
        ref={(e) => (this.containerRef = e)}
        title={name}
        style={{ width: '178px' }}
      >
        <div className="cfCustomerReactNode_innerContainer">
          {isHighLight && (
            <div
              className="cfCustomerReactNode_innerContainer_hightBorder"
              style={{ ...this.getBorderStyle() }}
            />
          )}
          <div
            className="cfCustomerReactNode_leftBorder"
            style={{ backgroundColor: style?.themeColor }}
          />
          <div className="cfCustomerReactNode_content">
            {type === NODE_TYPE.START ? name : renderNodeContent(node?.id, data)}
          </div>
          {this.renderCollapsed()}

        </div>
      </div>
    )
  }

}

export default RectangleNode