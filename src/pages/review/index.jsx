import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import Review from '@/views/review'
import { NfesContext } from '@ctrip/nfes'
import { getDetail } from '@/services/demand-detail'
export default class Index extends BasePage {
  static isForceCsr = true
  constructor(props) {
    super(props)
  }
  async getInitialState(context) {
    const query = context?.query
    const result = await getDetail(query.id)
    return {
      query,
      detail: result.body,
    }
  }
  componentDidMount() {}

  render() {
    const { query, detail = {} } = this.state
    return (
      <>
        <NfesContext.Consumer>
          {({ goto }) => <Review goto={goto} query={query} detail={detail} />}
        </NfesContext.Consumer>
      </>
    )
  }
}
