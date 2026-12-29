import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import PageList from '@/views/intelligencePerception/intelligenceManage'
import MyHocPage from '@/components/MyHocPage'
import { NfesContext } from '@ctrip/nfes'

@MyHocPage
export default class Index extends BasePage {
  static menuRule = ['FP31224'] //菜单权限所用字段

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
       <NfesContext.Consumer>{({ goto }) => <PageList goto={goto} query={query}/>}</NfesContext.Consumer>
      </>
    )
  }
}
