import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import { NfesContext } from '@ctrip/nfes'
import Details from '@/views/riskin/bizMonitor/details'
import { getBizMonitorDetail } from '@/services/monitor'
import MyHocPage from '@/components/MyHocPage'

@MyHocPage
export default class Index extends BasePage {
  static isForceCsr = true
  static menuRule = ['FP37124'] // 菜单/查看权限

  constructor(props) {
    super(props)
    this.state = {
      ...this.state,
      type: 'add',
      id: '',
      details: null,
      loaded: false,
    }
  }

  async componentDidMount() {
    const searchParams = new URL(location.href).searchParams
    const type = searchParams.get('type') || 'add'
    const id = searchParams.get('id') || ''
    let details = {}
    if ((type === 'edit' || type === 'view' || type === 'copy') && id) {
      const res = await getBizMonitorDetail({ id })
      details = res?.body || {}
    }
    this.setState({
      type,
      id,
      details,
      loaded: true,
    })
  }

  render() {
    const { type, id, details, loaded } = this.state
    if (!loaded) return null
    return (
      <>
        <NfesContext.Consumer>
          {({ goto }) => (
            <Details goto={goto} type={type} id={id} details={details} />
          )}
        </NfesContext.Consumer>
      </>
    )
  }
}
