import { request } from '@/config/request'
import { BackAppEnum } from '@/config/enum'

// 获取事件分发策略列表
export async function getEventDispatchList(param) {
  return request({
    url: 'policy/list',
    method: 'POST',
    param,
    type: BackAppEnum.EVENTLANDING,
  })
}

// 更新事件分发策略
export async function updateEventDispatch(param) {
  return request({
    url: 'policy/update',
    method: 'POST',
    param,
    type: BackAppEnum.EVENTLANDING,
  })
}

// 获取事件分发策略详情
export async function getEventDispatchDetail(param) {
  return request({
    url: 'policy/detail',
    method: 'POST',
    param,
    type: BackAppEnum.EVENTLANDING,
  })
}