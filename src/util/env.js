const isServer = typeof window === 'undefined'
export const getEnv = (req = {}) => {
  let hostname = ''
  // if (typeof window == 'object') {
  //   hostname = window.location.origin
  // } else {
  //   hostname = req.headers?.host || ''
  // }
  if (isServer) {
    hostname = req.headers?.host || ''
  } else {
    hostname = window.location.origin
  }
  let env = 'pro'
  if (hostname.indexOf('test') > -1 || hostname.indexOf('localhost') > -1) {
    env = 'dev'
  } else if (
    hostname.indexOf('fat') > -1 ||
    hostname.indexOf('fws') > -1 ||
    hostname.indexOf('localhost') > -1
  ) {
    env = 'fat'
  } else if (hostname.indexOf('uat') > -1) {
    env = 'uat'
  }
  return env
}

export const regionEnum = {
  SHA: 'sha',
  SGP: 'sgp',
}

/** 仅服务端：NFES 注入的 BAT Span，用于 Host 为 Pod IP 等无法从域名识别 SGP 的场景 */
function isSgpFromBatSpan(req) {
  const r = req?.__currentURLSpan?.__properties?.region
  if (r == null || r === '') return false
  const s = String(r).trim().toLowerCase()
  return s === 'sgp' || s.startsWith('sgp-')
}

/**
 * 国内/海外：默认国内（SHA）；域名里带 sgp 则为 SGP。
 * SSR 无 Host 或 Host 不含 sgp 时，再用 BatSpan 兜底。
 */
export function getRegion(req) {
  let hostname = ''
  if (typeof window !== 'undefined' && window.location) {
    hostname = window.location.origin
  } else if (req?.headers?.host) {
    hostname = req.headers.host
  }
  // 无 Host：仅服务端可看 Span
  if (!hostname) {
    return typeof window === 'undefined' && isSgpFromBatSpan(req)
      ? regionEnum.SGP
      : regionEnum.SHA
  }
  const h = String(hostname).toLowerCase()
  if (h.indexOf('sgp') > -1) return regionEnum.SGP
  // 有 Host 但为内网 IP（如 kube-probe）：服务端用 Span 判 SGP
  if (typeof window === 'undefined' && isSgpFromBatSpan(req)) return regionEnum.SGP
  return regionEnum.SHA
}

/** 仅客户端有效；SSR 判断请用 getRegion(req) */
export const region = getRegion()
