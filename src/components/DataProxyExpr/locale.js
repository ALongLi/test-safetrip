import { translate } from '@/util/shark'

/**
 * DataProxyExpr（表达式编辑区）多语言 TransKey 与中文兜底文案
 * 文案以 Shark 平台为准，Shark 取不到时回落到这里的中文
 * TransKey 命名规则：dataProxyExpr.<语义分类>.<语义名>
 * 分类：label(字段名) / placeholder(占位) / action(按钮) / validate(校验) / error(表达式报错)
 *      modal(弹窗) / fieldType|predicate|valueType(条件枚举，后缀为后端枚举值)
 */
export const DEFAULT_TEXT = {
  'dataProxyExpr.label.conditions': '条件',
  'dataProxyExpr.label.operation': '运算',

  'dataProxyExpr.placeholder.fieldValue': '请输入表达式',
  'dataProxyExpr.placeholder.matchValue': '请输入匹配的值',
  'dataProxyExpr.placeholder.testData': '请输入JSON格式的测试数据',

  'dataProxyExpr.action.add': '新增',
  'dataProxyExpr.action.test': '测试',

  'dataProxyExpr.validate.exprRequired': '请输入运算表达式',
  'dataProxyExpr.validate.atLeastOneCondition': '请至少添加一条条件',

  'dataProxyExpr.error.incomplete': '表达式不完整！',
  'dataProxyExpr.error.duplicateConditionName': '条件名重复！',
  'dataProxyExpr.error.bracketsMismatch': '括号不匹配！',
  'dataProxyExpr.error.invalidExpr': '表达式错误！',
  'dataProxyExpr.error.exprMissingCondition': '逻辑表达式需包含所有条件！',
  'dataProxyExpr.error.exprUnknownCondition': '逻辑表达式有不存在的表达式！',
  'dataProxyExpr.error.exprIllegalChar': '逻辑表达式有非法字符！',
  'dataProxyExpr.error.exprEvalFailed': '逻辑表达式错误！',
  'dataProxyExpr.error.exprCheckAndOr': '检查逻辑表达式中的& 和 | ！',

  'dataProxyExpr.modal.testTitle': '表达式测试',
  'dataProxyExpr.modal.testResult': '测试结果： {0}',

  // 字段类型
  'dataProxyExpr.fieldType.STRING': '文本',
  'dataProxyExpr.fieldType.NUMBER': '数值',
  'dataProxyExpr.fieldType.ARRAY': '数组',
  'dataProxyExpr.fieldType.OBJECT': '对象',

  // 期望值类型
  'dataProxyExpr.valueType.FIXED': '固定值',
  'dataProxyExpr.valueType.EXPR': '表达式',

  // 比较符
  'dataProxyExpr.predicate.IS_NULL': '空',
  'dataProxyExpr.predicate.IS_NOT_NULL': '非空',
  'dataProxyExpr.predicate.EQUAL': '等于',
  'dataProxyExpr.predicate.NOT_EQUAL': '不等于',
  'dataProxyExpr.predicate.GREATER_THAN': '大于',
  'dataProxyExpr.predicate.GREATER_THAN_OR_EQUAL': '大于等于',
  'dataProxyExpr.predicate.LESS_THAN': '小于',
  'dataProxyExpr.predicate.LESS_THAN_OR_EQUAL': '小于等于',
  'dataProxyExpr.predicate.CONTAINS': '包含',
  'dataProxyExpr.predicate.IN': '在集合内',
}

/**
 * @description 取 Shark 文案，Shark 未配置（或未拉到）时回落中文兜底
 * @param {string} key TransKey
 * @param {array} args 占位符 {0} {1} 的替换值
 * @returns {string}
 */
export function t(key, args = []) {
  const text = translate(key) || DEFAULT_TEXT[key] || ''
  if (args.length > 0) {
    return text.replace(/\{(\d+)\}/g, (match, index) =>
      typeof args[index] != 'undefined' ? args[index] : match
    )
  }
  return text
}


