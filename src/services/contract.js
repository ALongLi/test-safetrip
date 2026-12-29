import { request } from '@/config/request'
import { BackAppEnum } from '@/config/enum'

export async function list(param) {
  return request({
    url: 'serviceContract/list',
    method: 'POST',
    param,
    type: BackAppEnum.EVENTCONFIG,
  })
}

export async function getEnum(param) {
  return request({
    url: 'serviceContract/getEnum',
    method: 'GET',
    param,
    type: BackAppEnum.EVENTCONFIG,
  })
}
export async function enable(param) {
  return request({
    url: 'serviceContract/enable',
    method: 'POST',
    param,
    type: BackAppEnum.EVENTCONFIG,
  })
}
export async function del(param) {
  return request({
    url: 'serviceContract/delete',
    method: 'POST',
    param,
    type: BackAppEnum.EVENTCONFIG,
  })
}
export async function getProdTenant() {
  return request({
    url: 'serviceContract/getProdTenant',
    method: 'GET',
    type: BackAppEnum.EVENTCONFIG,
  })
}
export async function getProdCpPoint(param) {
  return request({
    url: 'serviceContract/getProdCpPoint',
    method: 'GET',
    type: BackAppEnum.EVENTCONFIG,
    param
  })
}
export async function update(param) {
  return request({
    url: 'serviceContract/update',
    method: 'POST',
    type: BackAppEnum.EVENTCONFIG,
    param
  })
}

export async function detail(param) {
  return request({
    url: 'serviceContract/detail',
    method: 'POST',
    type: BackAppEnum.EVENTCONFIG,
    param
  })
}

export async function queryVersionList(param) {
  return request({
    url: 'serviceContract/queryVersionList',
    method: 'GET',
    type: BackAppEnum.EVENTCONFIG,
    param
  })
}
export async function revert(param) {
  return request({
    url: 'serviceContract/revert',
    method: 'GET',
    type: BackAppEnum.EVENTCONFIG,
    param
  })
}
export async function queryDiff(param) {
  return request({
    url: 'serviceContract/queryVersionDiff',
    method: 'POST',
    type: BackAppEnum.EVENTCONFIG,
    param
  })
}
export async function syncServiceContract(param) {
  return request({
    url: 'serviceContract/syncServiceContract',
    method: 'GET',
    type: BackAppEnum.EVENTCONFIG,
    param
  })
}
export async function getContractOwner(param) {
  return request({
    url: 'serviceContract/addServiceContractOwner',
    method: 'GET',
    type: BackAppEnum.EVENTCONFIG,
    param
  })
}
export async function getProdRequestNo(param) {
  return request({
    url: 'serviceContract/getProdRequestNo',
    method: 'GET',
    type: BackAppEnum.EVENTCONFIG,
    param
  })
}
export async function syncRiskLabelContract(param) {
  return request({
    url: 'serviceContract/getRiskLabelContract',
    method: 'GET',
    type: BackAppEnum.EVENTCONFIG,
    param
  })
}




