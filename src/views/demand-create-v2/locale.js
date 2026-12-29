import { translate } from '@/util/shark'

/**
 * 需求创建（v2）页面多语言 TransKey 与中文兜底文案
 * 文案以 Shark 平台为准，Shark 取不到时回落到这里的中文
 * TransKey 命名规则：demandCreate.<语义分类>.<语义名>
 * 分类：section(区块标题) / field(字段名) / placeholder(占位提示) / extra(字段说明)
 *      validate(校验提示) / action(按钮) / msg(操作结果) / parse(解析状态) / jobType(需求类型枚举)
 */
export const DEFAULT_TEXT = {
  // 区块标题
  'demandCreate.section.demandInfo': '需求详细信息',
  'demandCreate.section.parsedFields': '文档解析字段',

  // 需求文档字段旁的权限说明链接
  'demandCreate.field.larkDocUrlPermissionGuide': '如何获取权限？',
  'demandCreate.field.larkDocUrlPermissionGuideAction': '点击跳转查看说明',

  // 需求详情标题旁的上线通知（Popover 内容）
  'demandCreate.notice.title': '【上线通知】自动化接入平台',
  'demandCreate.notice.section1Title': '一、营销活动评审',
  'demandCreate.notice.section1Step1': '① 需求类型选「营销活动评审」',
  'demandCreate.notice.section1Step2': '② 提交 → 等待 AI 解析 → 核对解析字段 → 再次提交',
  'demandCreate.notice.section1Warning': '⚠️ 请确认 AI 解析字段无误后再提交，避免返工',
  'demandCreate.notice.section2Title': '二、政府补贴',
  'demandCreate.notice.section2Line1': '需求类型：选「其他」',
  'demandCreate.notice.section2Line2': 'PRD：无需上传',
  'demandCreate.notice.section2Line3': '补贴内容填在「备注信息」中',

  // 字段名
  'demandCreate.field.submitter': '提交人',
  'demandCreate.field.department': '所属部门',
  'demandCreate.field.jobType': '需求类型',
  'demandCreate.field.brand': '品牌',
  'demandCreate.field.foreignCardRelated': '是否涉及外卡',
  'demandCreate.field.newPaymentChannelRelated': '是否涉及新支付通道/支付方式',
  'demandCreate.field.larkDocUrl': '需求文档（飞书链接需授权）',
  'demandCreate.field.launchDate': '期望上线时间',
  'demandCreate.field.ccRecipients': '抄送人',
  'demandCreate.field.name': '需求名称',
  'demandCreate.field.remark': '备注',
  'demandCreate.placeholder.remark': '请输入备注',
  'demandCreate.validate.remarkRequired': '请输入备注',

  // 占位提示
  'demandCreate.placeholder.select': '请选择',

  // 是否类字段的下拉选项
  'demandCreate.label.yes': '是',
  'demandCreate.label.no': '否',

  'demandCreate.placeholder.input': '请输入',
  'demandCreate.placeholder.jobType': '请选择需求类型',
  'demandCreate.placeholder.brand': '请选择品牌',
  'demandCreate.placeholder.ccRecipients': '输入域账户名搜索抄送人',
  'demandCreate.placeholder.name': '输入需求名称',

  // 字段说明
  'demandCreate.extra.launchDate': '后续所有环节均可修改；用于需求列表的上线时间预警',
  'demandCreate.extra.ccRecipients': '多人请用逗号分隔；创建后将发送通知',
  'demandCreate.extra.name': '支持中英文，最多 64 字符',

  // 校验提示
  'demandCreate.validate.notEmpty': '不能为空',
  'demandCreate.validate.required': '请填写{0}',
  'demandCreate.validate.jobTypeRequired': '请选择需求类型',
  'demandCreate.validate.brandRequired': '请选择品牌',
  'demandCreate.validate.larkDocUrlRequired': '请输入飞书文档链接',
  'demandCreate.validate.nameRequired': '请输入需求名称',
  'demandCreate.validate.jobTypeFirst': '请先选择需求类型',
  'demandCreate.validate.larkDocUrlFirst': '请先输入飞书文档链接',
  // {0} 为解析未成功的 Agent 名（多个用「、」连接）
  'demandCreate.validate.agentParseIncomplete':
    '{0} 的文档解析未成功，请先重新解析该 Agent，全部解析成功后才能提交评审',

  // 需求类型枚举
  'demandCreate.jobType.marketingCampaignReview': '营销活动评审',
  'demandCreate.jobType.other': '其他',

  // 按钮
  'demandCreate.action.saveDraft': '暂存',
  'demandCreate.action.submitDemand': '提交需求',
  'demandCreate.action.submitReview': '提交评审',
  'demandCreate.action.parseDoc': '解析文档',
  'demandCreate.action.reparse': '重新解析',
  'demandCreate.action.backToList': '返回列表页',

  // 操作结果
  'demandCreate.msg.saveDraftSuccess': '保存草稿成功',
  'demandCreate.msg.saveDraftFailed': '暂存失败，请重试',
  'demandCreate.msg.submitSuccess': '提交成功',

  // 解析状态
  'demandCreate.parse.submitted':
    '已提交解析，可关闭页面；解析完成后将通过飞书通知，届时重新打开本页面继续提交',
  'demandCreate.parse.parsingTip': '解析中，可离开页面，结果将通过飞书通知送达',
  'demandCreate.parse.docPermissionTip':
    '您将收到来自 “风控智能体平台” 机器人的文档阅读权限申请',
  'demandCreate.parse.generatingTip':
    '文档解析中，可离开页面，解析完成后将通过飞书通知，届时重新打开本页面继续提交',
  'demandCreate.parse.failedTip': '文档解析失败，请检查飞书文档后重新解析',
  'demandCreate.parse.requestError': '解析请求异常，请稍后重试',
  'demandCreate.parse.failed': '解析失败',
  'demandCreate.parse.missingInfo': '飞书文档缺失关键信息，请补全后重试',
  'demandCreate.parse.partialSuccess': '部分字段解析成功，请检查并补全',

  // 多 Agent 解析分组
  'demandCreate.agent.defaultName': 'Agent',
  'demandCreate.agent.emptyFields': '该 Agent 暂无解析字段',

  // 支付通道扩展表单区
  // 注：卡支付 / 三方支付两个模块的字段标签与枚举选项标签不走这里，
  // 走 paymentChannelFields.js 的 fieldLabel / fieldLabelEn、label / labelEn 双语键
  // cardModule / thirdPartyModule 同时用作模块二选一的按钮文案与模块内区块标题
  'demandCreate.payChannel.sectionTitle': '支付通道接入信息',
  // 任务 9.1 把 Radio.Group 换成 ModuleCards 后，Form.Item 不再带 label，
  // 原 `moduleLabel`（「接入类型」）已无调用方，故删除；区块标题走 typeSectionTitle
  'demandCreate.payChannel.moduleRequired': '请选择卡支付通道接入或三方支付接入',
  'demandCreate.payChannel.cardModule': '卡支付通道接入',
  'demandCreate.payChannel.thirdPartyModule': '三方支付接入',

  // 接入评估类型区块（两张卡片二选一）
  'demandCreate.payChannel.typeSectionTitle': '选择接入评估类型',
  'demandCreate.payChannel.typeSectionDesc': '两类接入的风险问题不同，先选类型后动态展示对应字段。',
  'demandCreate.payChannel.cardModuleDesc':
    '面向 CCARD / DCARD 通道，重点评估 3DS、SCA、拒付/TC40、CVC/AVS、Token 与重试策略。',
  'demandCreate.payChannel.thirdPartyModuleDesc':
    '面向电子钱包、A2A、BNPL 等支付方式，重点评估资金流、交互场景、争议、预警和退款。',

  // 徽标
  'demandCreate.payChannel.selectedBadge': '已选择',
  'demandCreate.payChannel.updatedBadge': '本次更新',

  // 四个风控阶段名（key 与 PHASE_META[phase].localeKey 一致）
  'demandCreate.payChannel.phase.base': '基础',
  'demandCreate.payChannel.phase.before': '事前',
  'demandCreate.payChannel.phase.during': '事中',
  'demandCreate.payChannel.phase.after': '事后',

  // 阶段分段卡片的段标题与段描述
  // key 规则：demandCreate.payChannel.{card|thirdParty}.{base|before|during|after}.{title|desc}
  'demandCreate.payChannel.card.base.title': '卡支付通道接入 · 基础信息', // 原型未给，按同句式补，待产品确认
  'demandCreate.payChannel.card.base.desc': '用于标识通道身份与受理范围。', // 原型未给，按同句式补，待产品确认
  'demandCreate.payChannel.card.before.title': '卡支付通道接入 · 事前评估',
  'demandCreate.payChannel.card.before.desc': '用于判断通道是否具备上线准入能力。',
  'demandCreate.payChannel.card.during.title': '卡支付通道接入 · 事中评估',
  'demandCreate.payChannel.card.during.desc':
    '用于判断交易过程中可用于路由、风险、诊断和复试的返回能力',
  'demandCreate.payChannel.thirdParty.base.title': '三方支付接入 · 基础信息', // 原型未给，按同句式补，待产品确认
  'demandCreate.payChannel.thirdParty.base.desc': '用于标识支付方式身份与受理范围。', // 原型未给，按同句式补，待产品确认
  'demandCreate.payChannel.thirdParty.before.title': '三方支付接入 · 事前评估', // 原型未给，按同句式补，待产品确认
  'demandCreate.payChannel.thirdParty.before.desc': '用于判断支付方式是否具备上线准入能力。', // 原型未给，按同句式补，待产品确认
  'demandCreate.payChannel.thirdParty.during.title': '三方支付接入 · 事中评估', // 原型未给，按同句式补，待产品确认
  'demandCreate.payChannel.thirdParty.during.desc':
    '用于判断交易过程中资金流转与风险识别干预的能力。', // 原型未给，按同句式补，待产品确认
  'demandCreate.payChannel.thirdParty.after.title': '三方支付接入 · 事后评估', // 原型未给，按同句式补，待产品确认
  'demandCreate.payChannel.thirdParty.after.desc': '用于判断争议、预警、资金冻结与退款的处置能力。', // 原型未给，按同句式补，待产品确认

  // 选中「其他」时展开的其他输入组（支持新增多条、逐条删除）
  'demandCreate.payChannel.otherGroupLabel': '其他选项（支持新增多个）',
  'demandCreate.payChannel.otherGroupAdd': '新增一项',
  'demandCreate.payChannel.otherGroupEmpty': '+ 添加其他输入',
  'demandCreate.payChannel.otherItemPlaceholder': '请输入其他方式',
  'demandCreate.payChannel.otherGroupRequired': '请至少填写一条其他内容',
  // 删除按钮只有图标，文案用于 title / aria-label（无障碍），界面上不直接显示
  'demandCreate.payChannel.otherGroupRemove': '删除本项其他输入',

  // 通道编码 collectionId（自动大写 + 格式校验）
  'demandCreate.payChannel.collectionIdPlaceholder': '填写指引：CQ.CTRIP.ADYEN.US.TP',
  'demandCreate.payChannel.collectionIdTip':
    '校验规则：字母开头，中间内容仅可包含字母、数字和英文句点“.”。',
  'demandCreate.payChannel.collectionIdPattern': '当前格式不符合要求。',

  // 豁免金额等正数校验的文本框
  'demandCreate.payChannel.positiveNumber': '请填写大于 0 的数值',

  // 字段级占位符与提示
  'demandCreate.payChannel.prepayTypePlaceholder': '多选：CCARD / DCARD',
  'demandCreate.payChannel.acquireNamePlaceholder': '例如 Adyen US / Checkout JP',
  'demandCreate.payChannel.cardAdditionalMessagePlaceholder':
    '例如通道联系人、上线时间、异常返回样例等',
  'demandCreate.payChannel.thirdPartyAdditionalMessagePlaceholder':
    '例如上线国家、风险备注、冻结资金案例等',
  'demandCreate.payChannel.riskBizBrandTip':
    'risk_biz_brand 同一填报可覆盖多个业务主体，不勾选子资金托管主体',
  'demandCreate.payChannel.basicAbilityTip':
    'basic_ability 标准枚举以英文编码保存；其他能力使用用户填写内容',
  'demandCreate.payChannel.searchPlaceholder': '搜索名称或英文枚举',

  // 字段区下方的底部提示
  'demandCreate.payChannel.footerTip': '提交后将同步至对外联动平台的通道能力数据源',

  // 券信息（政府补贴需求类型）
  'demandCreate.coupon.sectionTitle': '券信息',
  'demandCreate.coupon.couponId': '券id',
  'demandCreate.coupon.couponIdRequired': '请输入券id',
  'demandCreate.coupon.description': '描述',
  'demandCreate.coupon.descriptionRequired': '请输入描述',
  'demandCreate.coupon.add': '+ 添加券信息',
  'demandCreate.coupon.remove': '删除本组券信息',

  // 政府补贴需求类型（后端枚举缺位时的中文兜底名）
  'demandCreate.jobType.governmentSubsidy': '政府补贴',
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
