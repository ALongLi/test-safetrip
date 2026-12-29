import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import PageList from '@/views/risk/auto-query'
import { Alert } from 'antd'
import { translate } from '@/util/shark'
import MyHocPage from '@/components/MyHocPage'
import dayjs from 'dayjs'

@MyHocPage
export default class Index extends BasePage {
  static menuRule = ['FP28402'] //菜单权限所用字段

  constructor(props) {
    super(props)
  }
  async getInitialState(ctx) {
    // const title = '关联排查'
    const { orderId = '', userId = '', dataRange, corpId, accountId } = ctx.query
    return {
      // title,
      orderId,
      userId,
      dataRange,
      corpId,
      accountId,
      query: ctx.query,
    }
  }
  static isForceCsr = true
  componentDidMount() {}

  render() {
    const { orderId, userId, accountId, corpId,query } = this.state
    // 解析日期
    let dataRange = this.state.dataRange

    return (
      <>
        <Alert message={translate('queryTip')} type="info" showIcon />

        <PageList
          orderId={orderId}
          userId={userId}
          accountId={accountId}
          corpId={corpId}
          dataRange={dataRange}
          goto={this.goto}
          query={query}
        />
      </>
    )
  }
}
