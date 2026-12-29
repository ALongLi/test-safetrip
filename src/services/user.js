import { request } from '@/config/request'
import {BackAppEnum} from '@/config/enum'
// 获取用户信息
export async function getUser(ctx) {
  return request(
    {
      url: 'auth/user-info',
      method: 'GET',
      type:BackAppEnum.RISKAUTO
    },
    ctx
  )
}
// tickectToCasCookie 实现逻辑
export async function getCasCookie(param, ctx) {
  return request(
    {
      url: '',
      method: 'GET',
      param,
    },
    ctx
  )
}
