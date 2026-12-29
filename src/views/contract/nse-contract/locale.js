import { translate } from '@/util/shark'

/**
 * NSE 契约（contract/nse-contract 列表页 + detailsView 详情页）多语言 TransKey 与中文兜底文案
 * 文案以 Shark 平台为准，Shark 取不到时回落到这里的中文
 * TransKey 命名规则：nseContract.<语义分类>.<语义名>
 * 分类：section(区块标题) / field(字段名) / column(表格列) / label(行内文案) / action(按钮/链接)
 */
export const DEFAULT_TEXT = {
  // 区块标题
  'nseContract.section.basicInfo': '基础信息',
  'nseContract.section.requestParams': '契约入参',
  'nseContract.section.responseParams': '契约出参',

  // 字段名
  'nseContract.field.accessPoint': '接入点',
  'nseContract.field.contractDesc': '业务契约描述',

  // 表格列
  'nseContract.column.epNo': 'CP名称',
  'nseContract.column.desc': '描述',
  'nseContract.column.createUserName': '创建人',
  'nseContract.column.createAt': '创建时间',
  'nseContract.column.updateUserName': '更新人',
  'nseContract.column.updateAt': '更新时间',
  'nseContract.column.operation': '操作',
  'nseContract.column.fieldName': '字段名称',
  'nseContract.column.type': '类型',
  'nseContract.column.required': '是否必填',
  'nseContract.column.fieldDesc': '字段描述',
  'nseContract.column.enumRemark': '枚举备注',

  // 行内文案
  'nseContract.label.fieldList': '字段列表',
  'nseContract.label.yes': '是',
  'nseContract.label.no': '否',

  // 按钮 / 链接
  'nseContract.action.view': '查看',
  'nseContract.action.viewFullContract': '查看完整契约',
  'nseContract.action.backToList': '返回列表页',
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
