/*
 * @Author: binbinyu
 * @Date: 2024-10-22 21:35:09
 * @LastEditors: binbinyu
 * @LastEditTime: 2024-12-26 10:08:34
 * @FilePath: \activityplatform-front\src\pages\detail\index.jsx
 * @Description: 
 * Copyright (c) 2024 by ${git_name_email}, All Rights Reserved. 
 */
import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import Detail from '@/views/demand-detail'
import { NfesContext } from '@ctrip/nfes'
import { getDetail,createDraft } from '@/services/demand-detail'
import dayjs from 'dayjs'
export default class Index extends BasePage {
  static isForceCsr = true
  constructor(props) {
    super(props)
  }
  async getInitialState(context) {
    const query = context?.query
    let detail = {}

    if (query.id && query.type != 'editFormCampaign') {
      const result = await getDetail(query.id)
      if (result.code == '0') {
        result.body['launchDate'] = result.body['launchDate'] ? dayjs(result.body['launchDate']) : null
        result.body.subActivities?.forEach((item) => {
          //页面显示时要转换下
          item['activityTime'] =(item.activityStartTime && item.activityEndTime)  ? [dayjs(item.activityStartTime), dayjs(item.activityEndTime) ] : null
        })
        detail = result.body
      }

    }
    else if (query.id && query.type == 'editFormCampaign'){
      // 从营销活动感知页跳转过来
      const result = await createDraft(query.id)
      if (result.code == '0') {
        detail = result.body
      }
    }
    if(query.type=='copy'){
      //复制过来的
      // detail.status=''
      // detail.jobCode=''
    }

    return {
      detail: detail,
      query,
    }
  }
  componentDidMount() {}
  renderDetail() {
    // const {detail,query}=this.state
    // if(query.type=='edit'){
    //   if( Object.keys(detail))
    // }
  }

  render() {
    const { detail, query } = this.state
    return (
      <>
        <NfesContext.Consumer>
          {({ goto }) => <Detail goto={goto} detail={detail} query={query} />}
        </NfesContext.Consumer>
      </>
    )
  }
}
