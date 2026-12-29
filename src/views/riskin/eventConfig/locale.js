import { translate } from '@/util/shark'

/**
 * 事件配置（riskin/eventConfig/all 列表页）多语言 TransKey 与中文兜底文案
 * 文案以 Shark 平台为准，Shark 取不到时回落到这里的中文
 * TransKey 命名规则：eventConfig.<语义分类>.<语义名>
 * 分类：column(表格列) / action(按钮/链接)
 */
export const DEFAULT_TEXT = {
  // 表格列
  'eventConfig.column.eventName': '事件名称',
  'eventConfig.column.createUser': '创建人',
  'eventConfig.column.createDate': '创建时间',
  'eventConfig.column.updateUser': '更新人',
  'eventConfig.column.updateDate': '更新时间',
  'eventConfig.column.desc': '事件备注',
  'eventConfig.column.operation': '操作',

  // 按钮 / 链接
  'eventConfig.action.viewAccessContract': '查看接入契约',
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
