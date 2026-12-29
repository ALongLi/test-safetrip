import { request } from '@/config/request'
import { BackAppEnum } from '@/config/enum'

// POST v2/token-config/query —— 分页查询 Token 配置
export async function queryTokenConfig(param) {
  return request({
    url: 'v2/token-config/query',
    method: 'POST',
    param,
    type: BackAppEnum.WEBPORTAL,
  })
}

// POST v2/token-config/save —— 保存（新建仅传 { token }，编辑传 { id, token }）
export async function saveTokenConfig(param) {
  return request({
    url: 'v2/token-config/save',
    method: 'POST',
    param,
    type: BackAppEnum.WEBPORTAL,
    showMsg: true,
  })
}

// GET v2/token-config/enable/{id} —— 启用
export async function enableTokenConfig(id) {
  return request({
    url: `v2/token-config/enable/${id}`,
    method: 'GET',
    type: BackAppEnum.WEBPORTAL,
    showMsg: true,
  })
}

// GET v2/token-config/offline/{id} —— 下线（停用）
export async function offlineTokenConfig(id) {
  return request({
    url: `v2/token-config/offline/${id}`,
    method: 'GET',
    type: BackAppEnum.WEBPORTAL,
    showMsg: true,
  })
}

// POST v2/token-config/delete/{id} —— 删除
export async function deleteTokenConfig(id) {
  return request({
    url: `v2/token-config/delete/${id}`,
    method: 'POST',
    type: BackAppEnum.WEBPORTAL,
    showMsg: true,
  })
}
