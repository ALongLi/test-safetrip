/*
 * @Author: zhenwangYang
 * @Date: 2021-10-21 11:28
 * @LastEditTime: 2021-10-21
 * @LastEditors: zhenwangYang
 * @Description: 系统管理
 */
import MyHocPage from '@/components/MyHocPage'
import View from '@/views/contract/accessManage/ContractDetail'
import { NfesContext } from '@ctrip/nfes'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import { contractDetail } from '@/services/accessContract'

@MyHocPage
export default class Index extends BasePage {
  static menuRule = ['FP37124'] //菜单权限所用字段
  static isForceCsr = true
  constructor(props) {
    super(props)
  }
  async getInitialState(ctx) {
    const { serviceContractId, type } = ctx.query
    let details = {}
    const res = await contractDetail({ serviceContractId })
    details = res.body ||{}
    return {
      query: ctx.query,
      details,
    }
  }

  componentDidMount() {
    //
  }

  render() {
    const { query, details } = this.state
    return (
      <>
        <NfesContext.Consumer>
          {({ goto }) => <View goto={goto} query={query} details={details}></View>}
        </NfesContext.Consumer>
      </>
    )
  }
}
