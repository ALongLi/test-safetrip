import { request } from '@/config/request'
import { BackAppEnum } from '@/config/enum'

export async function list(param) {
  return request({
    url: 'openApi/contract/queryList',
    method: 'POST',
    param,
    type: BackAppEnum.NSECONFIG,
  })
}
export async function queryFieldList(epNo) {
  return request({
    url: `openApi/contract/queryFieldList/${epNo}`,
    method: 'GET',
    type: BackAppEnum.NSECONFIG,
  })
}
export async function detail(epNo) {
  return request({
    url: `openApi/contract/detail/${epNo}`,
    method: 'GET',
    type: BackAppEnum.NSECONFIG,
  })
}
export async function getEventPoints() {
  return request({
    url: `openApi/getEventPoints`,
    method: 'GET',
    type: BackAppEnum.NSECONFIG,
  })
}
export async function getSceneDetail(configNo) {
  return request({
    url: `openApi/bizContract/detail/${configNo}`,
    method: 'GET',
    type: BackAppEnum.NSECONFIG,
  })
}
export async function  getAllScene(epNo) {
  return request({
    url: `openApi/bizContract/queryList/${epNo}`,
    method: 'GET',
    type: BackAppEnum.NSECONFIG,
  })
}

export async function queryValidatorList(param) {
  return request({
    url: 'openApi/validator/queryPageList',
    method: 'POST',
    param: { pageNo: 1, pageSize: 1000, ...param },
    type: BackAppEnum.NSECONFIG,
  })
}
