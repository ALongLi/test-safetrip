import { BasePage } from '@ctrip/nfes'
import { connect } from 'react-redux'
import { iamSite } from '@/config/serviceUrl'
import { getEnv } from '@/util/env'
import './index.scss'

class ForBidden extends BasePage {
  static isForceCsr = true
  constructor(props) {
    super(props)
  }
  async getInitialState(context) {
    const query = context?.query
    return {
      query,
    }
  }

  renderInfo = () => {
    const { userInfo, query } = this.props
    const { menuRule } = query
    const env = getEnv()
    let link = `${iamSite[env]}/user/myPermission?open_apply=1&apply_target=${menuRule}&pageType=MODULECHECK`
    if (['FP28402', 'FP28538', 'FP28539', 'FP29936'].includes(menuRule)) {
      //风险挽损排查,跳conf地址
      link = "https://trip.larkenterprise.com/wiki/CLoJwTd3Aiz5AjkaYPUcC2Q0nzb"
    } else if (menuRule === 'FP53340') {
      link = 'https://iam.basebiz.ctripcorp.com/home?open_apply=1&apply_target=FP53340&pageType=MODULECHECK'
    }

    if (!userInfo.employeeNo) {
      return (
        <>
          <div>系统识别非携程端账号登录</div>
          <div>请点击右上角退出，用携程端账号重新登录</div>
          <div>
            没有权限，请
            <a
              href={link}
              target="_blank"
              rel="noreferrer">
              点击此处
            </a>
            申请对应角色权限
          </div>
        </>
      )
    } else {
      return (
        <>
          <div>Oops! 没有权限</div>
          <div>
            没有权限，请
            <a
              href={link}
              target="_blank"
              rel="noreferrer">
              点击此处
            </a>
            申请对应角色权限
          </div>
        </>
      )
    }
  }
  render() {
    return (
      <div className="mt100 df jcc">
        <div className="df aic">
          <div className="fs128 ce7505a code">403</div>
          <div className="ml40 fs20">{this.renderInfo()}</div>
        </div>
      </div>
    )
  }
}

function mapStateToProps(state) {
  const { userInfo } = state
  return { userInfo }
}
export default connect(mapStateToProps)(ForBidden)
