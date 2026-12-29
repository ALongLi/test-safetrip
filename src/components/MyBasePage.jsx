import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import { getCookie, querystring } from '@ctrip/nfes/util'
import { getFetchUrl } from '@/config'
import { getEnv, isServer, getSSOKey } from '@/util'
import { connect } from 'react-redux'

// export const UserContext = React.createContext({})
class MyBasePage extends BasePage {
  constructor(props) {
    super(props)
  }
  async _componentDidMount() {
    // 更新入口参数
    //ticket只能用一次，用完后把url上值清掉
    // console.log('location----------', location)
    if (querystring('ticket', location.href)) {
      history.replaceState(null, '', newurl)
    }
  }
  // 重写_componentWillUnmount是为了覆盖BasePage内部的方法，里面会取消一些_componentDidMount里面事件的监听 理论上来说这个方法不对外暴露的
  _componentWillUnmount() {}
  /*
     params格式:{
         req:{}    //用于服务端调用时传的参数，客户端调用不用传
         url:'common/auth-statue', //请求接口地址 
         param:{name:'hhwu'},      //请求报文
         opt:{}                    //其它参数如timeout,method详见nfes文档http://nfes.docs.ctripcorp.com/docs/nfes/logic/model-1.html#fetch
     }
    */
  async fetchData(params = {}) {
    const ssokey = getSSOKey(params.req)
    const { req, isloading = true, method = 'post', timeout } = params
    const param = params.param
    const env = getEnv(params.req)
    const url = getFetchUrl(env, params.url)
    let token = ''
    if (isServer) {
      token = req.cookies[ssokey]
    } else {
      token = getCookie(ssokey)
    }
    // eslint-disable-next-line no-useless-catch
    try {
      const response = await this.fetch(getFetchUrl(env, params.url), {
        body: {
          ...param,
        },
        method, //*GET, POST, PUT, DELETE, etc.
        timeout,
        headers: { 'rsk-sso-token': token },
      })
      return response
    } catch (error) {
      throw error
    }
  }
  getQConfig = (property = 'app', ctx) => {
    // const hostname = this.isClient ? location.host : ctx.req.headers.host;
    // const protocol = __CLIENT__ ? location.protocol : 'http:';
    // return this.get(`${location.origin}/risk/antifraud/qconfig`, { property });

    const hostname = this.isClient ? location.host : ctx.req.headers.host
    const protocol = this.isClient ? location.protocol : 'http:'
    return this.get(`${protocol}//${hostname}/qconfig`, { property })
  }
}

const MyHocPage = (WrappedComponent) => {
  @connect((state) => ({
    userInfo: state.userInfo,
  }))
  class WrapComponent extends MyBasePage {
    static isForceCsr =
      WrappedComponent.isForceCsr != 'undefined' ? true : WrappedComponent.isForceCsr
    async getInitialState(context) {
      const res = WrappedComponent.getInitialProps
        ? await WrappedComponent.getInitialProps(context)
        : {}
      return { res }
    }
    render() {
      const { res } = this.state
      const { initialState } = res
      return (
        <>
          {initialState.title ? (
            <Head>
              <title>{initialState.title}</title>
            </Head>
          ) : null}
          {
            // <UserContext.Consumer>
            //     {userInfo => (
            //         <WrappedComponent   userInfo={{...userInfo} } {...res} />
            //     )}
            // </UserContext.Consumer>
            <WrappedComponent {...this.props} {...res} />
          }
        </>
      )
    }
  }
  return WrapComponent
}

export default MyBasePage
export { MyHocPage }
