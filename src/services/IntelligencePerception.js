import { request } from '@/config/request'
import { BackAppEnum } from '@/config/enum'

// 获取所有枚举 getEnums
export async function getEnums() {
  return request({
    url: 'riskInformation/enums',
    method: 'GET',
    type: BackAppEnum.RISKAUTO
  })
}


// 风险情报管理列表
// 应后端要求：page 和 size拼接放url里
export async function getListData(param) {
  const newParam = { ...param }
  delete newParam.page
  delete newParam.size
  return request({
    url: `riskInformation/query?page=${param.page}&size=${param.size}`,
    method: 'POST',
    param: newParam,
    type: BackAppEnum.RISKAUTO
  })
}


// 快捷评估--情报处理，逐一属性处理
export async function changeFieldStatus(param) {
  return request({
    url: 'riskInformation/process/field/value',
    method: 'POST',
    param,
    type: BackAppEnum.RISKAUTO
  })
}
//情报处理--含批量处理   --无需处理中使用
export async function batchInfoProcess(param) {
  return request({
    url: 'riskInformation/process',
    method: 'POST',
    param,
    type: BackAppEnum.RISKAUTO
  })
}

//情报处理--处理完毕
export async function batchProcessComplete(param) {
  return request({
    url: 'riskInformation/process/complete',
    method: 'POST',
    param,
    type: BackAppEnum.RISKAUTO
  })
}

// 情报处理 -- 分析说明、处置结论、关联信息
export async function intelligenceProcess(param) {
  let url = `riskInformation/process/${param?.infoClass}`
  delete param?.infoClass
  return request({
    url,
    method: 'POST',
    param,
    type: BackAppEnum.RISKAUTO
  })
}

//情报分配
export async function batchDistribute(param) {
  return request({
    url: 'riskInformation/distribute',
    method: 'POST',
    param,
    type: BackAppEnum.RISKAUTO
  })
}

//情报 getDetail
export async function getDetail(param) {
  return request({
    url: 'riskInformation/detail',
    method: 'GET',
    param,
    type: BackAppEnum.RISKAUTO
  })
}

//获取情报处理日志
export async function queryLog(param) {
  return request({
    url: 'riskInformation/log',
    method: 'GET',
    param,
    type: BackAppEnum.RISKAUTO
  })
}

//保存到样本库
export async function saveToSampleLib(param) {
  return request({
    url: 'riskInformation/sampleLib/save',
    method: 'POST',
    param,
    type: BackAppEnum.RISKAUTO
  })
}

//生成样本编号
export async function getBatchId(param) {
  return request({
    url: 'riskInformation/sampleLib/genBatchId',
    method: 'GET',
    param,
    type: BackAppEnum.RISKAUTO
  })
}

//获取TP群下拉列表 getTripPalGroupList
export async function getTripPalGroupList() {
  return request({
    url: 'riskInformation/queryTripPalGroupList',
    method: 'GET',
    type: BackAppEnum.RISKAUTO
  })
}

//协查--发送TP消息通知
export async function sendNotify(param) {
  return request({
    url: 'riskInformation/process/sendXcNotify',
    method: 'POST',
    param,
    type: BackAppEnum.RISKAUTO
  })
}

//协查--IQ协查
export async function iqAssistRecord(param) {
  return request({
    url: 'riskInformation/process/iqxcRecord',
    method: 'POST',
    param,
    type: BackAppEnum.RISKAUTO
  })
}

//关注 
export async function followIntelligence(no) {
  return request({
    url: `riskInformation/follow?no=${no}`,
    method: 'POST',
    type: BackAppEnum.RISKAUTO
  })
}
//取关
export async function unfollowIntelligence(no) {
  return request({
    url: `riskInformation/unfollow?no=${no}`,
    method: 'POST',
    type: BackAppEnum.RISKAUTO
  })
}

//情报分配列表
export async function getDistributeListData(param) {
  return request({
    url: 'riskInformation/distributeConfig/query',
    method: 'POST',
    param,
    type: BackAppEnum.RISKAUTO
  })
}

//情报分配--保存
export async function saveDistributeConfig(param) {
  return request({
    url: 'riskInformation/distributeConfig/save',
    method: 'POST',
    param,
    type: BackAppEnum.RISKAUTO
  })
}

//情报分配--删除
export async function deleteDistributeConfig(param) {
  return request({
    url: `riskInformation/distributeConfig/delete?id=${param}`,
    method: 'POST',
    param,
    type: BackAppEnum.RISKAUTO
  })
}