import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import TagLibList from '@/views/risk/list-service/TagLibList'
import { NfesContext } from '@ctrip/nfes'
import MyHocPage from '@/components/MyHocPage'

@MyHocPage
export default class TagPage extends BasePage {
  static menuRule = ['FP29936']

  async getInitialState(ctx) {
    const { corp = '', tagLibName = '' } = ctx.query || {}
    return {
      query: { corp, tagLibName },
    }
  }

  static isForceCsr = true

  render() {
    const { query } = this.state
    return (
      <NfesContext.Consumer>
        {({ goto }) => <TagLibList goto={goto} query={query} />}
      </NfesContext.Consumer>
    )
  }
}
