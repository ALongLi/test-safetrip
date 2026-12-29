/*
 * @Author: binbinyu
 * @Date: 2024-12-13 14:46:02
 * @LastEditors: binbinyu
 * @LastEditTime: 2024-12-13 15:20:30
 * @FilePath: \activityplatform-front\src\pages\awareDetail\index.jsx
 * @Description: 营销感知页 详情
 * Copyright (c) 2024 by ${git_name_email}, All Rights Reserved. 
 */

import React from 'react'

import { BasePage } from '@ctrip/nfes-mvc/lib'
import Detail from '@/views/awareDetail'
import { NfesContext } from '@ctrip/nfes'
import { getCampaignDetail } from '@/services/awarenes'
export default class Index extends BasePage {
  static isForceCsr = true
  constructor(props) {
    super(props)
  }
  async getInitialState(context) {
    const query = context?.query
    console.log("query--",query)
    const result = await getCampaignDetail(query.id)
    return {
      query,
      detail: result.body,
    }
  }
  componentDidMount() {}

  render() {
    const { query, detail = {} } = this.state
    return (
      <>
        <NfesContext.Consumer>
          {({ goto }) => <Detail goto={goto} query={query} detail={detail} />}
        </NfesContext.Consumer>
      </>
    )
  }
}
