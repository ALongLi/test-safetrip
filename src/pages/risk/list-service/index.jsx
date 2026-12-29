import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import PageList from '@/views/risk/list-service'
import { NfesContext } from '@ctrip/nfes'

import { translate } from '@/util/shark'
import MyHocPage from '@/components/MyHocPage'

@MyHocPage
export default class Index extends BasePage {
  static menuRule = ['FP29936', 'FP43861'] //具备任何一个权限可以进入页面
  static justShowRule = ['FP43861'] //两个权限都没有的时候，跳转的申请权限

  constructor(props) {
    super(props)
  }
  async getInitialState(ctx) {
    const query = ctx.query || {}
    return { query }
  }

  static isForceCsr = true

  render() {
    const { query } = this.state
    return (
      <NfesContext.Consumer>
        {({ goto }) => <PageList goto={goto} query={query} />}
      </NfesContext.Consumer>
    )
  }
}
