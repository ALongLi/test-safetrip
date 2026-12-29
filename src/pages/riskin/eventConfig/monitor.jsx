import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import { NfesContext } from '@ctrip/nfes'
import DetailForm from '@/views/riskin/eventConfig/monitor/index.jsx'
import MyHocPage from '@/components/MyHocPage'

@MyHocPage
export default class Index extends BasePage {
  static isForceCsr = true
  // static menuRule = ['FP37124'] //菜单权限所用字段

  constructor(props) {
    super(props)
  }
  async getInitialState(ctx) {
    return {
      query: ctx.query,
    }
  }
  render() {
    const { query } = this.state
    return (
      <>
        <NfesContext.Consumer>
          {({ goto }) => <DetailForm goto={goto} query={query} />}
        </NfesContext.Consumer>
      </>
    )
  }
}
