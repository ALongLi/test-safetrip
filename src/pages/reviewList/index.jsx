import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import { NfesContext } from '@ctrip/nfes'
import List from '@/views/review-list'
export default class Index extends BasePage {
  static isForceCsr = true
  constructor(props) {
    super(props)
  }

  componentDidMount() {}

  render() {
    return (
      <>
        <NfesContext.Consumer>{({ goto }) => <List goto={goto} />}</NfesContext.Consumer>
      </>
    )
  }
}
