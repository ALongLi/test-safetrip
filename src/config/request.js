import cModel from '@ctrip/nfes-model'
// import cModel from '@ctrip/nfes-model'
// import { getCookie } from '@ctrip/nfes/util'
import { getFetchUrl } from '@/config'
import { getEnv } from '@/util'
import { getRegion } from '@/util/env'
// SGP：非 RISKAUTO 请求在下方统一拦截（与 BasicLayout 白名单路由互补）
import {
  isNonRiskAutoBackendBlockedInSgp,
  getCrossRegionBlockedResponse,
} from '@/config/regionBackendPolicy'
import httpCode from './httpCode'
import { notification, message } from 'antd'
const cModelIns = new cModel({
  timeout: 5000 * 60,
  method: 'POST',
  ignoreCID: true,
  credentials: 'include'
  // headers: {
  //   'content-type': 'application/json',
  // },
})
const isServer = typeof window === 'undefined'

/**
 *
 * @param {String} url 请求地址
 * @param {String} method 请求方法
 * @param {Object} param 请求参数
 * @param {Boolean} showMsg 请求错误是否提示错误信息
 * @param {String} ctx 是否是服务端请求
 * @returns
 */
export const request = async (
  params = {},
  ctx = {
    req: {},
  }
) => {
  const {
    url,
    method = 'POST',
    timeout = 20000 * 10,
    param,
    responseType = 'json',
    showMsg = false,
    type,
  } = params
  let env = getEnv(ctx?.req)
  if (isNonRiskAutoBackendBlockedInSgp(type, ctx?.req, url)) {
    if (!isServer) {
      message.warning(getCrossRegionBlockedResponse().message)
    }
    return Promise.resolve(getCrossRegionBlockedResponse())
  }
  const serviceUrl = getFetchUrl(env, url, type, ctx?.req)
  // SSR 全部请求
  if (isServer) {
    console.log("[safetrip-ssr-request] ctx", ctx)
    console.log("[safetrip-ssr-request] ctx?.req", ctx?.req)
    console.log("[safetrip-ssr-request] getRegion(ctx?.req)", getRegion(ctx?.req))
    console.log(
      '[safetrip-ssr-request]',
      JSON.stringify({
        method,
        path: url,
        backAppType: type,
        env,
        reqHost: ctx?.req?.headers?.host,
        regionWithReq: getRegion(ctx?.req),
        regionWithoutReq: getRegion(),
        serviceUrl,
        param,
      })
    )
  }
  const { req } = ctx
  return new Promise((resolve) => {
    cModelIns
      .fetch(serviceUrl, {
        method: method,
        timeout: timeout,
        body: Array.isArray(param) //如果是数组就不解构了，直接传参
          ? param
          : {
            ...param,
          },
        headers: isServer
          ? {
            Cookie: req?.headers['cookie'],
            'Content-Type': 'application/json',
          }
          : {},
        responseType: responseType,
        isNoHead: true,
      })
      .then((res) => {
        const { code, message: msg, returncode = '', redirectUrl = '' } = res
        console.log('redirectUrl------', redirectUrl)
        if (returncode === -100) {
          if (isServer) {
            ctx?.res?.redirect(302, redirectUrl)
            ctx?.res?.end()
          } else {
            location.href = redirectUrl
          }
        }
        let codes = ['0', 'success']
        if (!codes.includes(code) && showMsg) {
          message.error({
            content: msg,
            duration: 5,
          })
        }
        resolve(res)
      })
      .catch((err) => {
        console.log('err.response.status')
        const status = err?.response?.status || 0
        notification.error({
          description: err.message,
          message: httpCode[status],
        })
      })
  })
}
/**
 * cModelIns.fetch不支持文件流
 * W3C 的 cors 标准对于跨域请求也做了限制，规定对于跨域请求，客户端允许获取的response header字段只限于“simple response header”和“Access-Control-Expose-Headers” ，在“Access-Control-Allow-Headers”中加了无效
 * 解决方案为:在服务器返回的header中添加response.addHeader("Access-Control-Expose-Headers","Content-Type,content-disposition");
 */
const stripFilenameQuotes = (filename = '') => {
  const trimmed = filename.trim()
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1)
  }
  return trimmed
}

const parseContentDispositionFilename = (contentDisposition) => {
  if (!contentDisposition) return null

  const decodeFilename = (value) => {
    const normalizedValue = stripFilenameQuotes(value)
    try {
      return stripFilenameQuotes(decodeURIComponent(normalizedValue))
    } catch (e) {
      console.log(e)
      return normalizedValue
    }
  }

  const parts = contentDisposition.split(';').map((item) => item.trim())
  const filenameStarPart = parts.find((item) =>
    item.toLowerCase().startsWith('filename*=')
  )
  if (filenameStarPart) {
    const value = filenameStarPart.split('=').slice(1).join('=')
    const encodedFilename = value.includes("''") ? value.split("''").pop() : value
    return decodeFilename(encodedFilename)
  }

  const filenamePart = parts.find((item) =>
    item.toLowerCase().startsWith('filename=')
  )
  if (!filenamePart) return null

  return decodeFilename(filenamePart.split('=').slice(1).join('='))
}

export const requestBlob = async (params = {}) => {
  const { url, method = 'POST', param, responseType = 'blob', type } = params
  const env = getEnv()
  if (isNonRiskAutoBackendBlockedInSgp(type, undefined, url)) {
    message.warning(getCrossRegionBlockedResponse().message)
    return false
  }
  const fetchUrl = getFetchUrl(env, url, type)
  let response = {}
  const request = {
    method: method,
    responseType: responseType,
    headers: {
      // 'rsk-sso-token': getCookie(ssokey),
      'Content-Type': 'application/json;charset=UTF-8',
    },
    mode: 'cors',
    body: method === 'GET' ? undefined : JSON.stringify(param),
    credentials: 'include', //携带cookie
  }
  if (method === 'GET') {
    const getParam = new URLSearchParams(param).toString()
    response = await fetch(`${fetchUrl}?${getParam}`, request)
  } else {
    response = await fetch(fetchUrl, request)
  }
  if (response.status === 403) {
    notification.error({
      description: '没有权限，请联系管理员，cicfkkf@Ctrip.com',
      message: '没有权限',
    })
    return false
  }
  if (response.status !== 200) {
    notification.error({
      description: '下载失败 请重试！',
      message: '网络异常',
    })
    return false
  }

  let filename = null
  /**
   *  获取文件流，并获取响应头中的文件信息，需要后端跨域支持
   *  否则response.headers 直接去拿 headers，发现是一个 Headers 的空对象
   */
  try {
    filename = parseContentDispositionFilename(
      response.headers.get('content-disposition')
    )
  } catch (e) {
    console.log(e)
  }

  const blob = await response.blob()
  // 文件流下载，一定要设置response的content-disposition 里面包含文件名， 这里用不存在文件名判断认证过期了
  if (!filename) {
    // filename 不存在 可能是请求过期了，返回的json
    const content = await blob.text()
    try {
      const resjson = JSON.parse(content)
      if (resjson.returncode === -100) {
        location.href = resjson.redirectUrl
        return false
      }
    } catch (e) {
      console.log(e)
    }
  }
  const link = document.createElement('a')
  if (filename) {
    link.download = filename
  } else {
    link.download = ''
  }
  link.style.display = 'none'
  link.href = window.URL.createObjectURL(blob)
  document.body.appendChild(link)
  link.click()
  window.URL.revokeObjectURL(link.href)
  document.body.removeChild(link)
}
export function clogErr({ type = 'error', title, error, addInfo, req = {} }) {
  const url = req.headers?.host || location?.host
  cModelIns.fetch(`http://${url}/demand/clog`, {
    body: {
      type,
      title,
      message: error.message + '------' + error.stack,
      addInfo,
    },
  })
}

export const requestUpload = async (params = {}) => {
  const {
    url,
    method = 'POST',
    timeout = 20000,
    param,
    responseType = 'json',
    showMsg = false,
    type,
    headers = {},
  } = params
  let env = getEnv()
  if (isNonRiskAutoBackendBlockedInSgp(type, undefined, url)) {
    message.warning(getCrossRegionBlockedResponse().message)
    return Promise.resolve(getCrossRegionBlockedResponse())
  }
  const serviceUrl = getFetchUrl(env, url, type)
  //headers['cookies'] = document.cookie

  // fetch(serviceUrl, {
  //   method: 'POST',
  //   body: param,
  //   credential: 'include',
  //   withCredentials:true
  // })
  //   .then((res) => res.json())
  //   .then(() => {
  //     message.success('upload successfully.');
  //   })
  //   .catch(() => {
  //     message.error('upload failed.');
  //   })
  //   .finally(() => {
  //   });
  return new Promise((resolve) => {
    cModelIns
      .fetch(serviceUrl, {
        method: method,
        timeout: timeout,
        headers,
        body: param,
        isForm: true,
        responseType: responseType,
        isNoHead: true,
        credential: 'include',
        withCredentials: true,
      })
      .then((res) => {
        const { code, message: msg, returncode = '', redirectUrl = '' } = res
        let codes = ['0', 'success']
        if (!codes.includes(code) && showMsg) {
          message.error({
            content: msg,
            duration: 5,
          })
        }
        resolve(res)
      })
      .catch((err) => {
        const status = err?.response?.status || 0
        notification.error({
          description: err.message,
          message: httpCode[status],
        })
      })
  })
}
