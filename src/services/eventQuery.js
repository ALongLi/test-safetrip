import { request } from '@/config/request'
import { BackAppEnum } from '@/config/enum'
// tracelog查询
export async function queryTraceLog(param) {
  return request({
    url: `eventquery/tracelog?eventId=${param.eventId}&eventReceiveTime=${param.eventReceiveTime}&tenantId=${param.tenantId}`,
    method: 'POST',
    type: BackAppEnum.EVENTCONFIG,
  })
}

// 获得服务契约列表
export async function queryList(param) {
  return request({
    url: 'event/list',
    method: 'POST',
    type: BackAppEnum.EVENTLANDING,
    param,
  })
}
// 获得事件详情
export async function queryEventDetail(param) {
  return request({
    url: 'event/eventdetail',
    method: 'POST',
    type: BackAppEnum.EVENTLANDING,
    param,
    showMsg:true
  })
}


// 获取事件分发策略
export async function getEnabledDispatchStrategies(param) {
  return request({
    url: 'event/getEnabledDispatchStrategies',
    method: 'GET',
    type: BackAppEnum.EVENTLANDING,
    param,
  })
}