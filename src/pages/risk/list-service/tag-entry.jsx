import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import { NfesContext } from '@ctrip/nfes'
import WideTableEntry from '@/views/risk/list-service/WideTableEntry'
import MyHocPage from '@/components/MyHocPage'

@MyHocPage
export default class TagEntryPage extends BasePage {
  static menuRule = ['FP29936']
  static isForceCsr = true

  async getInitialState(ctx) {
    const { corp = '', tagLibName = '' } = ctx.query || {}
    return {
      query: { corp, tagLibName },
    }
  }

  render() {
    const { query } = this.state
    return (
      <NfesContext.Consumer>
        {({ goto }) => <WideTableEntry goto={goto} query={query} />}
      </NfesContext.Consumer>
    )
  }
}
