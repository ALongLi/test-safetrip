import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import { NfesContext } from '@ctrip/nfes'
import My from '@/views/risk/ua-config'
import MyHocPage from '@/components/MyHocPage'

@MyHocPage
export default class Index extends BasePage {
  static menuRule = ['FP28538'] //菜单权限所用字段

  constructor(props) {
    super(props)
  }
  static isForceCsr = true

  render() {
    return (
      <>
        <NfesContext.Consumer>{({ goto }) => <My goto={goto} />}</NfesContext.Consumer>
      </>
    )
  }
}
