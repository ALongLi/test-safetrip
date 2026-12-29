import { request } from '@/config/request'
import { BackAppEnum } from '@/config/enum'

export async function getGraphData(param) {
  return request({
    url: 'event-monitor/graph/data',
    method: 'POST',
    type: BackAppEnum.MONITORCONFIG,
    param,
  })
}

export async function getDefInfo(param) {
  return request({
    url: 'event-monitor/definition/getBasicInfo',
    method: 'GET',
    type: BackAppEnum.MONITORCONFIG,
    param,
  })
}

export async function getGraphSample(param) {
  return request({
    url: 'event-monitor/graph/sample',
    method: 'POST',
    type: BackAppEnum.MONITORCONFIG,
    param,
  })
}

const BIZ_MONITOR_PREFIX = 'safetrip-monitor/definition'

/** 业务监控定义列表（分页） */
export async function getBizMonitorList(param) {
  return request({
    url: `${BIZ_MONITOR_PREFIX}/list`,
    method: 'POST',
    type: BackAppEnum.MONITORCONFIG,
    showMsg: true,
    param,
  })
}

/** 批量删除（单条也走 ids） */
export async function deleteBizMonitor(param) {
  return request({
    url: `${BIZ_MONITOR_PREFIX}/delete`,
    method: 'POST',
    type: BackAppEnum.MONITORCONFIG,
    showMsg: true,
    param,
  })
}

/** 批量启用 */
export async function enableBizMonitor(param) {
  return request({
    url: `${BIZ_MONITOR_PREFIX}/enable`,
    method: 'POST',
    type: BackAppEnum.MONITORCONFIG,
    showMsg: true,
    param,
  })
}

/** 批量禁用 */
export async function disableBizMonitor(param) {
  return request({
    url: `${BIZ_MONITOR_PREFIX}/disable`,
    method: 'POST',
    type: BackAppEnum.MONITORCONFIG,
    showMsg: true,
    param,
  })
}

/** 业务监控详情 */
export async function getBizMonitorDetail(param) {
  return request({
    url: `${BIZ_MONITOR_PREFIX}/detail`,
    method: 'GET',
    type: BackAppEnum.MONITORCONFIG,
    showMsg: true,
    param,
  })
}

/** 保存业务监控（新增/更新） */
export async function saveBizMonitor(param) {
  return request({
    url: `${BIZ_MONITOR_PREFIX}/save`,
    method: 'POST',
    type: BackAppEnum.MONITORCONFIG,
    showMsg: true,
    param,
  })
}

/** 业务监控枚举（告警条件/等级/频率/群等） */
export async function getBizMonitorEnums(param) {
  return request({
    url: 'biz-monitor/common/getSafeTripAllBizMonitorEnums',
    method: 'GET',
    type: BackAppEnum.MONITORCONFIG,
    showMsg: true,
    param,
  })
}

/** 飞书群列表（unifiedconfig / 飞书群配置管理） */
export async function queryFeiShuGroupList(param) {
  return request({
    url: 'feiShuGroupConfig/queryAll',
    method: 'POST',
    type: BackAppEnum.EVENTCONFIG,
    showMsg: true,
    param,
  })
}

/** 员工信息搜索（与抄送人一致）GET /auth/query-emp-info?account= */
export async function queryEmpInfo(account) {
  return request({
    url: 'auth/query-emp-info',
    method: 'GET',
    param: { account },
    type: BackAppEnum.NSECONFIG,
  })
}

/** 保存飞书群聊（新增/更新）body: { id?, groupId, groupName } */
export async function createFeiShuGroup(param) {
  return request({
    url: 'feiShuGroupConfig/save',
    method: 'POST',
    type: BackAppEnum.EVENTCONFIG,
    showMsg: true,
    param,
  })
}

/** 删除飞书群聊 body: { ids: string[] } */
export async function deleteFeiShuGroup(param) {
  return request({
    url: 'feiShuGroupConfig/delete',
    method: 'POST',
    type: BackAppEnum.EVENTCONFIG,
    showMsg: true,
    param,
  })
}

export async function getBwHisList(param) {
  return request({
    url: 'bw-list/getHistory',
    method: 'POST',
    type: BackAppEnum.RISKAUTO,
    showMsg: true,
    param,
  })
}

export async function disableBwlist(param) {
  return request({
    url: 'bw-list/disable',
    method: 'POST',
    type: BackAppEnum.RISKAUTO,
    showMsg: true,
    param,
  })
}

export async function getScenes(param) {
  return request({
    url: 'bw-list/getScenes',
    method: 'POST',
    type: BackAppEnum.RISKAUTO,
    param,
  })
}

export async function getBWListCorp(param) {
  return request({
    url: 'bw-list/getBWListCorp',
    method: 'GET',
    type: BackAppEnum.RISKAUTO,
    param,
  })
}

export async function getLibs(param) {
  return request({
    url: 'bw-list/getLibs',
    method: 'POST',
    type: BackAppEnum.RISKAUTO,
    param,
  })
}

export async function getDimensions(listNos) {
  return request({
    url: 'bw-list/getDimensions',
    method: 'GET',
    type: BackAppEnum.RISKAUTO,
    param: { listNos },
  })
}
