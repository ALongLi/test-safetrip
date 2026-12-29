import { translate } from '@/util/shark'

/**
 * 接入契约管理（contract/accessManage/detailsView 详情页）多语言 TransKey 与中文兜底文案
 * 文案以 Shark 平台为准，Shark 取不到时回落到这里的中文
 * TransKey 命名规则：accessManage.<语义分类>.<语义名>
 * 分类：section(区块标题) / field(字段名) / column(表格列) / placeholder(占位) / validate(校验) / action(按钮)
 */
export const DEFAULT_TEXT = {
  // 区块标题
  'accessManage.section.basicInfo': '基础信息',
  'accessManage.section.requestParams': '契约入参',
  'accessManage.section.responseParams': '契约出参',

  // 字段名
  'accessManage.field.eventName': '事件名称:',

  // 表格列
  'accessManage.column.fieldName': '字段名称',
  'accessManage.column.type': '类型',
  'accessManage.column.required': '是否必填',
  'accessManage.column.fieldDesc': '字段描述',

  // 占位提示
  'accessManage.placeholder.eventName': '请选择事件名称',

  // 校验
  'accessManage.validate.eventNameRequired': '请选择事件名称',

  // 按钮
  'accessManage.action.backToList': '返回列表页',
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
