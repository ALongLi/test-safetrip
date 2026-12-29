import { request } from '@/config/request'
import { BackAppEnum } from '@/config/enum'
// 获取分类标签下拉框列表
export async function getItemCache(param) {
  return request({
    url: 'sys-dict/item/cache',
    method: 'GET',
    type: BackAppEnum.RISKAUTO,
    param,
  })
}

// 分页获取字典
export async function getItemQuery(param) {
  return request({
    url: 'sys-dict/item/query',
    method: 'GET',
    type: BackAppEnum.RISKAUTO,
    param,
  })
}

// 保存字典
export async function saveItem(param) {
  return request({
    url: 'sys-dict/item/save',
    type: BackAppEnum.RISKAUTO,
    param,
  })
}

// 删除字典
export async function deleteItem(categoryCode, itemCode) {
  return request({
    url: 'sys-dict/item/delete?categoryCode=' + categoryCode + '&itemCode=' + itemCode,
    method: 'POST',
    type: BackAppEnum.RISKAUTO,
    param: {},
  })
}

// 分页获取字典类型
export async function getCategoryQuery(param) {
  return request({
    url: 'sys-dict/category/query',
    method: 'GET',
    type: BackAppEnum.RISKAUTO,
    param,
  })
}

// 干预范围类型
export async function getRiskType(param) {
  return request({
    url: 'enumeration/risk-result-type',
    method: 'GET',
    type: BackAppEnum.RISKAUTO,
    param,
  })
}

// 干预范围类型
export async function getUnifyRiskType(param) {
  return request({
    url: 'unify-intervention-config/enums',
    method: 'GET',
    type: BackAppEnum.RISKAUTO,
    param,
  })
}


// 操作日志
export async function getLogList(params) {
  const { page, size, ...param } = params
  return request({
    url: 'user-action-log/get?page=' + page + '&size=' + size,
    method: 'POST',
    type: BackAppEnum.RISKAUTO,
    param,
  })
}

// 获取模块枚举
export async function getActionLogModules(param) {
  return request({
    url: 'user-action-log/userActionLog/modules',
    method: 'GET',
    type: BackAppEnum.RISKAUTO,
    param,
  })
}

// 获取模块类型枚举
export async function getActionLogTypes(param) {
  return request({
    url: 'user-action-log/userActionLog/actionTypes',
    method: 'GET',
    type: BackAppEnum.RISKAUTO,
    param,
  })
}
