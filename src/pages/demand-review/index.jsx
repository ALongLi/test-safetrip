import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import { NfesContext } from '@ctrip/nfes'
import { querystring } from '@ctrip/nfes/util'
import View from '@/views/demand-review'

export default class Index extends BasePage {
  static isForceCsr = true

  render() {
    const jobCode = querystring('jobCode', typeof location !== 'undefined' ? location.href : '')
    return (
      <NfesContext.Consumer>
        {({ goto }) => <View goto={goto} jobCode={jobCode} />}
      </NfesContext.Consumer>
    )
  }
}
