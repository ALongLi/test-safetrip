import { translate } from '@/util/shark'

/**
 * 我的需求列表（my）页面多语言 TransKey 与中文兜底文案
 * 文案以 Shark 平台为准，Shark 取不到时回落到这里的中文
 * TransKey 命名规则：demandList.<语义分类>.<语义名>
 * 分类：filter(需求筛选枚举) / column(表格列) / tag(表格标签) / action(操作按钮)
 */
export const DEFAULT_TEXT = {
  // 需求筛选枚举
  'demandList.filter.myCreated': '我创建的',
  'demandList.filter.myPending': '待我处理的',
  'demandList.filter.ccToMe': '抄送我的',
  'demandList.filter.pendingMyApproval': '待我审批的',
  'demandList.filter.myApproved': '我审批的',
  // 流程状态两级筛选
  'demandList.statusGroup.ongoing': '进行中',
  'demandList.statusGroup.done': '已完成',
  'demandList.statusGroup.all': '全部',
  'demandList.statusGroup.allLevel': '全部',
  'demandList.statusGroup.allTip': '不限流程状态，展示全部需求。需要时再切到「进行中」或「已完成」。',
  // 智能化筛选与汇总
  'demandList.automation.fullProcess': '是否全流程自动化',
  'demandList.automation.productSolution': '是否产品方案自动化',
  'demandList.automation.testCaseGeneration': '是否用例生成自动化',
  'demandList.automation.yes': '是',
  'demandList.automation.no': '否',
  'demandList.automation.other': '其他',
  'demandList.automation.fullProcessShort': '全流程',
  'demandList.automation.productSolutionShort': '方案',
  'demandList.automation.testCaseGenerationShort': '用例',
  'demandList.automation.panelTitle': '智能化标记',
  'demandList.automation.panelHint': '点任一数字即按该标记筛出，三列可叠加',
  'demandList.automation.yesSummary': '{0} / {1} 条判定为「是」',
  'demandList.automation.clearFilter': '清空标记筛选',
  'demandList.automation.toCard': '切换卡片视图',
  'demandList.automation.toCompact': '切换紧凑视图',
  'demandList.automation.toInline': '换成内嵌形态',
  'demandList.statusGroup.ongoingTip':
    '需求创建 · 需求评审 · 评审结论 · 接入开发 · 接入测试 · 生产验证 · 线下跟进中 —— 从提报到生产验证仍在平台上跑的单子。',
  'demandList.statusGroup.doneTip':
    '上线 · 已完成（线下） · 作废 —— 已有终态结论的单子，不再需要人盯。',

  // 表格列
  'demandList.column.demandFilter': '需求筛选',
  'demandList.column.status': '流程状态',
  'demandList.column.jobCode': '需求编号',
  'demandList.column.jobType': '需求类型',
  'demandList.column.submitter': '提交人',
  'demandList.column.department': '所属部门',
  'demandList.column.name': '需求名称',
  'demandList.column.createAt': '需求创建时间',
  'demandList.column.launchDate': '预计上线时间',
  'demandList.column.reviewUser': '评审人',
  'demandList.column.activityId': 'activityId',
  'demandList.column.activityName': 'activityName',
  'demandList.column.reviewAt': '评审时间',
  'demandList.column.updateAt': '最近更新时间',
  'demandList.column.updateUser': '最近更新人',
  'demandList.column.automation': '智能化',
  'demandList.column.operation': '操作',

  // 表格标签
  'demandList.tag.stayDays': '停留{0}天',
  'demandList.tag.daysToLaunch': '离上线时间{0}天',
  'demandList.tag.launchOverdue': '上线时间已过{0}天',

  // 操作按钮
  'demandList.action.view': '查看',
  'demandList.action.edit': '编辑',
  'demandList.action.copy': '复制',
  'demandList.action.createDemand': '创建需求',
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
