import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import { NfesContext } from '@ctrip/nfes'
import WideTableLog from '@/views/risk/list-service/WideTableLog'
import MyHocPage from '@/components/MyHocPage'

@MyHocPage
export default class TagLogPage extends BasePage {
  static menuRule = ['FP29936']
  static isForceCsr = true

  async getInitialState(ctx) {
    const { corp = '', tagLibName = '', inputs = '', autoSearch = '', endTime = '' } = ctx.query || {}
    return {
      query: { corp, tagLibName, inputs, autoSearch, endTime },
    }
  }

  render() {
    const { query } = this.state
    return (
      <NfesContext.Consumer>
        {({ goto }) => <WideTableLog goto={goto} query={query} />}
      </NfesContext.Consumer>
    )
  }
}
