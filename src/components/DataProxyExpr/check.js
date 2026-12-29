// import * as clogging from '@/utils/clogging'
import { bracketsIsMatch } from '@/util/common'
import { t } from '@/components/DataProxyExpr/locale'

// 校验一个条件
export const checkOneCondition = (rule, val, callback, values, index) => {
  let msg = ''
  // 校验表达式是否完整
  msg += conditionCommonCheck(val)
  // 校验条件是否有重复值
  msg += conditionDuplicateCheck(val, values, index)
  if (msg) {
    return Promise.reject(msg)
  } else {
    return Promise.resolve()
  }
}

export const checkExpr = (rule, val, callback, values) => {
  let logical = values?.expr ? values?.expr : ''
  let ids = values?.conditions ? values.conditions.map((condition) => condition.id) : []
  let msg = exprCommonCheck(ids, logical)
  if (msg) {
    return Promise.reject(msg)
  } else {
    return Promise.resolve()
  }
}

// 校验表达式是否完整
const conditionCommonCheck = (val) => {
  if (!val) {
    return t('dataProxyExpr.error.incomplete')
  }

  const keys = ['id', 'field_type', 'field_value', 'predicate']
  for (let i = 0; i < keys.length; i++) {
    if (!val[keys[i]] || val[keys[i]].trim().length === 0) {
      return t('dataProxyExpr.error.incomplete')
    }
  }

  if (
    val.predicate != 'IS_NULL' &&
    val.predicate != 'IS_NOT_NULL' &&
    (!val.values_type || !val.values_value)
  ) {
    return t('dataProxyExpr.error.incomplete')
  }

  return ''
}

// 校验条件是否有重复值
const conditionDuplicateCheck = (val, values, index) => {
  if (!val || !val.id || !values || !values.conditions || values.conditions.length < 2) {
    return ''
  }

  let ids = values.conditions.map((condition) => condition.id)
  return ids.indexOf(val.id) != index ? t('dataProxyExpr.error.duplicateConditionName') : ''
}

function logicalIsOk(str) {
  if (!str) return true

  return /^(\(|\)|!|\s|&{2}|\|{2}|\w)*/gi.test(str)
}

// 校验逻辑表达式
function exprCommonCheck(conditions, logical) {
  // 条件和逻辑都是为空
  if (!logical && conditions.length <= 0) return ''

  if (!bracketsIsMatch(logical)) return t('dataProxyExpr.error.bracketsMismatch')

  // 判断逻辑表达式是否正确
  if (!logicalIsOk(logical)) return t('dataProxyExpr.error.invalidExpr')

  // 按照长度进行排序
  conditions.sort(function (a, b) {
    return b.length - a.length
  })

  // 校验逻辑表达式是否包含条件
  let expression = logical
  for (let i = 0, length = conditions.length; i < length; ++i) {
    let condition = conditions[i]
    expression = expression.replace(new RegExp(condition, 'gm'), '@')
    if (!logical.includes(condition)) {
      return t('dataProxyExpr.error.exprMissingCondition')
    }
  }

  if (/\w/.test(expression)) return t('dataProxyExpr.error.exprUnknownCondition')

  // 校验表达式是否有非法包含字符
  if (!/^[\s()&|!@]*$/.test(expression)) return t('dataProxyExpr.error.exprIllegalChar')

  // 尝试解析逻辑表达式
  try {
    eval(expression.replace(/@/g, 'true'))
  } catch (e) {
    // clogging.custom({
    //   type: 'error',
    //   title: '逻辑表达式错误！',
    //   message: e.message,
    // })
    return t('dataProxyExpr.error.exprEvalFailed')
  }

  // 对& 和 | 进行优化
  const arr = expression
    .split('@')
    .filter(Boolean)
    .filter((item) => item.trim() == '&' || item.trim() == '|')
  if (arr.length > 0) {
    return t('dataProxyExpr.error.exprCheckAndOr')
  }

  return ''
}
