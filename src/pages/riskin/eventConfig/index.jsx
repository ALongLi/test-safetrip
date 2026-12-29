import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import { NfesContext } from '@ctrip/nfes'
import EventConfig from '@/views/riskin/eventConfig/index'
import MyHocPage from '@/components/MyHocPage'

@MyHocPage
export default class Index extends BasePage {
  static isForceCsr = true
  static menuRule = ['FP37124'] //菜单权限所用字段

  constructor(props) {
    super(props)
  }

  render() {
    return (
      <>
        <NfesContext.Consumer>{({ goto }) => <EventConfig goto={goto} />}</NfesContext.Consumer>
      </>
    )
  }
}