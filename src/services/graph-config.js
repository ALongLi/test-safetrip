/*
 * @Author: binbinyu
 * @Date: 2026-04-21 10:38:22
 * @LastEditors: binbinyu
 * @LastEditTime: 2026-05-06 11:02:11
 * @FilePath: \activityplatform-front\src\services\graph-config.js
 * @Description: 
 * Copyright (c) 2026 by ${git_name_email}, All Rights Reserved. 
 */
import { request, requestBlob } from '@/config/request'
import { BackAppEnum } from '@/config/enum'

// 图配置/图分析服务统一 GET 请求封装
const get = ({ url, param }) =>
  request({
    url,
    method: 'GET',
    type: BackAppEnum.GRAPHADMIN,
    param,
  })

// 图配置/图分析服务统一 POST 请求封装
const post = ({ url, param }) =>
  request({
    url,
    method: 'POST',
    type: BackAppEnum.GRAPHADMIN,
    param,
  })

// 获取介质列表
export function getVertices(param) {
  return get({
    url: 'config/getVertices',
    param,
  })
}

// 获取所有编号列表
export function getAllConfigIds() {
  return get({
    url: 'config/getConfigs',
    param: { site: 'safetrip' },
  })
}

//查询图表数据
export function findChartData(param) {
  return post({
    url: 'model-graph/query',
    param,
  })
}

// 超量节点图数据导出，入参与 model-graph/query 保持一致
export function exportChartData(param) {
  return requestBlob({
    url: 'model-graph/export',
    method: 'POST',
    type: BackAppEnum.GRAPHADMIN,
    param,
  })
}

// 点击边的时候查询数据
export function findPath(param) {
  return post({
    url: 'model-graph/find-path',
    param,
  })
}

// 获取边类型枚举
export function getSelectOptions(param) {
  return get({
    url: 'config/select-options',
    param,
  })
}

