import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import { NfesContext } from '@ctrip/nfes'
import BizMonitor from '@/views/riskin/bizMonitor'
import MyHocPage from '@/components/MyHocPage'

@MyHocPage
export default class Index extends BasePage {
  static isForceCsr = true
  static menuRule = ['FP37124'] // 菜单/查看权限

  constructor(props) {
    super(props)
  }

  render() {
    return (
      <>
        <NfesContext.Consumer>
          {({ goto }) => <BizMonitor goto={goto} />}
        </NfesContext.Consumer>
      </>
    )
  }
}
