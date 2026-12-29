/*
 * @Author: zhenwangYang
 * @Date: 2021-10-21 11:28
 * @LastEditTime: 2021-10-21
 * @LastEditors: zhenwangYang
 * @Description: 系统管理
 */
import MyHocPage from '@/components/MyHocPage'
import View from '@/views/contract/nse-contract/DetailsView'
import { NfesContext } from '@ctrip/nfes'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import {detail,queryFieldList,getAllScene} from '@/services/nse-contract'
import { showLoading, hideLoading } from '@/components/SpinLoading'

@MyHocPage
export default class Index extends BasePage {
  //static menuRule = ['FP37439'] //菜单权限所用字段
  static isForceCsr = true
  constructor(props) {
    super(props)
  }
  async getInitialState(ctx) {
    const {epNo,type}=ctx.query
    let details={}
    const resDetail=await detail(epNo)
    showLoading()
    const resFieldList=await queryFieldList(epNo)
    const leftContractList = await getAllScene(epNo)
    hideLoading()
    details={
      ...resDetail.body,
      ...resFieldList.body,
      treeData:leftContractList.body
    }

    return {
        query:ctx.query,
        details
    }
  }
 
  componentDidMount() {
    //
  }

  render() {
    const {query,details}=this.state
    return (
      <>
        <NfesContext.Consumer>{({ goto }) => <View goto={goto} query={query} details={details}></View>}</NfesContext.Consumer>
      </>
    )
  }
}
