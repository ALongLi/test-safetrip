import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import GraphAnalysis from '@/views/risk/graph-analysis'
import { NfesContext } from '@ctrip/nfes'
import MyHocPage from '@/components/MyHocPage'

@MyHocPage
export default class Index extends BasePage {
  static menuRule = ['FP53340'] //菜单权限所用字段
  static isForceCsr = true

  constructor(props) {
    super(props)
  }

  async getInitialState(ctx) {
    const query = ctx.query || {}
    return { query }
  }

  render() {
    return (
      <NfesContext.Consumer>
        {({ goto }) => <GraphAnalysis goto={goto} />}
      </NfesContext.Consumer>
    )
  }
}
