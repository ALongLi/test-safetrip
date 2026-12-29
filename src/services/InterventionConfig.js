import { request } from '@/config/request'
import { BackAppEnum } from '@/config/enum'
// 获取配置信息
export async function getConfig(param) {
  return request({
    url: 'intervention-config/get',
    method: 'GET',
    type: BackAppEnum.RISKAUTO,
    param,
  })
}

export async function getHistoryConfig(param) {
  return request({
    url: 'intervention-config/history/get',
    method: 'GET',
    type: BackAppEnum.RISKAUTO,
    param,
  })
}


export async function getConfigList(param) {
  return request({
    url: 'intervention-config/query',
    method: 'GET',
    type: BackAppEnum.RISKAUTO,
    param,
  })
}

export async function getByConfigList(param) {
  return request({
    url: 'intervention-query/index',
    method: 'GET',
    type: BackAppEnum.RISKAUTO,
    param,
    showMsg: true,
  })
}

// 保存配置信息
export async function saveConfig(param) {
  return request({
    url: 'intervention-config/save',
    method: 'POST',
    type: BackAppEnum.RISKAUTO,
    param,
  })
}

// 保存配置信息
export async function testConfig(param) {
  return request({
    url: 'intervention-config/test',
    method: 'POST',
    type: BackAppEnum.RISKAUTO,
    showMsg: true,
    param,
  })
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

export async function queryHistory(param) {
  return request({
    url: 'intervention-config/history/query',
    method: 'GET',
    type: BackAppEnum.RISKAUTO,
    param,
  })
}

export async function enableHistory(param) {
  return request({
    url: 'intervention-config/history/enable',
    method: 'GET',
    type: BackAppEnum.RISKAUTO,
    param,
  })
}