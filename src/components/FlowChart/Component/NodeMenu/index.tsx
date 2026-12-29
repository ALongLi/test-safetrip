import { Menu } from 'csr!@antv/x6-react-components'
import 'csr!@antv/x6-react-components/es/menu/style/index.css'
import { Node } from 'csr!@antv/x6'
import ReactDOM from 'react-dom/client';
import FlowChart from '../..'
import { NODE_TYPE, NODE_TYPE_CONFIG } from '../../config/nodes'
import { INodeData } from '../../dataManager'
import './index.scss'

enum MENU_TYPE {
  'EDIT' = 'EDIT',
  'DELETE' = 'DELETE',
  'COPY' = 'COPY'
}

export default (node: Node, containerRef: HTMLElement, flowRef: FlowChart) => {

  const getChildNodeType = () => {
    const childType = flowRef.verifyManager.getAddNodeMenu(node?.id)
    if (!childType?.length)
      return <Menu.Item disabled key="empty" name="empty" text="无可添加节点" />
    return (
      <Menu.SubMenu text="添加子节点">
        {childType?.map((item) => {
          return (
            <Menu.Item key={item.type} name={item.type} text={NODE_TYPE_CONFIG[item.type]?.name} />
          )
        })}
      </Menu.SubMenu>
    )
  }

  //是否展示复制/编辑/删除菜单--开始节点、default节点不可复制编辑
  const getIsShow = () => {
    const { nodeData } = node?.getData<INodeData>() || {}
    const { type } = nodeData || {}
    //开始节点、default节点、决策指标节点不可复制
    if (type == NODE_TYPE.START || type == NODE_TYPE.ROUTE_DEFAULT) {
      return false
    }
    return true
  }

  const handleMenuClick = (name: MENU_TYPE | NODE_TYPE) => {
    const { deleteNode, addNode, deleteNodeMenu, copyNode } = flowRef.nodeManager
    const { onNodeEdit } = flowRef
    const { forLayoutWhenAddNode } = flowRef.layout
    const { busiData, nodeData } = node?.getData<INodeData>() || {}
    switch (name) {
      case MENU_TYPE.EDIT:
        onNodeEdit && onNodeEdit(node?.id, { busiData, nodeData })
        break
      case MENU_TYPE.DELETE:
        deleteNode && deleteNode(node?.id)
        break
      case MENU_TYPE.COPY:
        copyNode && copyNode(node?.id)
        break
      // 增加节点
      default:
        if (addNode) {
          addNode(name, node?.id)
          forLayoutWhenAddNode()
        }
        break
    }
    deleteNodeMenu(node)
  }

  const getMenu = () => {
    const menu = (
      <Menu onClick={handleMenuClick}>
        {getChildNodeType()}
        {getIsShow() && <Menu.Item name={MENU_TYPE.EDIT}>编辑节点</Menu.Item>}
        {getIsShow() && <Menu.Item name={MENU_TYPE.COPY}>复制节点</Menu.Item>}
        {getIsShow() && <Menu.Item name={MENU_TYPE.DELETE}>删除节点</Menu.Item>}
      </Menu>
    )
    return menu
  }
  ReactDOM.createRoot(containerRef).render(getMenu())


}
