/*
 * @Author: zhenwangYang
 * @Date: 2021-10-21 11:28
 * @LastEditTime: 2021-10-21
 * @LastEditors: zhenwangYang
 * @Description: 系统管理
 */
import MyHocPage from '@/components/MyHocPage'
import View from '@/views/contract/accessManage'
import { NfesContext } from '@ctrip/nfes'
import { BasePage } from '@ctrip/nfes-mvc/lib'

@MyHocPage
export default class Index extends BasePage {
  static menuRule = ['FP37440'] //菜单权限所用字段
  static isForceCsr = true
  constructor(props) {
    super(props)
  }
  async getInitialState(ctx) {
    return {
      query: ctx.query,
    }
  }

  componentDidMount() {
    //
  }

  render() {
    const { query } = this.state
    return (
      <>
        <NfesContext.Consumer>
          {({ goto }) => <View goto={goto} query={query}></View>}
        </NfesContext.Consumer>
      </>
    )
  }
}
