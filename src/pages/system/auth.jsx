/*
 * @Author: zhenwangYang
 * @Date: 2021-10-21 11:28
 * @LastEditTime: 2021-10-21
 * @LastEditors: zhenwangYang
 * @Description: 系统管理
 */
import MyHocPage from '@/components/MyHocPage'
import { NfesContext } from '@ctrip/nfes'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import React from 'react'
import TableList from '@/components/System/Role/TableList'
import { getAuthorityListAction } from '@/redux/actions'
@MyHocPage
class Index extends BasePage {
  static menuRule = ['role_manage:operation'] //菜单权限所用字段
  constructor(props) {
    super(props)
    // this.state = {}
  }
  async getInitialState(ctx) {
    const title = '需求工作台|风控需求评审平台'
    return {
      title,
    }
  }
  async componentDidMount() {
    // console.log(this.props);
    await this.props.dispatch(getAuthorityListAction())
  }
  render() {
    return (
      <div className="bench-main">
        {/*  // <h3 className="main-title">角色管理</h3> */}
        <NfesContext.Consumer>
          {({ goto }) => <TableList goto={goto}></TableList>}
        </NfesContext.Consumer>
      </div>
    )
  }
}
// function mapStateToProps(state) {
//   const { userInfo } = state
//   return { userInfo }
// }
// export default connect(mapStateToProps)(Index)
export default Index
