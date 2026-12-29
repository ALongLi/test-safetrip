import { request } from '@/config/request'
import { BackAppEnum } from '@/config/enum'

/**
 * 决策一致率配置相关接口（NSE 业务场景契约）
 * url 一律带 `openApi/` 前缀：本项目从 NSE 开放接口面进，cloudweb 走的是内部路径，
 * 迁移时在原路径前补 `openApi/`、路径中段原样不动，照搬 cloudweb 的 url 会 404。
 */

/** 决策一致率动态枚举（目标渠道、比对表、原始决策等） */
export async function getDecisionConsistencyEnum(param) {
  return request({
    url: 'openApi/bizSceneContract/decisionConsistencyEnum',
    method: 'GET',
    param,
    type: BackAppEnum.NSECONFIG,
  })
}

/** 按比对表名/接入点拉取「比对字段取值」下拉选项 */
export async function getHiveTable(param) {
  return request({
    url: 'openApi/bizSceneContract/getHiveTable',
    method: 'POST',
    param,
    type: BackAppEnum.NSECONFIG,
  })
}

/** 生成 SQL */
export async function generateSql(param) {
  return request({
    url: 'openApi/bizSceneContract/generateSql',
    method: 'POST',
    param,
    type: BackAppEnum.NSECONFIG,
  })
}

/** 未匹配明细 SQL 生成预览（入参与 generateSql 同形） */
export async function generateMatchDetailSql(param) {
  return request({
    url: 'openApi/bizSceneContract/generateMatchDetailSql',
    method: 'POST',
    param,
    type: BackAppEnum.NSECONFIG,
  })
}

/**
 * 关联字段采样（抽样执行）
 * 后端耗时约 2 分钟，走 request 默认超时（200s）即可覆盖，不传自定义 timeout；
 * 失败 / 超时提示由调用方自行 message.error，故不传 showMsg
 */
export async function relatedSample(param) {
  return request({
    url: 'openApi/bizSceneContract/relatedSample',
    method: 'POST',
    param,
    type: BackAppEnum.NSECONFIG,
  })
}

/* ------------------------------------------------------------------ *
 * 子契约字段表（SceneFieldTable 搬运层）依赖的接口
 * ------------------------------------------------------------------ *
 * 函数名与 cloudweb 的 `services/business-contract` 保持 1:1，便于逐行比对；
 * url 同样只在 cloudweb 原路径前补 `openApi/`。
 *
 * 注意不要复用 `nse-contract.js` 的同名 `queryFieldList`——那个是
 * `openApi/contract/queryFieldList/{epNo}`（GET、路径参数），与这里的
 * `bizContract/queryFieldList`（POST、请求体）不是同一个接口。
 */

/** 契约字段类型枚举 */
export async function getFieldTypeEnum(param) {
  return request({
    url: 'openApi/bizContract/fieldTypeEnum',
    method: 'GET',
    param,
    type: BackAppEnum.NSECONFIG,
  })
}

/** 按同级路径查字段（字段名称下拉的候选来源：复用其他子契约下的同名字段配置） */
export async function queryFieldListBySameLevel(param) {
  return request({
    url: 'openApi/bizSceneContract/queryFieldListBySameLevel',
    method: 'POST',
    param,
    type: BackAppEnum.NSECONFIG,
  })
}

/** 按字段名查字段（校验器表达式参数的字段选择） */
export async function queryFieldListByName(param) {
  return request({
    url: 'openApi/bizSceneContract/queryFieldListByName',
    method: 'POST',
    param,
    type: BackAppEnum.NSECONFIG,
  })
}

/** 业务契约字段列表（cloudweb 的 business-contract queryFieldList，POST + 请求体） */
export async function queryBizContractFieldList(param) {
  return request({
    url: 'openApi/bizContract/queryFieldList',
    method: 'POST',
    param,
    type: BackAppEnum.NSECONFIG,
  })
}

/** 业务场景契约详情（搬运层 tableRef.reset() 用；入参形态与 getSceneDetail 的路径参数不同） */
export async function getBizSceneDetail(param) {
  return request({
    url: 'openApi/bizSceneContract/detail',
    method: 'GET',
    param,
    type: BackAppEnum.NSECONFIG,
  })
}

/* 以下三个仅在搬运层的「字段优先级 / 待下线」开关打开时才会被调用。
 * 平台侧把 enablePriorityAndPendingOffline 关掉（这是 NSE 契约管理的能力，不在本期 PRD 内），
 * 故它们在本仓属于未联调接口，保留只为让搬运层代码与 cloudweb 保持一致、可直接 diff。 */

/** 标记字段待下线 */
export async function pendingOfflineMark(param) {
  return request({
    url: 'openApi/bizSceneContract/pendingOfflineMark',
    method: 'POST',
    param,
    type: BackAppEnum.NSECONFIG,
  })
}

/** 标记字段优先级 */
export async function markFieldsPriority(param) {
  return request({
    url: 'openApi/bizSceneContract/markFieldsPriority',
    method: 'POST',
    param,
    type: BackAppEnum.NSECONFIG,
  })
}

/** 批量自动标记待下线 */
export async function autoMarkFieldsPendingOffline(param) {
  return request({
    url: 'openApi/bizSceneContract/autoMarkFieldsPendingOffline',
    method: 'POST',
    param,
    type: BackAppEnum.NSECONFIG,
  })
}

/**
 * 比对接入点下生产启用的标准属性列表（决策一致率「比对字段取值」选 properties 时的下拉源）
 *
 * cloudweb 侧 url 是 `bizSceneContract/getStandardAttributes?eventPoint=xx`——
 * eventPoint 同时出现在 query 与 body，照搬这一形态，只补 openApi 前缀。
 * 响应 body 是字符串数组（属性名），由调用方映射成 { label, value }
 */
export async function getStandardAttributes(param) {
  return request({
    url: `openApi/bizSceneContract/getStandardAttributes?eventPoint=${param.eventPoint}`,
    method: 'POST',
    param,
    type: BackAppEnum.NSECONFIG,
  })
}
