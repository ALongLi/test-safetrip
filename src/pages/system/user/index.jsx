/*
 * @Author: zhenwangYang
 * @Date: 2021-10-21 11:13
 * @LastEditTime: 2021-10-21
 * @LastEditors: zhenwangYang
 * @Description: 系统管理
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import MyHocPage from '@/components/MyHocPage'
import { NfesContext } from '@ctrip/nfes'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import React from 'react'
// import { connect } from 'react-redux'
import TableList from '@/components/System/User/TableList'
import { getRolesAction } from '@/redux/actions'
import './index.scss'
@MyHocPage
class Index extends BasePage {
  static menuRule = ['user_manage:operation'] //菜单权限所用字段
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
    await this.props.dispatch(getRolesAction())
  }
  render() {
    return (
      <div className="bench-main">
        {/*//{/*  // <h3 className="main-title">用户管理</h3> */}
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
