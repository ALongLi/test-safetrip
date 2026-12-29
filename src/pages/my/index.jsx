import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import { NfesContext } from '@ctrip/nfes'
import My from '@/views/my'
export default class Index extends BasePage {
  static isForceCsr = true
  constructor(props) {
    super(props)
  }

  componentDidMount() {}

  render() {
    return (
      <>
        <NfesContext.Consumer>{({ goto }) => <My goto={goto} />}</NfesContext.Consumer>
      </>
    )
  }
}
