/**
 * NSE 表达式引擎相关接口（条件编辑器 NewAndOr 的运算符、左值树、表达式校验、条件测试）
 *
 * 两条约定：
 * 1. url 统一带 `openApi/` 前缀。cloudweb 是 NSE 自己的前端、走内部路径（不带前缀），
 *    本项目从开放接口面进，与 `nse-contract.js` 既有 7 个函数一致。照搬 cloudweb 的
 *    url 会 404；前缀之后的路径中段原样不动。
 * 2. showMsg 对齐 cloudweb 原值：只有 conditionTest 为 true。checkExpression 与
 *    queryConditionTestHistory 的失败文案由 NewAndOr 自己弹 Modal，叠加 message.error
 *    是重复提示。
 *
 * 本文件只做 HTTP 封装，不含 `{ map, list }` 加工与 JSX 装饰（那部分在
 * `@/components/NewAndOr/util/attrFeature.jsx`）。
 */
import { request } from '@/config/request'
import { BackAppEnum } from '@/config/enum'

/**
 * 获取全量运算符
 */
export async function getOperators(param) {
  return request({
    url: 'openApi/expression/operators',
    method: 'GET',
    param,
    type: BackAppEnum.NSECONFIG,
    showMsg: false,
  })
}

/**
 * 获取属性 / 特征左值树
 * @param {Object} param { masterDecisionFlowNo, replaceConfigMark, configType, epNo }
 */
export async function getExpressionParameters(param) {
  return request({
    url: 'openApi/common/getExpressionParameters',
    method: 'GET',
    param,
    type: BackAppEnum.NSECONFIG,
    showMsg: false,
  })
}

/**
 * 按已用到的表达式参数查左值树（回显校验用）
 * @param {Object} param { masterDecisionFlowNo, expressionParameters }
 */
export async function checkExpressionParameterExist(param) {
  return request({
    url: 'openApi/common/checkExpressionParameterExist',
    method: 'POST',
    param,
    type: BackAppEnum.NSECONFIG,
    showMsg: false,
  })
}

/**
 * 业务场景契约的字段树（configType 为 BIZ_SCENE_CONTRACT 时走此接口）
 * @param {Object} param { epNo, isOnline, validateType }
 */
export async function queryFieldListAsTreeNode(param) {
  return request({
    url: 'openApi/bizContract/queryFieldListAsTreeNode',
    method: 'POST',
    param,
    type: BackAppEnum.NSECONFIG,
    showMsg: false,
  })
}

/**
 * 条件表达式校验。失败文案由调用方自行弹窗，故 showMsg 为 false
 */
export async function checkExpression(param) {
  return request({
    url: 'openApi/expression/simple/check',
    method: 'POST',
    param,
    type: BackAppEnum.NSECONFIG,
    showMsg: false,
  })
}

/**
 * 条件测试
 * @param {Object} param { configNo, configType, configVersion, data, masterFlowNo, dataType, expr }
 */
export async function conditionTest(param) {
  return request({
    url: 'openApi/expression/conditionTest',
    method: 'POST',
    param,
    type: BackAppEnum.NSECONFIG,
    showMsg: true,
  })
}

/**
 * 条件测试历史
 * @param {Object} param { configNo, configType }
 */
export async function queryConditionTestHistory(param) {
  return request({
    url: 'openApi/expression/conditionTestHistory',
    method: 'POST',
    param,
    type: BackAppEnum.NSECONFIG,
    showMsg: false,
  })
}
