import { request } from '@/config/request'
import { BackAppEnum } from '@/config/enum'
// 获取配置信息
export async function getAvailableEpNo(param) {
  return request({
    url: 'event-point/available',
    method: 'GET',
    type: BackAppEnum.RISKAUTO,
    param,
  })
}

export async function getAllEpNo(param) {
  return request({
    url: 'event-point/all',
    method: 'GET',
    type: BackAppEnum.RISKAUTO,
    param,
  })
}
