import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import { NfesContext } from '@ctrip/nfes'
import GraphSafetrip from '@/views/monitor/graph'

class Index extends BasePage {
  static isForceCsr = true
  constructor(props) {
    super(props)
  }
  async componentDidMount() {}
  render() {
    return (
      <div className="main-con">
        <NfesContext.Consumer>{({ goto }) => <GraphSafetrip goto={goto} />}</NfesContext.Consumer>
      </div>
    )
  }
}

export default Index
