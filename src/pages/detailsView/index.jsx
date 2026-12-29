import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import DetailsView from '@/views/detailsView'
import { NfesContext } from '@ctrip/nfes'
import { getDetail } from '@/services/demand-detail'
export default class Index extends BasePage {
   static isForceCsr = true
  //static isForceRender = true
  constructor(props) {
    super(props)
  }
  async getInitialState(context) {
    const query = context?.query
    const result = await getDetail(query.id)
    return {
        query,
        detail:result.body || {}
    }
}
  componentDidMount() {
  }

  render() {
    const {query,detail}=this.state
    return (
      <>
        <NfesContext.Consumer>{({ goto }) => <DetailsView goto={goto} query={query} detail={detail} />}</NfesContext.Consumer>
      </>
    )
  }
}


