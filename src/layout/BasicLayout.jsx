import { Component, Fragment } from 'react'
import { Link, BasePage } from '@ctrip/nfes'

import { Layout, Menu, Dropdown, Breadcrumb, Button, FloatButton, Radio } from 'antd'
const { Header, Sider, Content } = Layout
const { SubMenu } = Menu
import { EnvironmentTwoTone } from '@ant-design/icons'
import { connect } from 'react-redux'
import { getUserInfoAction, getEnumAction } from '@/redux/actions'
import actionTypes from '@/redux/actions/action-types'
import items from '@/routes/topMenu'
import { getUserImg, goToLogin } from '@/util/member'
import { getEnv, getPermissionRoutes, } from '@/util'
import { getCookie, setCookie } from '@ctrip/nfes/util'
import { noSiderPage } from '@/config/common'
import { regionEnum, region } from '@/util/env'
import { getFrontUrl } from '@/config/serviceUrl'
import { isSgpPathWhitelisted } from '@/config/regionBackendPolicy'

import '@/style/index.scss'
import './BasicLayout.ctc.css'
import './BasicLayout.scss'
import { translate } from '@/util/shark'


let pageTitle = ""
class SiderLayout extends BasePage {
  state = {
    rightPanelShow: false,
    menuKey: 'demand',
    permission_rutes: [],
  }
  topPermiss = {
    interventionQueryRolelist: [],
    sysRolelist: [],
    intelligencePerceptionRolelist: [],
    dashboardRoleList: [],
  }
  async componentDidMount() {
    this.redirectSgpIfNotWhitelisted()
    const { dispatch, userInfo, enumList, router } = this.props

    if (Object.keys(userInfo).length === 0) {
      await dispatch(getUserInfoAction())
    }
    if (Object.keys(enumList).length === 0 && region == regionEnum.SHA) {
      await dispatch(getEnumAction())
    }
  }

  componentDidUpdate(prevProps) {
    if (prevProps.paths !== this.props.paths) {
      this.redirectSgpIfNotWhitelisted()
    }
  }

  /** SGP 且当前 path 不在白名单 → 跳转 SHA 同路径（仅情报感知 + 干预自助查询，见 regionBackendPolicy） */
  redirectSgpIfNotWhitelisted() {
    if (typeof window === 'undefined') return
    if (region !== regionEnum.SGP) return
    const pathname = this.props.paths || this.props.router?.pathname || window.location.pathname
    if (isSgpPathWhitelisted(pathname)) return
    const env = getEnv()
    const fullPath = window.location.pathname + (window.location.search || '')
    this.goto(getFrontUrl(env, fullPath, regionEnum.SHA))
  }

  // renderBreadcrumb() {
  //   const { router } = this.props
  //   const { menuKey } = this.state
  //   const menu = MenuItems[menuKey].routes.find((item) => {
  //     return router?.route?.includes(item.path)
  //   })
  //   if (
  //     window.location.pathname == '/intro' ||
  //     window.location.pathname == '/decisonEngine/intro' ||
  //     window.location.pathname == '/riskProfileLabel/intro'
  //   )
  //     return null
  //   return (
  //       <Breadcrumb>
  //         <Breadcrumb.Item>
  //           {MenuItems[menuKey].sharkKey
  //             ? translate(MenuItems[menuKey].sharkKey)
  //             : MenuItems[menuKey].title}
  //         </Breadcrumb.Item>
  //         <Breadcrumb.Item>
  //           {menu.sharkKey ? translate(menu.sharkKey) : menu?.title}
  //         </Breadcrumb.Item>
  //       </Breadcrumb>
  //   )
  // }
  handleLanguage = () => {
    console.log('切换语言')
    let env = getEnv()

    const language = getCookie(env != 'pro' ? 'fat_safetrip_language' : 'pro_safetrip_language')

    if (language === 'zh-CN'||language=='') {
      setCookie(
        env == 'pro' ? 'pro_safetrip_language' : 'fat_safetrip_language',
        'en-US',
        undefined,
        '/',
        env == 'pro' ?
          region == regionEnum.SHA ? '.ctripcorp.com' : '.tripws.com'
          : '.qa.nt.ctripcorp.com'
      )
    } else {
      setCookie(
        env == 'pro' ? 'pro_safetrip_language' : 'fat_safetrip_language',
        'zh-CN',
        undefined,
        '/',
        env == 'pro' ?
          region == regionEnum.SHA ? '.ctripcorp.com' : '.tripws.com'
          : '.qa.nt.ctripcorp.com'
      )
    }
    window.location.reload()
  }
  handleMenuClick = (key) => {
    const path = key.item.props.path
    // 外链（如 8848）直接跳转，不按国内/海外域名拼接
    if (path && path.indexOf('http') === 0) {
      this.goto(path)
      return
    }
    if (region == regionEnum.SHA) {
      this.goto(path)
    } else { //假如当前在风险挽损排查的sgp地址上，点击其他菜单，国内url
      let env = getEnv()
      const baseUrl = getFrontUrl(env, path, 'sha')
      this.goto(baseUrl)
    }
  }
  renderMenu = (router) => {
    router.forEach((item) => {
      // Shark key 未发布时 translate 返回空，回落中文 label，避免菜单/标题空白
      const label = (item.sharkKey && translate(item.sharkKey)) || item.label
      item.label = label
      if (this.props.router.pathname == item.path) {
        pageTitle = label
      }
      if (item.children) {
        item.children.forEach((childItem) => {
          const childLabel =
            (childItem.sharkKey && translate(childItem.sharkKey)) || childItem.label
          childItem.label = childLabel
          if (this.props.router.pathname == childItem.path) {
            pageTitle = childLabel
          }
          if (childItem.children) {
            childItem.children.forEach((threeItem) => {
              const threeLabel =
                (threeItem.sharkKey && translate(threeItem.sharkKey)) || threeItem.label
              threeItem.label = threeLabel
              if (this.props.router.pathname == threeItem.path) {
                pageTitle = threeLabel
              }
            })
          }
        })
      }
    })
    return router
  }
  getPageTitle = () => {
    console.log(this.props, items)
  }
  render() {
    const { userInfo, env } = this.props
    const { menuKey } = this.state

    const roles = userInfo?.permissions || []
    return (
      <Layout style={{ minHeight: '100vh', overflow: 'hidden' }}>
        <div className="c1677ff mr34"></div>
        <Header className="header pr df pf w100b zi100" style={{ paddingLeft: '0px' }}>
          <a
            onClick={() => {
              this.goto('/')
            }}>
            <img className="h70 w185" src="/static/imgs/logo.png" />
          </a>
          <Menu style={{ width: window.innerWidth >= "1920" ? "80%" : "60%" }} onClick={this.handleMenuClick} mode="horizontal" items={this.renderMenu(items)} />
          <div className="pa r0 r24 df aic">
            {location.pathname.includes('intelligencePerception') && (
              <>站点：
                <Radio.Group size="small"
                  defaultValue={region}
                  buttonStyle="solid"
                  onChange={(e) => {
                    const baseUrl = getFrontUrl(env, location.pathname, e.target.value)
                    this.goto(baseUrl)
                  }}
                  className="mr24">
                  <Radio.Button value="sha" >SHA</Radio.Button>
                  <Radio.Button value="sgp" >SGP</Radio.Button>
                </Radio.Group>
              </>
            )}
            <img
              className="mr26"
              width="16px"
              height="16px"
              src="/static/imgs/language-cn.png"
              onClick={this.handleLanguage}
            />
            <img className="mr26" width="16px" height="16px" src="/static/imgs/search.png" />
            <img className="mr26" width="16px" height="16px" src="/static/imgs/warn.png" />
            <img className="mr26" width="16px" height="16px" src="/static/imgs/help.png" />
            <img className="br50b mr8" width="32px" height="32px" src={userInfo.userImg} />
            <Dropdown menu={{ items }} placement="bottomLeft">
              <span>{userInfo.userName || '未登陆'}</span>
            </Dropdown>
          </div>
        </Header>
        <Layout>
          <Layout>
            {noSiderPage.includes(location.pathname) ? (
              <Content className="site-layout-background"><div className='mt64'>{this.props.children}</div></Content>
            ) : (
              <>
                <Content
                  className="site-layout-background"
                  id="content"
                  style={{
                    padding: '0 5% 0 5%',
                    //padding: '0 20px 0 20px',
                    margin: 0,
                    // minHeight: 280,
                    overflow: 'auto',
                  }}>
                  <div className="mt84 bgcffffff p20">
                    {/* {this.renderBreadcrumb()} */}
                    {pageTitle && <div className='fs20 mb20'><EnvironmentTwoTone />{pageTitle}</div>}
                    {this.props.children}
                  </div>
                </Content>
              </>
            )}
          </Layout>

          <FloatButton.BackTop
            visibilityHeight={100}
            target={() => document.getElementById('content')}
            style={{
              bottom: '20px',
              right: '20px',
            }}></FloatButton.BackTop>
        </Layout>
      </Layout>
    )
  }
}
function mapStateToProps(state) {
  const { userInfo, enumList } = state
  return { userInfo, enumList }
}
export default connect(mapStateToProps)(SiderLayout)
