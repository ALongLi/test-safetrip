import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import { NfesContext } from '@ctrip/nfes'
import Detail from '@/views/risk/list-service/detail'
import MyHocPage from '@/components/MyHocPage'
@MyHocPage
export default class Index extends BasePage {
  static menuRule = ['FP29936'] //菜单权限所用字段

  constructor(props) {
    super(props)
  }
  static isForceCsr = true

  async getInitialState(ctx) {
    // const title = '关联排查'
    const { uid = '' } = ctx.query
    return {
      // title,
      query: ctx.query,
    }
  }

  render() {
    const { query } = this.state
    return (
      <>
        <NfesContext.Consumer>
          {({ goto }) => <Detail goto={goto} query={query} />}
        </NfesContext.Consumer>
      </>
    )
  }
}
