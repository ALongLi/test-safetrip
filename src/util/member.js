import { querystring } from '@ctrip/nfes/util'
import { getFetchUrl, getLoginUrl } from '@/config'
import { getEnv, isServer } from '@/util'
import { getUser } from '@/services/user'
import { BackAppEnum } from '@/config/enum'
// import { clogErr } from '@/services'
import cModel from '@ctrip/nfes-model'
const md5 = require('js-md5')

export function goToLogin(req, res) {
  let env = '',
    backurl
  if (isServer) {
    env = getEnv(req)
    backurl = getLoginUrl(env, location.href)
    res.writeHead(302, {
      Location: backurl,
      'Content-Type': 'text/html; charset=utf-8',
    })
    res.end()
  } else {
    env = getEnv()
    backurl = getLoginUrl(env, location.href)
    location.href = backurl
  }
}

export async function getUserInfo(ctx) {
  let userInfo = await getUser(ctx)
  return userInfo
}

export function getUserImg(accountId) {
  let val = md5('CTRIP888_' + accountId.toUpperCase())
  return `https://download2.ctrip.com/ChengguanjiaRes/avatar/${val}`
}

// tickectToCasCookie 实现逻辑
export async function tickectToCasCookie(ctx) {
  const { query, req } = ctx
  let ticket = ''
  const env = getEnv(req)
  try {
    if (isServer) {
      ticket = query.ticket
    } else {
      ticket = querystring('ticket', location?.href)
    }
    //没有ticket跳过
    if (!ticket) {
      return
    }

    let cModelIns = new cModel({
      method: 'GET', //默认是POST请求,支持GET,POST
      ignoreCID: true,
      responseType: 'text', //默认是json,支持json,text,arraybuffer
      isNoHead: true,
      credentials: "include"
    })
    const ticketUrl = getFetchUrl(env, '', BackAppEnum.RISKAUTO, req)
    const sso_token = await cModelIns.fetch(`${ticketUrl}?ticket=${ticket}`, {})
  } catch (error) {
    // clogErr({ type: 'error', title: 'tickectToCasCookie出错', error: error, req })
  }
}

//判断是否有页面按钮操作权限
export function isCanOption(userRoles, pageRole) {
  const pagerole = pageRole?.length > 0 ? pageRole.join(',') : ''
  const roles = userRoles?.filter((item) => {
    return pagerole.indexOf(item) > -1
  })
  return roles?.length > 0
}
