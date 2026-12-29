import MyHocPage from '@/components/MyHocPage'
import TokenConfig from '@/views/system/TokenConfig'
import { NfesContext } from '@ctrip/nfes'
import { BasePage } from '@ctrip/nfes-mvc/lib'

@MyHocPage
export default class Index extends BasePage {
  static menuRule = ['FP28580'] //页面访问权限守卫，非持有者由 MyHocPage 跳转 /forbidden

  static isForceCsr = true

  render() {
    return (
      <NfesContext.Consumer>
        {({ goto }) => <TokenConfig goto={goto}></TokenConfig>}
      </NfesContext.Consumer>
    )
  }
}
