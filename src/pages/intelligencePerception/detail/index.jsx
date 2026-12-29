import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import DetailsView from '@/views/intelligencePerception/intelligenceManage/detailsView/detailsView'
import MyHocPage from '@/components/MyHocPage'
import { NfesContext } from '@ctrip/nfes'
import { getDetail } from '@/services/IntelligencePerception'

@MyHocPage
export default class Index extends BasePage {
  static menuRule = ['FP31224'] //菜单权限所用字段
  static isForceCsr = true

  constructor(props) {
    super(props)
  }
  async getInitialState(ctx) {
    const title = '风险情报管理详情'
    const {no}= ctx.query
    const result = await getDetail({ no })
    return {
      detail:result?.body,
      query: ctx.query,
    }
  }

  render() {
    const { query, detail = {} } = this.state
    return (
      <>
        <NfesContext.Consumer>
          {({ goto }) => <DetailsView goto={goto} query={query} details={detail} />}
        </NfesContext.Consumer>
      </>
    )
  }
}
