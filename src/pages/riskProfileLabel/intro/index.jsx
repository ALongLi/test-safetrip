import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import { NfesContext } from '@ctrip/nfes'
import Intro from '@/views/intro'
export default class Index extends BasePage {
  static isForceCsr = true
  constructor(props) {
    super(props)
  }

  componentDidMount() {}

  render() {
    return (
      <>
        <NfesContext.Consumer>{({ goto }) => <Intro goto={goto} pagename={'riskProfileLabel'}/>}</NfesContext.Consumer>
      </>
    )
  }
}