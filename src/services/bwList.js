import { request, requestBlob, requestUpload } from '@/config/request'
import { BackAppEnum } from '@/config/enum'

export async function inputBwList(param) {
  return request({
    url: 'bw-list/inputBwList',
    method: 'POST',
    type: BackAppEnum.RISKAUTO,
    param,
  })
}
export async function getBwList(param) {
  return request({
    url: 'bw-list/getBwList',
    method: 'POST',
    type: BackAppEnum.RISKAUTO,
    showMsg: true,
    param,
  })
}

/**
 * 名单批量（聚合）查询：POST /bw-list/batchGetBwList
 * 一次查询多个名单库，结果合并成一个列表返回
 * @param {Object} param - { corp, page, size, queries: [{ listNo, param? }] }
 */
export async function batchGetBwList(param) {
  return request({
    url: 'bw-list/batchGetBwList',
    method: 'POST',
    type: BackAppEnum.RISKAUTO,
    showMsg: true,
    param,
  })
}

export async function getBwHisList(param) {
  return request({
    url: 'bw-list/getHistory',
    method: 'POST',
    type: BackAppEnum.RISKAUTO,
    showMsg: true,
    param,
  })
}

export async function disableBwlist(param) {
  return request({
    url: 'bw-list/disable',
    method: 'POST',
    type: BackAppEnum.RISKAUTO,
    showMsg: true,
    param,
  })
}

export async function getScenes(param) {
  return request({
    url: 'bw-list/getScenes',
    method: 'POST',
    type: BackAppEnum.RISKAUTO,
    param,
  })
}

export async function getCorps(param) {
  return request({
    url: 'bw-list/getAllCorps',
    method: 'GET',
    type: BackAppEnum.RISKAUTO,
    param,
  })
}

export async function getBWListCorp(param) {
  return request({
    url: 'bw-list/getBWListCorp',
    method: 'GET',
    type: BackAppEnum.RISKAUTO,
    param,
  })
}

export async function getLibs(param) {
  return request({
    url: 'bw-list/getLibs',
    method: 'POST',
    type: BackAppEnum.RISKAUTO,
    param,
  })
}

export async function getDimensions(listNos) {
  return request({
    url: 'bw-list/getDimensions',
    method: 'GET',
    type: BackAppEnum.RISKAUTO,
    param: { listNos },
  })
}

/**
 * 获取所有宽表（标签库表列表），用于标签库下拉与入参/出参
 * POST /safeTrip/widetable/getAllTables，返回 body 为表数组，每项含 id、name、inputParams、outputParams 等
 */
export async function getAllWideTables(param = {}) {
  return request({
    url: 'safeTrip/widetable/getAllTables',
    method: 'POST',
    type: BackAppEnum.WIDETABLE,
    param,
  })
}

/**
 * 根据站点+标签库获取实时宽表入参、出参（用于动态生成查询条件与表格列）
 * 使用名单对外服务实时宽表后端；若已通过 getAllWideTables 拿到全量表，可直接从列表中取当前表入参/出参
 */
export async function getTagLibWideTableParams(param) {
  return request({
    url: 'safeTrip/widetable/getAllTables',
    method: 'POST',
    type: BackAppEnum.WIDETABLE,
    param,
  })
}

/**
 * 宽表查询：POST /safeTrip/widetable/query
 * @param {Object} param - { pageNo, pageSize, ascendBy?, descendBy?, name, platform, inputParams }
 */
export async function queryWideTable(param) {
  return request({
    url: 'safeTrip/widetable/query',
    method: 'POST',
    type: BackAppEnum.WIDETABLE,
    showMsg: true,
    param,
  })
}

/**
 * 根据表名获取宽表表单配置（含有效期等），用于录入页展示
 * POST /safeTrip/widetable/getConfigByName?tableNames=xxx,yyy（tableNames 通过 query 传递）
 */
export async function getConfigByName(tableNames) {
  const names = Array.isArray(tableNames) ? tableNames.join(',') : (tableNames || '')
  const query = names ? `?tableNames=${encodeURIComponent(names)}` : ''
  return request({
    url: `safeTrip/widetable/getConfigByName${query}`,
    method: 'POST',
    type: BackAppEnum.WIDETABLE,
    param: {},
  })
}

/**
 * 实时宽表数据录入保存：POST /safeTrip/widetable/save
 * @param {Object} param - { platform, name, updateList: [{ inputs: {}, fields: {} }] }
 */
export async function saveWideTable(param) {
  return request({
    url: 'safeTrip/widetable/save',
    method: 'POST',
    type: BackAppEnum.WIDETABLE,
    showMsg: true,
    param,
  })
}

/**
 * 实时宽表删除（有效数据回滚为无效）：POST /safeTrip/widetable/delete
 * @param {Object} param - { name, platform, inputs: [ { key: value, ... } ] }
 */
export async function deleteWideTable(param) {
  return request({
    url: 'safeTrip/widetable/delete',
    method: 'POST',
    type: BackAppEnum.WIDETABLE,
    showMsg: false,
    param,
  })
}

/**
 * 宽表数据日志：POST /safeTrip/widetable/dataLog
 * @param {Object} param - { tenantId?, inputs: {}, tableName, platform, endTime?, pageNo?, pageSize? }
 */
export async function getWideTableDataLog(param) {
  return request({
    url: 'safeTrip/widetable/dataLog',
    method: 'POST',
    type: BackAppEnum.WIDETABLE,
    showMsg: false,
    param,
  })
}

/**
 * 下载宽表批量导入模板：GET /safeTrip/widetable/downloadTmpl?name=xxx
 * @param {string} name - 标签库表名
 */
export async function downloadWideTableTmpl(name) {
  return requestBlob({
    url: 'safeTrip/widetable/downloadTmpl',
    method: 'GET',
    param: { name },
    type: BackAppEnum.WIDETABLE,
  })
}

/**
 * 下载宽表批量导入失败明细：GET /safeTrip/widetable/import_detail?fileId=xxx
 * @param {string} fileId - 导入结果文件 ID（resultFileId）
 */
export async function getWideTableImportDetail(fileId) {
  return requestBlob({
    url: 'safeTrip/widetable/import_detail',
    method: 'GET',
    param: { fileId },
    type: BackAppEnum.WIDETABLE,
  })
}

/**
 * 宽表批量导入（FormData 文件上传）：POST /safeTrip/widetable/import?name=xxx&platform=xxx，body: FormData(file)
 * @param {string} name - 标签库表名
 * @param {string} platform - 站点
 * @param {FormData} formData - 包含 batchFile 字段的 FormData
 */
export async function importWideTableUpload(name, platform, formData) {
  const query = `?name=${encodeURIComponent(name)}&platform=${encodeURIComponent(platform)}`
  return requestUpload({
    url: `safeTrip/widetable/import${query}`,
    method: 'POST',
    param: formData,
    type: BackAppEnum.WIDETABLE,
  })
}
