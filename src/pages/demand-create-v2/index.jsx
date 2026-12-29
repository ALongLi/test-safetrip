import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import { NfesContext } from '@ctrip/nfes'
import View from '@/views/demand-create-v2'
import { getQconfig } from '@/services/common'

export default class Index extends BasePage {
  static isForceCsr = true
  async getInitialState(context) {
    const query = context?.query
    let campaignV2JobType=[]
    const campaignV2JobTypeRes = await getQconfig('campaignV2JobType', 'json')
    if(Array.isArray(campaignV2JobTypeRes))campaignV2JobType=  campaignV2JobTypeRes
    return {
      query,
      campaignV2JobType
    }
  }
  render() {
    const { query,campaignV2JobType } = this.state
    return (
      <NfesContext.Consumer>
        {({ goto }) => <View goto={goto} query={query} campaignV2JobType={campaignV2JobType}/>}
      </NfesContext.Consumer>
    )
  }
}
