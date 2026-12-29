import { request,requestBlob,requestUpload } from '@/config/request'
import { BackAppEnum } from '@/config/enum'

export async function createEventConfig(param) {
  return request({
    url: 'eventconfig/create',
    method: 'POST',
    param,
    type: BackAppEnum.EVENTCONFIG,
  })
}
// 获取事件配置列表
export async function getEventConfigList(param) {
  return request({
    url: 'eventconfig/eventconfiglist',
    method: 'POST',
    param,
    type: BackAppEnum.EVENTCONFIG,
  })
}

//删除事件配置
export async function deleteConfig(param) {
  return request({
    url: 'eventconfig/delete',
    method: 'POST',
    param,
    type: BackAppEnum.EVENTCONFIG,
  })
}

//获取所有枚举
export async function getAllEnum(param) {
  return request({
    url: 'eventconfig/getEnum',
    method: 'GET',
    param,
    type: BackAppEnum.EVENTCONFIG,
  })
}

/** 获取当前用户有权限的事件枚举 */
export async function getAuthEnum(param) {
  return request({
    url: 'eventconfig/getAuthEnum',
    method: 'GET',
    param,
    type: BackAppEnum.EVENTCONFIG,
    showMsg: true,
  })
}

//上线/下线
export async function handleEventConfigEnable(param) {
  return request({
    url: 'eventconfig/enable',
    method: 'POST',
    param,
    type: BackAppEnum.EVENTCONFIG,
  })
}

//发布
export async function handleEventConfigGray(param) {
  return request({
    url: 'eventconfig/grayscale',
    method: 'POST',
    param,
    type: BackAppEnum.EVENTCONFIG,
  })
}

//回退
export async function handleEventConfigBack(param) {
  return request({
    url: 'eventconfig/grayscale/revert',
    method: 'GET',
    param,
    type: BackAppEnum.EVENTCONFIG,
  })
}

//获取租户列表
export async function getTenant(param) {
  return request({
    url: 'eventconfig/getProdTenant',
    method: 'GET',
    param,
    type: BackAppEnum.EVENTCONFIG,
  })
}

//获取租户下生产启用的CP点
export async function getCpList(param) {
  return request({
    url: 'eventconfig/getProdCpPoint',
    method: 'GET',
    param,
    type: BackAppEnum.EVENTCONFIG,
  })
}

//获取原始CP点
export async function getOriginCpList() {
  return request({
    url: 'eventconfig/getOriginCpPoint',
    method: 'GET',
    type: BackAppEnum.EVENTCONFIG,
  })
}

//获取酒店/信安下的Cp点
export async function getServiceCodeEnum(param){
  return request({
    url: 'eventconfig/getProdServiceCode',
    method: 'GET',
    param,
    type: BackAppEnum.EVENTCONFIG,
  })
}

//获取事件配置详情 
export async function getDetail(param) {
  return request({
    url: 'eventconfig/detail',
    method: 'GET',
    param,
    type: BackAppEnum.EVENTCONFIG,
  })
}

//更新事件配置详情
export async function updateEventConfig(param) {
  return request({
    url: 'eventconfig/update',
    method: 'POST',
    param,
    type: BackAppEnum.EVENTCONFIG,
  })
}

//查询事件配置历史版本列表
export async function getHistoryVersion(param) {
  return request({
    url: 'eventconfig/queryVersionList',
    method: 'GET',
    param,
    type: BackAppEnum.EVENTCONFIG,
  })
}
export async function getServiceOwner(param) {
  return request({
    url: 'eventconfig/getServiceContractOwner',
    method: 'GET',
    param,
    type: BackAppEnum.EVENTCONFIG,
  })
}
export async function effectiveReleaseRate(param) {
  return request({
    url: 'eventconfig/effectiveReleaseRate',
    method: 'GET',
    param,
    type: BackAppEnum.EVENTCONFIG,
  })
}
export async function eventConfigExport(param) {
  return requestBlob({
    url: `eventconfig/export`,
    method: 'GET',
    param,
    type: BackAppEnum.EVENTCONFIG,
  })
}
export async function eventConfigImport (eventName,file) {
  return requestUpload({
    url: eventName?`eventconfig/import?eventName=${eventName}`:`eventconfig/import`,
    method: 'POST',
    param:file,
    type: BackAppEnum.EVENTCONFIG,
  })
}

/** 获得业务线枚举，body 为 string[] */
export async function getBizLineList(param) {
  return request({
    url: 'eventconfig/bizLines',
    method: 'GET',
    param,
    type: BackAppEnum.EVENTCONFIG,
    showMsg: true,
  })
}

/** 新增业务线并同步 IAM 数据规则 */
export async function createBizLine(param) {
  return request({
    url: 'eventconfig/bizLine',
    method: 'POST',
    param,
    type: BackAppEnum.EVENTCONFIG,
    showMsg: true,
  })
}


