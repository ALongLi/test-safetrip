/*
 * @Author: zhenwangYang
 * @Date: 2021-10-21 11:28
 * @LastEditTime: 2021-10-21
 * @LastEditors: zhenwangYang
 * @Description: 系统管理
 */
import MyHocPage from '@/components/MyHocPage'
import TableList from '@/views/system/dashboard'
import { NfesContext } from '@ctrip/nfes'
import { BasePage } from '@ctrip/nfes-mvc/lib'

@MyHocPage
export default class Index extends BasePage {
  static menuRule = ['FP34806'] //菜单权限所用字段

  constructor(props) {
    super(props)
  }
  async getInitialState(ctx) {
    // const title = '关联排查'
    const { orderId = '' } = ctx.query
    return {
      // title,
      orderId,
    }
  }
  static isForceCsr = true
  componentDidMount() {}

  render() {
    return (
      <>
        <NfesContext.Consumer>
          {({ goto }) => <TableList goto={goto}></TableList>}
        </NfesContext.Consumer>
      </>
    )
  }
}
