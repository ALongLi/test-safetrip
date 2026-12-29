import { request, requestBlob } from '@/config/request'
import { BackAppEnum } from '@/config/enum'

export async function list(param) {
  return request({
    url: 'accessContract/accesscontractlist',
    method: 'POST',
    param,
    type: BackAppEnum.EVENTCONFIG,
  })
}

export async function update(param) {
  return request({
    url: 'accessContract/update',
    method: 'POST',
    type: BackAppEnum.EVENTCONFIG,
    param,
  })
}

export async function detail(param) {
  return request({
    url: 'accessContract/contractdetail',
    method: 'GET',
    type: BackAppEnum.EVENTCONFIG,
    param,
    showMsg: true,
  })
}

export async function queryVersionList(param) {
  return request({
    url: 'accessContract/queryVersionList',
    method: 'GET',
    type: BackAppEnum.EVENTCONFIG,
    param,
  })
}
export async function queryServiceList(param) {
  return request({
    url: 'accessContract/queryServiceVersionList',
    method: 'POST',
    type: BackAppEnum.EVENTCONFIG,
    param,
  })
}
export async function revert(param) {
  return request({
    url: 'accessContract/revert',
    method: 'GET',
    type: BackAppEnum.EVENTCONFIG,
    param,
  })
}
export async function queryDiff(param) {
  return request({
    url: 'accessContract/queryVersionDiff',
    method: 'GET',
    type: BackAppEnum.EVENTCONFIG,
    param,
  })
}

export async function del(param) {
  return request({
    url: 'accessContract/delete',
    method: 'GET',
    type: BackAppEnum.EVENTCONFIG,
    param,
  })
}

export async function contractList(param) {
  return request({
    url: 'accessContract/contractservice/list',
    method: 'POST',
    type: BackAppEnum.EVENTCONFIG,
    param,
  })
}
export async function contractEdit(param) {
  return request({
    url: 'accessContract/contractservice/edit',
    method: 'POST',
    type: BackAppEnum.EVENTCONFIG,
    param,
  })
}
export async function contractDetail(param) {
  return request({
    url: 'accessContract/contractservice/detail',
    method: 'POST',
    type: BackAppEnum.EVENTCONFIG,
    param,
    showMsg: true
  })
}

export function autoMapping(param) {
  return request({
    url: 'accessContract/contractservice/autoMapping',
    method: 'POST',
    showMsg: true,
    type: BackAppEnum.EVENTCONFIG,
    param,
  })
}

export async function enumlists(param) {
  return request({
    url: 'accessContract/contractservice/enumlists',
    method: 'GET',
    type: BackAppEnum.EVENTCONFIG,
    param,
  })
}
export async function enummappinglist(param) {
  return request({
    url: 'accessContract/contractservice/enummappinglist',
    method: 'GET',
    type: BackAppEnum.EVENTCONFIG,
    param,
  })
}
export async function funlist(param) {
  return request({
    url: 'accessContract/contractservice/funlist',
    method: 'GET',
    type: BackAppEnum.EVENTCONFIG,
    param,
  })
}

export async function importServiceContract(param) {
  return request({
    url: 'accessContract/importservicecontract',
    method: 'POST',
    type: BackAppEnum.EVENTCONFIG,
    param,
  })
}

export async function updatedecision(param) {
  return request({
    url: 'accessContract/contractservice/updatedecision',
    method: 'POST',
    type: BackAppEnum.EVENTCONFIG,
    param,
  })
}
export async function updatedetail(param) {
  return request({
    url: 'accessContract/contractservice/updatedetail',
    method: 'POST',
    type: BackAppEnum.EVENTCONFIG,
    param,
  })
}

export async function copyContractService(param) {
  return request({
    url: 'accessContract/contractservice/copy',
    method: 'POST',
    type: BackAppEnum.EVENTCONFIG,
    param,
  })
}
