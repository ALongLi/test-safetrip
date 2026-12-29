import { isServer } from '@/util'
import { BackAppEnum } from '@/config/enum'
import { regionEnum, getRegion } from '@/util/env'
//风险自助排查用到的接口地址

let fatEnv = ''
try {
  if (!isServer) {
    const href = window.location.href
    //const href='window'
    const fat = href.match(/\w+.(\w+)\.qa\.nt\.ctripcorp\.com/)
    if (fat && fat.length > 1) {
      fatEnv = fat[1]
    }
  }
} catch (e) {
  console.warn(e)
}

const riskAutoUrlSgp = {
  dev: `http://backend.infocentral.safetrip.fat78.qa.nt.ctripcorp.com`,
  fat: `http://backend.infocentral.safetrip.fat78.qa.nt.ctripcorp.com`,
  uat: `http://backend.infocentral.safetrip.${fatEnv || 'fat254'}.qa.nt.ctripcorp.com`,
  pro: 'http://backend.infocentral.safetrip.risk.sgp.tripws.com',
}
const riskAutoUrlSha = {
  dev: `http://backend.infocentral.safetrip.fat78.qa.nt.ctripcorp.com`,
  fat: `http://backend.infocentral.safetrip.${fatEnv}.qa.nt.ctripcorp.com`,
  uat: `http://backend.infocentral.safetrip.${fatEnv}.qa.nt.ctripcorp.com`,
  pro: `http://backend.infocentral.safetrip.risk.ctripcorp.com`,
}
//门户站点用到的接口地址
const webPortalUrl = {
  dev: `http://backend.campaign.safetrip.fat1305.qa.nt.ctripcorp.com`,
  fat: `http://backend.campaign.safetrip.${fatEnv}.qa.nt.ctripcorp.com`,
  uat: `http://backend.campaign.safetrip.${fatEnv}.qa.nt.ctripcorp.com`,
  pro: `http://safetrip-ws.risk.ctripcorp.com`,
}

//生产环境需要调测试环境的接口走这个
const  fwsWebPortalUrl = {
  dev: `http://backend.campaign.safetrip.fat78.qa.nt.ctripcorp.com`,
  fat: `http://backend.campaign.safetrip.${fatEnv}.qa.nt.ctripcorp.com`,
  uat: `http://backend.campaign.safetrip.${fatEnv}.qa.nt.ctripcorp.com`,
  pro: `http://backend.campaign.safetrip.fws.qa.nt.ctripcorp.com`,
}
//事件配置用到的接口地址
const eventConfigUrl = {
  dev: `http://unifiedconfig.fat78.qa.nt.ctripcorp.com`,
  fat: `http://unifiedconfig.${fatEnv}.qa.nt.ctripcorp.com`,
  uat: `http://unifiedconfig.${fatEnv}.qa.nt.ctripcorp.com`,
  pro: `http://unifiedconfig.risk.ctripcorp.com`,
}
//事件落地用到的接口地址
const eventLandingUrl = {
  dev: `http://safetripeventlanding.fat78.qa.nt.ctripcorp.com`,
  fat: `http://safetripeventlanding.${fatEnv}.qa.nt.ctripcorp.com`,
  uat: `http://safetripeventlanding.${fatEnv}.qa.nt.ctripcorp.com`,
  pro: `http://safetripeventlanding.risk.ctripcorp.com`,
}

//调用nse相关接口用到的服务地址
const nseconfigUrl = {
  dev: `http://nseconfig.backend.fat1305.qa.nt.ctripcorp.com`,
  fat: `http://nseconfig.backend.${fatEnv}.qa.nt.ctripcorp.com`,
  uat: `http://nseconfig.backend.${fatEnv}.qa.nt.ctripcorp.com`,
  pro: `http://nseconfig.backend.risk.ctripcorp.com`,
}

//调用nse相关接口用到的服务地址
const monitoConfigUrl = {
  dev: `http://rsk.monitor.fat78.qa.nt.ctripcorp.com`,
  fat: `http://rsk.monitor.${fatEnv}.qa.nt.ctripcorp.com`,
  uat: `http://nseconfig.backend.${fatEnv}.qa.nt.ctripcorp.com`,
  pro: `http://job.biz-monitor.risk.ctripcorp.com`,
}

//名单对外服务-实时宽表
const wideTableUrl = {
  dev: `http://rsk.wide.table.safetrip.fat78.qa.nt.ctripcorp.com`,
  fat: `http://rsk.wide.table.safetrip.${fatEnv || 'fat78'}.qa.nt.ctripcorp.com`,
  uat: `http://rsk.wide.table.safetrip.${fatEnv || 'fat78'}.qa.nt.ctripcorp.com`,
  pro: `http://rsk.wide.table.safetrip.risk.ctripcorp.com`,
}

//图配置/图分析用到的接口地址
const graphAdminUrl = {
  dev: `http://rsk.graph.admin.fat78.qa.nt.ctripcorp.com`,
  fat: `http://rsk.graph.admin.${fatEnv || 'fat78'}.qa.nt.ctripcorp.com`,
  uat: `http://rsk.graph.admin.${fatEnv || 'fat78'}.qa.nt.ctripcorp.com`,
  pro: `http://rsk.graph.admin.risk.ctripcorp.com`,
}

export const getLoginUrl = (env, backurl) => {
  const loginUrl = {
    dev: `https://cas.fat358.qa.nt.ctripcorp.com/caso/login.html`,
    fat: 'https://cas.fat358.qa.nt.ctripcorp.com/caso/login.html',
    uat: 'https://cas.uat.qa.nt.ctripcorp.com/caso/login.html',
    pro: 'https://cas.ctripcorp.com/caso/login.html',
  }
  return `${loginUrl[env]}?service=${backurl}`
}

export const nseSite = {
  dev: 'http://nse.fat78.qa.nt.ctripcorp.com',
  fat: 'http://nse.fat78.qa.nt.ctripcorp.com',
  uat: 'http://nse.fat78.qa.nt.ctripcorp.com',
  pro: 'http://nse.risk.ctripcorp.com',
}
export const iamSite = {
  dev: 'https://iam.fws.qa.nt.ctripcorp.com',
  fat: 'https://iam.fws.qa.nt.ctripcorp.com',
  uat: 'https://iam.fws.qa.nt.ctripcorp.com',
  pro: 'https://iam.basebiz.ctripcorp.com',
}

export const getFetchUrl = (env, url = '', type, req) => {
  if (url.indexOf('http') > -1) {
    //带了http的直接返回
    return url
  }
  if (type == BackAppEnum.RISKAUTO) {
    const riskAutoUrl = getRegion(req) === regionEnum.SGP ? riskAutoUrlSgp : riskAutoUrlSha
    return `${riskAutoUrl[env]}/${url}`
  } else if (type == BackAppEnum.WEBPORTAL) {
    return `${webPortalUrl[env]}/${url}`
  } else if (type == BackAppEnum.FWSWEBPORTAL) {
    return `${fwsWebPortalUrl[env]}/${url}`
  } else if (type == BackAppEnum.EVENTCONFIG) {
    //风险自动评审用到的接口
    return `${eventConfigUrl[env]}/${url}`
  } else if (type == BackAppEnum.NSECONFIG) {
    //风险自动评审用到的接口
    return `${nseconfigUrl[env]}/${url}`
  } else if (type == BackAppEnum.MONITORCONFIG) {
    //风险自动评审用到的接口
    return `${monitoConfigUrl[env]}/${url}`
  } else if (type == BackAppEnum.EVENTLANDING) {
    return `${eventLandingUrl[env]}/${url}`
  } else if (type == BackAppEnum.WIDETABLE) {
    return `${wideTableUrl[env]}/${url}`
  } else if (type == BackAppEnum.GRAPHADMIN) {
    //图配置/图分析接口
    return `${graphAdminUrl[env]}/${url}`
  }
}

//前端的国内、外地址
export const getFrontUrl = (env, url, targetRegion) => {
  let domain = {
    dev: targetRegion == regionEnum.SGP ? 'http://test.fws.sgp.qa.nt.ctripcorp.com:8080' : 'http://test.fws.qa.nt.ctripcorp.com:8080',
    fat: targetRegion == regionEnum.SGP ? 'http://demand.sgp.fat78.qa.nt.ctripcorp.com' : 'http://demand.fat1305.qa.nt.ctripcorp.com',
    uat: 'http://demand.fat1305.qa.nt.ctripcorp.com',
    pro: targetRegion == regionEnum.SGP ? 'http://safetrip.risk.sgp.tripws.com' : 'http://safetrip.risk.ctripcorp.com'
  }

  return `${domain[env]}${url}`
}
