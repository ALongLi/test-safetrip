/**
 * SGP 策略集中配置（业务上对应两处逻辑）：
 * 1）BasicLayout：非白名单 path 重定向 SHA；2）request：非 RISKAUTO 不发后端。
 */
import { BackAppEnum } from '@/config/enum'
import { regionEnum, getRegion } from '@/util/env'

/** SGP 仅开放：风险情报感知、风险干预自助查询（其余路径重定向国内站） */
export const SGP_PATH_WHITELIST = ['/intelligencePerception', '/risk/auto-query']

function normalizePathname(pathname) {
  const raw = String(pathname || '').split('?')[0]
  return raw === '' ? '/' : raw
}

/** SGP 当前 path 是否在白名单（仅静态资源目录始终放行，避免误伤 chunk） */
export function isSgpPathWhitelisted(pathname) {
  const p = normalizePathname(pathname)
  if (p.startsWith('/static/') || p.startsWith('/_next/')) return true
  return SGP_PATH_WHITELIST.some((prefix) => p === prefix || p.startsWith(prefix + '/'))
}

/** SGP 下是否拦截该请求（不发往非 RISKAUTO 后端）；完整 http(s) url 放行，与 getFetchUrl 一致 */
export function isNonRiskAutoBackendBlockedInSgp(type, req, url = '') {
  if (getRegion(req) !== regionEnum.SGP) return false
  if (type === BackAppEnum.RISKAUTO) return false
  if (url && String(url).indexOf('http') > -1) return false
  if (!type) return false
  return true
}

export function getCrossRegionBlockedResponse() {
  return {
    code: 'REGION_NOT_SUPPORTED',
    message:
      '当前为海外站点，仅开放「风险情报感知」「风险干预自助查询」及配套能力；该请求需使用国内站点。',
    body: null,
  }
}
