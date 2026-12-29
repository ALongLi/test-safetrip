import { translate } from '@/util/shark'
import { ROLE } from './constants'

/**
 * 需求评审（demand-review）页面多语言 TransKey 与中文兜底文案
 * 文案以 Shark 平台为准，Shark 取不到时回落到这里的中文
 * TransKey 命名规则：demandReview.<语义分类>.<语义名>
 * 分类：section(区块标题) / field(字段名) / column(表格列) / placeholder(占位) / extra(字段说明)
 *      desc(区块说明) / hint(提示) / validate(校验) / action(按钮) / msg(操作结果)
 *      alert(状态提示) / error(页面级错误) / empty(空态) / label(行内文案) / status(状态文案)
 *      stage(阶段名) / role(角色名) / roleShort(角色简称) / confirm(确认态) / guide(开发指引)
 *      validator(校验器) / accessMethod / complaintReceiver / requestTiming / opType / doc(外链文档)
 */
export const DEFAULT_TEXT = {
  // 页头 / 区块标题
  'demandReview.header.title': '需求详情',
  'demandReview.header.jobCodeLabel': '需求编号',
  'demandReview.section.actions': '操作',
  'demandReview.section.demandInfo': '需求详情信息',
  'demandReview.section.demandInfoExtra': '业务需求单字段（创建后只读）',
  'demandReview.section.parsedFields': '文档解析字段',
  'demandReview.section.reviewPlan': '评审方案（按解决方案 agent 分 Tab）',
  'demandReview.section.accessPlan': '评审结论 · 接入方案',
  'demandReview.section.accessDownstream': '接入下游',
  'demandReview.section.subContractComplaint': '评审结论 · 子契约校验 / 客诉处理',
  'demandReview.section.subContractCheck': '子契约的校验更新',
  'demandReview.section.complaintHandling': '客诉处理',
  'demandReview.section.extraFields': '其他字段（agent 动态返回）',
  'demandReview.section.riskParams': '请求风控参数',
  'demandReview.section.prdGenerate': 'PRD 生成',
  'demandReview.section.prdSummary': '风控接入方案 PRD（按 agent 汇总）',
  'demandReview.section.devGuide': '接入开发指引',
  'demandReview.section.testCase': '测试用例',
  'demandReview.section.verifyCase': '生产验证用例',
  'demandReview.section.scriptChange': '客诉话术变更确认',
  'demandReview.section.tripartiteConfirm': '方案三方确认',
  'demandReview.section.verifyConfirm': '生产验证确认',
  'demandReview.section.operationLog': '操作日志',
  'demandReview.section.outputCaseGuide': '出参用例指引',
  'demandReview.section.offlineHandling': '线下跟进信息',
  'demandReview.section.offlineConclusion': '线下接入结论',
  'demandReview.section.offlineConfirm': '方案多方确认',

  // 阶段名
  'demandReview.stage.create': '需求创建',
  'demandReview.stage.review': '需求评审',
  'demandReview.stage.conclusion': '评审结论',
  'demandReview.stage.dev': '接入开发',
  'demandReview.stage.test': '接入测试',
  'demandReview.stage.verify': '生产验证',
  'demandReview.stage.completed': '流程结束',
  'demandReview.stage.offlineFollowup': '线下跟进中',
  'demandReview.stage.offlineCompleted': '已完成（线下）',

  // 角色
  'demandReview.role.businessUser': '业务用户',
  'demandReview.role.reviewerProduct': '审批员-产品',
  'demandReview.role.reviewerStrategy': '审批员-策略',
  'demandReview.role.reviewerQa': '审批员-QA',
  'demandReview.role.reviewerOperation': '审批员-运营',
  'demandReview.roleShort.businessUser': '业务',
  'demandReview.roleShort.reviewerProduct': '产品',
  'demandReview.roleShort.reviewerStrategy': '策略',
  'demandReview.roleShort.reviewerQa': 'QA',
  'demandReview.roleShort.reviewerOperation': '运营',

  // 字段名
  'demandReview.field.submitter': '提交人',
  'demandReview.field.department': '所属部门',
  'demandReview.field.jobType': '需求类型',
  'demandReview.field.brand': '品牌',
  'demandReview.field.foreignCardRelated': '是否涉及外卡',
  'demandReview.field.newPaymentChannelRelated': '是否涉及新支付通道/支付方式',
  'demandReview.field.launchDate': '期望上线时间',
  'demandReview.field.name': '需求名称',
  'demandReview.field.ccRecipients': '抄送人',
  'demandReview.field.larkDoc': '需求文档',
  'demandReview.field.remark': '备注',
  'demandReview.field.accessMethods': '接入方式',
  'demandReview.field.accessMethodsLabel': '接入方式（可多选；CP点 与 统一网关 互斥）',
  'demandReview.field.eventPoint': '接入 CP 点',
  'demandReview.field.suggestedSubContracts': '建议适配子契约（可多选）',
  'demandReview.field.accessRiskControl': '是否接入风控',
  'demandReview.field.noAccessReason': '不接入理由',
  'demandReview.field.needAdjustScript': '是否需要调整话术',
  'demandReview.field.complaintReceiver': '客诉承接方',
  'demandReview.field.caseName': '用例名称',
  'demandReview.field.caseDesc': '用例描述',
  'demandReview.field.hitCondition': '命中条件',
  'demandReview.field.reviewContent': '评审内容',

  // 表格列
  'demandReview.column.opType': '类型',
  'demandReview.column.name': '字段名称',
  'demandReview.column.path': '路径',
  'demandReview.column.type': '类型',
  'demandReview.column.required': '是否必填',
  'demandReview.column.desc': '字段描述',
  'demandReview.column.enumRemark': '枚举备注',
  'demandReview.column.enumConfig': '枚举值维护',
  'demandReview.column.accessRemark': '接入备注',
  'demandReview.column.validatorRule': '校验规则',
  'demandReview.column.operation': '操作',

  // 字段说明 / 提示
  'demandReview.extra.launchDate': '后续所有环节均可修改；用于需求列表的上线时间预警',
  'demandReview.extra.suggestedSubContracts':
    '一个 CP 点对应一套或多套子契约，每套子契约会合在评审结论中分别展示一组校验规则',
  'demandReview.hint.subContractFields':
    '「数据字段」与「更新已用字段」，云表字段的名称/路径/类型不可修改',
  'demandReview.hint.requestTiming': '每套参数对应一个请求时机，直接输入即可',
  'demandReview.hint.selectSubContractFirst': '请先在接入方案中为该 agent 选择「建议适配子契约」。',
  'demandReview.hint.selectSubContractForAccess':
    '请先在「评审结论 · 接入方案」中为接入项选择子契约。',
  'demandReview.hint.complaintReceiver': '当前 agent 所属方案的客诉承接方，与其他 agent 互相独立。',
  'demandReview.hint.conclusionAllConfirmed': '三方均已确认，点击「下一步」流转到接入开发。',
  'demandReview.hint.conclusionPending': '仅可确认与当前身份匹配的确认项，其他方待对应角色确认。',
  'demandReview.hint.verifyAllConfirmed': '双方均已确认，点击「下一步」完成上线。',
  'demandReview.hint.caseGroupScope': '以下时间范围、批量通过、批量发布均按子契约维度生效',
  'demandReview.hint.verifyPending':
    '仅可确认与当前身份匹配的确认项；QA 需先完成全部话术变更确认。',
  'demandReview.hint.scriptConfirmFirst': '请先完成全部话术变更确认',

  // 区块说明
  'demandReview.desc.reviewTabs':
    '本次评审命中多个解决方案 agent，每个 Tab 对应一个 agent 的接入方案、子契约校验/客诉处理、客诉承接方与 PRD，互相独立。',
  'demandReview.desc.accessPlan':
    '由「解决方案 agent」自动生成（{0} 组）。「是否接入风控」按 agent 分别给出结论；产品可修改，CP 复用 agent 自动校验。',
  'demandReview.desc.extraFields':
    '由「评审字段补充 agent」根据需求上下文动态返回；返回为空时不展示此模块。',
  'demandReview.desc.riskParams':
    '跟子契约一一对应：每套要接入的子契约展示一张完整参数表。可手动新增字段（从当前子契约下拉选择），仅可修改「是否必填」与「接入备注」。',
  'demandReview.desc.requestTimingReadonly': '由需求评审确认，下游阶段只读',
  'demandReview.desc.prdPerAgent': '当前 agent 独立生成 PRD，与其他 agent 互不影响。',
  'demandReview.desc.prdSummary': '每个解决方案 agent 独立生成 PRD 飞书文档。',
  'demandReview.desc.internalPrd': '仅风控内部可见（产品 / 策略 / QA / 运营），请勿转发给业务方。',
  'demandReview.desc.prdGenerateCondition':
    '当前 agent 的接入方案、子契约校验（须全部发布）、客诉话术与客诉承接方确认无误后生成。',

  // 占位提示
  'demandReview.placeholder.select': '请选择',
  'demandReview.placeholder.input': '请输入',
  'demandReview.placeholder.choose': '选择',
  'demandReview.placeholder.selectSubContract': '请选择子契约',
  'demandReview.placeholder.noAccessReason': '请输入不接入理由',
  'demandReview.placeholder.accessRemark': '填写接入备注，便于研发理解',
  'demandReview.placeholder.addFieldFromSubContract': '从当前子契约新增字段',
  'demandReview.placeholder.noFieldToAdd': '无可新增字段',
  'demandReview.placeholder.requestTiming': '请输入请求时机',
  'demandReview.placeholder.timingEmpty': '（评审阶段未填写）',
  'demandReview.placeholder.larkDocUrl': '请输入飞书文档链接',
  'demandReview.placeholder.reviewContent': '可补充评审内容，确认后展示在操作日志中（不超过{0}字）',

  // 行内文案
  'demandReview.label.reviewConclusion': '评审结论',
  'demandReview.label.conclusionCount': '共 {0} 个评审结论',
  'demandReview.label.accessed': '接入',
  'demandReview.label.notAccessed': '不接入',
  'demandReview.label.subContract': '子契约',
  'demandReview.label.contractParamTable': '契约参数表',
  'demandReview.label.sourceValue': '来源: {0}',
  'demandReview.label.requestTiming': '请求时机',
  'demandReview.label.requestTimingValue': '请求时机：{0}',
  'demandReview.label.confirmedProgress': '已确认 {0}/{1}（CP: {2}）',
  'demandReview.label.subContractFieldCount': '{0}（{1} 个字段）',
  'demandReview.label.paramTableLoading': '子契约 {0} 参数表加载中…',
  'demandReview.label.prdLarkDoc': 'PRD（飞书文档）',
  'demandReview.label.internalPrdLarkDoc': '风控内部产品 PRD',
  'demandReview.label.internalPrdTag': '风控内部',
  'demandReview.label.passCount': '{0}/{1} 通过',
  'demandReview.label.caseGroupRange': '本子契约时间范围',
  'demandReview.label.caseIndex': '用例 {0}',
  'demandReview.label.requestCount': '请求量',
  'demandReview.label.passRate': '通过率',
  // 生产验证阶段的三个校验指标；接入测试阶段仍用上面的「通过率」
  'demandReview.label.contractPassRate': '契约校验通过率',
  'demandReview.label.attrPassRate': '属性校验通过率',
  'demandReview.label.authPassRate': '越权通过率',
  'demandReview.label.accessPoint': '接入点：{0}',
  'demandReview.label.script': '话术：{0}',
  'demandReview.label.operator': '操作人：{0}',
  'demandReview.label.operateAt': '操作时间：{0}',
  'demandReview.label.constantParams': '常量[{0}]',
  'demandReview.label.expressionParams': '表达式[{0}]',
  'demandReview.label.yes': '是',
  'demandReview.label.no': '否',

  // 状态文案
  'demandReview.status.generating': '生成中…',
  'demandReview.status.reviewing': '评审中…',
  'demandReview.prd.generated': '已生成',
  'demandReview.prd.notGenerated': '尚未生成',
  'demandReview.prd.generatingTip':
    'PRD 生成中，可离开页面，生成完成后将通过飞书通知，届时重新打开本页面查看',
  'demandReview.prd.failedTip': 'PRD 生成失败，请稍后重新生成',
  // {0} 为生成状态对应的 agent 名称（多个用「、」连接）
  'demandReview.review.generatingTip':
    '{0} 评审方案生成中，可离开页面，完成后将通过飞书通知，届时刷新查看',
  // {0} 为生成失败的 agent 名称（每个失败 agent 单独一条，带该 agent 的重新评审按钮）
  'demandReview.review.failedTip': '{0} 评审方案生成失败，可单独重新评审该 Agent',
  'demandReview.validate.retryAgentBaseMissing':
    '需求基础信息不完整（名称、需求类型、品牌、飞书文档、上线时间），无法重新评审该 Agent',
  'demandReview.msg.agentRetrySubmitted': '已提交「{0}」重新评审，完成后将通过飞书通知',
  'demandReview.msg.agentRetryFailed': '重新评审提交失败，请稍后重试',
  'demandReview.review.partialTip': '{0} 评审方案部分生成成功，请检查后再继续',
  'demandReview.review.agentStatus.generating': '生成中',
  'demandReview.review.agentStatus.success': '已生成',
  'demandReview.review.agentStatus.partial': '部分成功',
  'demandReview.review.agentStatus.failed': '生成失败',
  'demandReview.testCase.generatingTip':
    '测试用例生成中，可离开页面，生成完成后将通过飞书通知，届时刷新查看',
  'demandReview.testCase.failedTip': '测试用例生成失败，请稍后重试',
  'demandReview.verify.passed': '已通过',
  'demandReview.verify.failed': '未通过',
  'demandReview.verify.unmarked': '未标记',

  // 确认态
  'demandReview.confirm.allConfirmed': '已全部确认',
  'demandReview.confirm.confirmed': '已确认',
  'demandReview.confirm.pending': '待确认',
  'demandReview.confirm.partyConfirmed': '{0}已确认',
  'demandReview.confirm.partyConfirmAction': '{0}确认',

  // 按钮
  'demandReview.action.backToList': '返回列表',
  'demandReview.action.edit': '编辑',
  'demandReview.action.submitReview': '提交评审',
  'demandReview.action.next': '下一步',
  'demandReview.action.backward': '回退',
  'demandReview.action.terminate': '终止',
  'demandReview.action.manualTerminate': '转线下人工（终止）',
  'demandReview.action.transferOffline': '转线下人工',
  'demandReview.action.editOfflineHandling': '编辑',
  'demandReview.action.saveOfflineHandling': '保存',
  'demandReview.action.cancelEdit': '取消',
  'demandReview.action.saveOfflineConclusion': '保存结论',
  'demandReview.action.completeOffline': '完成线下接入',
  'demandReview.action.uploadAttachment': '上传附件',
  'demandReview.action.download': '下载',
  'demandReview.action.save': '保存',
  'demandReview.action.saveDraft': '暂存',
  'demandReview.action.confirm': '确认',
  'demandReview.action.delete': '删除',
  'demandReview.action.query': '查询',
  'demandReview.action.batchPublish': '批量发布',
  'demandReview.action.batchPass': '批量通过',
  'demandReview.action.batchPassWithCount': '批量通过（{0}）',
  'demandReview.action.addCase': '添加用例',
  'demandReview.action.addFieldManually': '手动添加字段',
  'demandReview.action.confirmAndPublish': '批量确认并发布',
  'demandReview.action.addValidator': '添加校验器',
  'demandReview.action.regenerateReview': '重新评审',
  'demandReview.action.generatePrd': '生成 PRD（飞书文档）',
  'demandReview.action.regeneratePrd': '重新生成 PRD',
  'demandReview.action.fillPrdUrl': '填写 PRD 链接',
  'demandReview.action.openPrdDoc': '打开 PRD 文档',
  'demandReview.action.openPrdLarkDoc': '打开 PRD 飞书文档',
  'demandReview.action.openInternalPrdDoc': '打开风控内部产品 PRD',
  'demandReview.action.openLarkDoc': '打开飞书文档',
  'demandReview.action.collapseSidebar': '收起侧边栏',
  'demandReview.action.expandSidebar': '展开侧边栏',
  'demandReview.action.sample': '抽样',
  // 生产验证阶段三个指标各一个抽样入口
  'demandReview.action.sampleContract': '契约校验抽样',
  'demandReview.action.sampleAttr': '属性校验抽样',
  'demandReview.action.sampleAuth': '越权抽样',
  'demandReview.sample.success': '抽样成功',
  'demandReview.sample.fail': '抽样失败',
  'demandReview.modal.sampleTitle': '事件抽样',
  'demandReview.modal.sampleSubTitle': '基于本测试用例命中的事件随机抽取，共 {0} 笔',
  'demandReview.modal.sampleEmpty': '该时间范围内暂无抽样事件',
  'demandReview.column.eventId': '事件 ID',
  'demandReview.msg.sampleFailed': '抽样失败，请稍后重试',

  // 操作结果
  'demandReview.msg.loading': '加载中...',
  'demandReview.msg.loadFailed': '加载失败',
  'demandReview.msg.networkError': '网络请求失败',
  'demandReview.msg.forwardConditionUnmet': '当前阶段推进条件未满足',
  'demandReview.msg.accessRiskControlRequired':
    '以下解决方案 agent 的「是否接入风控」还没有结论，请等方案生成完成或手动选择后再下一步：{0}',
  'demandReview.msg.prdParsing': 'PRD 解析中，解析完成后才能提交评审',
  'demandReview.msg.prdParsingTip': 'PRD 解析中，此时提交评审会导致评审方案生成失败，请等解析完成后刷新页面再提交',
  'demandReview.msg.forwardSuccess': '推进成功',
  'demandReview.msg.autoForwardSuccess': '多方确认已完成，已自动流转至下一步',
  'demandReview.msg.forwardFailed': '推进失败',
  'demandReview.msg.backwardSuccess': '回退成功',
  'demandReview.msg.backwardFailed': '回退失败',
  'demandReview.msg.terminateSuccess': '终止成功',
  'demandReview.msg.terminateFailed': '终止失败',
  'demandReview.msg.launchDateUpdated': '上线时间已更新',
  'demandReview.msg.parsedFieldsSaved': '文档解析字段已保存',
  'demandReview.msg.saveSuccess': '保存成功',
  'demandReview.msg.saveDraftSuccess': '暂存成功',
  'demandReview.msg.submitSuccess': '提交成功',
  'demandReview.msg.saveDraftFailed': '暂存失败，请重试',
  'demandReview.msg.saveFailed': '保存失败',
  'demandReview.msg.publishSuccess': '发布成功',
  'demandReview.msg.publishFailed': '发布失败',
  'demandReview.msg.publishRefreshFailed': '子契约发布成功，但最新详情获取失败，请稍后重试',
  'demandReview.msg.querySuccess': '查询成功',
  'demandReview.msg.queryFailed': '查询失败',
  'demandReview.msg.rangeRequired': '请选择完整的时间范围',
  'demandReview.msg.noMonitorData': '当前无可查询的用例监控数据',
  'demandReview.msg.operateSuccess': '操作成功',
  'demandReview.msg.operateFailed': '操作失败',
  'demandReview.msg.batchPassSuccess': '已批量通过 {0} 个用例',
  'demandReview.msg.noCaseToBatchPass': '本子契约下没有需要批量通过的用例',
  'demandReview.msg.confirmSuccess': '确认成功',
  'demandReview.msg.confirmFailed': '确认失败',
  'demandReview.msg.logLoadFailed': '操作日志加载失败',
  'demandReview.msg.regenerateSubmitted': '已提交重新评审，完成后将通过飞书通知',
  'demandReview.msg.regenerateFailed': '重新评审失败',
  'demandReview.msg.prdSubmitted': '已提交 PRD 生成，完成后将通过飞书通知',
  'demandReview.msg.prdGenerateFailed': 'PRD生成失败',

  // 校验
  'demandReview.validate.required': '请填写{0}',
  'demandReview.validate.backwardReason': '回退原因不能为空且不超过{0}字',
  'demandReview.validate.terminateReason': '终止原因不能为空且不超过{0}字',
  'demandReview.validate.caseNameRequired': '请输入用例名称',
  'demandReview.validate.missingFields': '{0}: 缺少 {1}',
  'demandReview.validate.reviewFailed': '校验未通过: {0}',

  // 弹窗
  'demandReview.modal.terminateTitle': '确认终止',
  'demandReview.modal.terminateContent': '终止后需求流程将结束，确认终止？',
  'demandReview.modal.unpublishedSubContractsTitle': '存在未发布的子契约',
  'demandReview.modal.unpublishedSubContractsHint': '以下子契约尚未发布：',
  'demandReview.modal.unpublishedSubContractsFooter': '是否继续下一步？',
  'demandReview.modal.backwardReasonTitle': '回退原因',
  'demandReview.modal.backwardReasonPlaceholder': '请输入回退原因（不超过{0}字）',
  'demandReview.modal.terminateReasonTitle': '终止原因',
  'demandReview.modal.terminateReasonPlaceholder': '请输入终止原因（不超过{0}字）',
  'demandReview.modal.prdUrlTitle': '填写 PRD 飞书文档链接',
  'demandReview.modal.conclusionConfirmTitle': '评审结论确认',
  'demandReview.modal.conclusionConfirmOk': '确认评审结论',
  'demandReview.modal.conclusionConfirmCancel': '取消',

  // 状态提示
  'demandReview.alert.waitingProductTitle': '需求评审中，请等待产品同学完成评审方案',
  'demandReview.alert.waitingProductDesc':
    '产品正在根据您的需求详情，调用「解决方案 agent」生成评审方案详情，并补充接入下游、接入详情、客诉处理与子契约校验。评审完成后将进入「评审结论」阶段，由您与产品双方确认。',
  'demandReview.alert.reviewInProgress': '评审进行中，请等待产品完成评审',
  'demandReview.alert.completedTitle': '流程已结束',
  'demandReview.alert.completedDesc':
    '本需求已完成全部接入流程，仅展示需求评审信息与接入风控 PRD 信息。',
  'demandReview.alert.terminated': '当前流程已终止',

  // 页面级错误
  'demandReview.error.missingJobCodeTitle': '需求编号缺失',
  'demandReview.error.missingJobCodeDesc': '无法加载需求详情',
  'demandReview.error.timeoutTitle': '请求超时',
  'demandReview.error.timeoutDesc': '加载需求详情超时，请稍后重试',
  'demandReview.error.notFoundTitle': '未找到对应需求',
  'demandReview.error.notFoundDesc': '该需求编号不存在',

  // 空态
  'demandReview.empty.noPrd': '本需求无需接入风控，无 PRD',
  'demandReview.empty.devGuide': '本需求无需接入风控，无开发指引',
  'demandReview.empty.riskParams': '暂无请求风控参数',
  'demandReview.empty.contractParams': '暂无契约参数',
  'demandReview.empty.complaintHandling': '暂无客诉处理',
  'demandReview.empty.testCase': '暂无用例',
  'demandReview.empty.scriptChange': '无需调整话术',
  'demandReview.empty.operationLog': '暂无操作日志',

  // 开发指引
  'demandReview.guide.step1': '阅读接入方案',
  'demandReview.guide.step2': '开发接入文档',
  'demandReview.guide.step3': '按照契约参数表传参',
  'demandReview.guide.step4': '联调验证并提交测试',
  'demandReview.guide.openSolutionDoc': '打开方案文档 →',
  'demandReview.guide.solutionDocMissing': '方案文档未生成',
  'demandReview.guide.openApiDoc': '打开接口文档：{0} →',
  'demandReview.guide.selectAccessMethodFirst': '请先在接入方案中选择接入方式',

  // 出参用例指引
  'demandReview.outputCase.configCase': '业务自主配置出参用例',
  'demandReview.outputCase.linkConfig': '链接配置：',
  'demandReview.outputCase.linkConfigNote': '（权限测试环境申请默认自动通过）',
  'demandReview.outputCase.caseDoc': '出参用例操作文档',
  'demandReview.outputCase.requestInTest': '业务测试环境请求风控',
  'demandReview.outputCase.requestInTestDesc':
    '请业务根据出参用例条件，测试环境发起请求，并观察风控返回结果',
  'demandReview.outputCase.applyWhitelist': '业务申请生产白名单',
  'demandReview.outputCase.requestInProd': '业务生产环境请求风控',
  'demandReview.outputCase.requestInProdDesc':
    '请业务根据出参用例条件，生产环境发起请求，并观察风控返回结果',

  // 外链文档名
  'demandReview.doc.unifiedGateway': 'SafeTrip统一接入-接口文档',
  'demandReview.doc.cpPoint': 'SOA2.0接入风控【推荐】',
  'demandReview.doc.deviceFingerprint': '设备指纹查询服务SOA接入',
  'demandReview.doc.testEnvGuide': '风控测试环境联调指南',
  'demandReview.doc.productionWhitelist': '生产风控白名单申请',

  // 校验器
  'demandReview.validator.label': '校验器:',
  'demandReview.validator.selectPlaceholder': '请选择校验器',
  'demandReview.validator.configNoPlaceholder': '校验器编码 configNo',
  'demandReview.validator.selectFirst': '请选择校验器以配置规则',
  'demandReview.validator.noParams': '该校验器无需配置参数',
  'demandReview.validator.constantGroup': '固定值参数',
  'demandReview.validator.expressionGroup': '表达式参数',
  'demandReview.validator.paramIndex': '参数 {0}',
  'demandReview.validator.expressionIndex': '表达式 {0}',
  'demandReview.validator.attrPlaceholder': '请输入属性名称',

  // 枚举
  'demandReview.accessMethod.cpPoint': 'CP点',
  'demandReview.accessMethod.unifiedGateway': '统一网关',
  'demandReview.accessMethod.identityVerify': '核身',
  'demandReview.accessMethod.deviceFingerprint': '设备指纹',

  // CP 点接入配置（多组）
  'demandReview.section.accessConfigs': '接入点配置',
  'demandReview.hint.accessConfigs': '选择接入的 CP 点，可添加多组；每组可分别配置建议适配子契约。',
  'demandReview.empty.accessConfigs': '暂未添加接入点，点击「新增接入点」开始配置。',
  'demandReview.action.addAccessConfig': '新增接入点',

  // 网关对接下游服务
  'demandReview.section.gatewayDownstream': '网关对接下游服务',
  'demandReview.hint.gatewayDownstream': '选择需要对接的下游服务，可多选；不同下游服务需填写对应字段。',
  'demandReview.field.gatewayService': '接入服务',
  'demandReview.field.gatewayTenantCode': '租户编码',
  'demandReview.field.gatewayAccessPoint': '接入点',
  'demandReview.field.gatewayBusinessName': '业务名称',
  'demandReview.field.gatewayRequestNo': '请求编号',
  'demandReview.action.addGatewayDownstream': '新增下游',
  'demandReview.placeholder.gatewayService': '请选择接入服务',
  'demandReview.placeholder.gatewayTenantCode': '请选择租户',
  'demandReview.placeholder.gatewayAccessPoint': '请选择接入点',
  'demandReview.placeholder.gatewayBusinessName': '请选择业务名称',
  'demandReview.placeholder.gatewayRequestNo': '请选择请求编号',
  'demandReview.empty.gatewayDownstream': '暂未添加下游服务，点击「新增下游」开始配置。',
  'demandReview.complaintReceiver.risk': '风控',
  'demandReview.complaintReceiver.business': '业务',
  'demandReview.complaintReceiver.customerService': '客服',
  'demandReview.requestTiming.beforeShow': '活动展示前',
  'demandReview.requestTiming.beforeJoin': '活动参与前',
  'demandReview.requestTiming.beforeAward': '活动领奖前',
  'demandReview.opType.update': '更新',
  'demandReview.opType.add': '新增',

  // 加签
  'demandReview.countersign.add': '＋ 加签',
  'demandReview.countersign.reassign': '换人',
  'demandReview.countersign.confirmAdd': '确认加签',
  'demandReview.countersign.pickerTitle': '选择加签人员',
  'demandReview.countersign.pickerPlaceholder': '输入姓名/账号搜索',
  'demandReview.countersign.failed': '加签失败',

  // 其他
  'demandReview.agent.defaultName': '反作弊营销解决方案助手',
  'demandReview.reason.manual': '转人工',

  // —— 转线下人工（线下跟进分支）——
  'demandReview.field.offlineReason': '转线下原因',
  'demandReview.field.offlineOtherReason': '原因说明',
  'demandReview.field.offlineReasonDescription': '处理说明',
  'demandReview.field.offlineOwner': '线下跟进人',
  'demandReview.field.offlineCollaborationRoles': '协作角色',
  'demandReview.field.offlineConclusionType': '结论类型',
  'demandReview.field.offlineConclusionDescription': '结论说明',
  'demandReview.field.offlineAttachments': '附件',
  'demandReview.field.offlineTransferredAt': '转入时间',
  'demandReview.field.offlineTransferredBy': '转入操作人',
  'demandReview.field.offlineFollowupDays': '已跟进天数',
  'demandReview.offlineReason.agentNoSolution': 'Agent 无法生成接入方案',
  'demandReview.offlineReason.platformUnsupported': '平台能力不支持该接入形态',
  'demandReview.offlineReason.other': '其他',
  'demandReview.offlineConclusionType.integrated': '线下已接入',
  'demandReview.offlineConclusionType.businessAbandoned': '业务放弃接入',
  'demandReview.offlineConclusionType.notEligible': '不满足接入条件',
  'demandReview.placeholder.offlineReason': '请选择转线下原因',
  'demandReview.placeholder.offlineOtherReason': '请填写具体原因（{0} 字以内）',
  'demandReview.placeholder.offlineReasonDescription': '补充线下处理方式、背景等（选填，{0} 字以内）',
  'demandReview.placeholder.offlineOwner': '搜索并选择线下跟进人',
  'demandReview.placeholder.offlineCollaborationRoles': '请选择需要参与确认的协作角色',
  'demandReview.placeholder.offlineConclusionType': '请选择结论类型',
  'demandReview.placeholder.offlineConclusionDescription': '补充线下接入的结论说明（选填，{0} 字以内）',
  'demandReview.modal.transferOfflineTitle': '转线下人工',
  'demandReview.modal.transferOfflineOk': '确认转线下',
  'demandReview.modal.transferOfflineCancel': '取消',
  'demandReview.validate.offlineReasonRequired': '请选择转线下原因',
  'demandReview.validate.offlineOtherReasonRequired': '选择「其他」时必须填写原因说明',
  'demandReview.validate.offlineOwnerRequired': '请选择线下跟进人',
  'demandReview.validate.offlineRolesRequired': '请至少选择一个协作角色',
  'demandReview.validate.offlineConclusionTypeRequired': '请选择结论类型',
  'demandReview.hint.transferOffline': '转线下后需求不作废，进入「线下跟进中」，由跟进人与协作角色在线下推进并给出结论。',
  'demandReview.hint.offlineConclusionReset': '修改结论内容后，已有的协作确认会被重置，需要重新确认。',
  'demandReview.hint.offlineCompleteCondition': '需结论已保存且所有协作角色均已确认，由线下跟进人点击完成。',
  'demandReview.hint.offlineReadOnly': '需求已完成（线下），内容为只读。',
  'demandReview.hint.offlineConfirmPending': '仅可确认与当前身份匹配的确认项，其他方待对应角色确认。',
  'demandReview.hint.offlineConfirmNeedConclusion':
    '请先由线下跟进人保存「线下接入结论」，之后协作角色才能确认。',
  'demandReview.hint.offlineConfirmAll': '协作角色均已确认，线下跟进人可点击「完成线下接入」。',
  'demandReview.hint.offlineCompleteOwnerOnly': '结论与确认均已就绪，仅线下跟进人（{0}）可点击「完成线下接入」。',
  'demandReview.msg.transferOfflineSuccess': '已转入线下跟进',
  'demandReview.msg.transferOfflineFailed': '转线下失败，请稍后重试',
  'demandReview.msg.offlineSaveSuccess': '线下跟进信息已保存',
  'demandReview.msg.offlineSaveFailed': '保存失败，请稍后重试',
  'demandReview.msg.offlineConclusionSaveSuccess': '线下接入结论已保存',
  'demandReview.msg.offlineCompleteSuccess': '线下接入已完成',
  'demandReview.msg.offlineCompleteFailed': '完成失败，请稍后重试',
  'demandReview.msg.uploadSuccess': '附件上传成功',
  'demandReview.msg.uploadFailed': '附件上传失败',
  'demandReview.empty.offlineAttachments': '暂无附件',
  'demandReview.label.offlineDays': '已跟进 {0} 天',
  'demandReview.alert.offlineCompleted': '该需求已通过线下接入完成。',
  'demandReview.tip.caseGroupAllPassed': '全部用例已通过',
  'demandReview.tip.caseGroupHasFailed': '存在未通过或未测试的用例',
  'demandReview.tip.caseGroupEmpty': '该子契约下未配置用例',
  'demandReview.tip.testCase':
    '由测试用例 agent 自动生成；每个子契约对应一组用例；通过率 100% 自动通过，否则需人工标记',

  // 修改原因（人工改动「接入方式 / 接入 CP 点 / 子契约字段」时填写）
  'demandReview.field.modifyReason': '修改原因',
  'demandReview.placeholder.modifyReason': '请输入修改原因（不超过{0}字）',
  'demandReview.validate.modifyReasonRequired': '请填写修改原因',
  'demandReview.label.modifyReason': '修改原因：{0}',

  // 支付路由 agent 参与时的离线账单抛送提示（链接文案单列一条，拼在文案末尾）
  'demandReview.alert.payRoutingBillTip':
    '涉及新支付通道接入，请及时确认离线账单抛送情况，查看费用详情请前往：',
  'demandReview.alert.connectGatewayLink': '对外联动平台',

  // 政府补贴数据自动录入提示（{0} 数据产品类型 / {1} 数据产品编号）
  'demandReview.tip.subsidyDataProduct': '本次需求将对{0}{1}进行数据自动录入',

  // 支付通道接入 / 券信息（只读回显区块）
  'demandReview.section.cardPaymentChannel': '卡支付通道接入',
  'demandReview.section.thirdPartyPaymentChannel': '三方支付接入',
  'demandReview.section.couponInfos': '券信息',
  'demandReview.column.couponId': '券 id',
  'demandReview.column.couponDesc': '描述',

  // ===== 本批新增（越权配置 / 决策一致率配置 / 按 agent 的修改原因输入框）BEGIN =====
  // 本块共 42 条 TransKey，是本次迭代的全部新增文案，交付 Shark key 清单时以此块为范围
  // （其中末尾 14 条为「抽样执行 / 预览未匹配SQL」补齐时追加，见 INTEGRATION_PENDING.IP_20）
  // 本文件只存中文兜底，英文在 Shark 平台按同 key 配置
  // 子契约三 tab 标题
  'demandReview.subTab.check': '子契约校验更新',
  'demandReview.subTab.outgoing': '出参配置',
  'demandReview.subTab.unauthorized': '越权配置更新',
  'demandReview.subTab.consistency': '决策一致率配置更新',

  // Agent 生成标识
  'demandReview.label.agentGenerated': '🤖 自动生成',

  // 越权配置（addCondition / checkCondition / testCondition / placeholder.unauthorizedDesc
  // 四条经 NewAndOr 的 labels prop 注入，搬运层自身不引本文件）
  'demandReview.action.addUnauthorizedRule': '新增越权规则',
  'demandReview.action.removeUnauthorizedRule': '删除本条规则',
  'demandReview.action.addCondition': '添加且条件',
  'demandReview.action.checkCondition': '条件校验',
  'demandReview.action.testCondition': '测试',
  'demandReview.field.unauthorizedDesc': '描述',
  'demandReview.placeholder.unauthorizedDesc': '请输入描述',
  'demandReview.hint.unauthorizedConfig': '越权规则的左值取自该子契约所在接入点的请求字段',
  'demandReview.empty.unauthorizedRules': '暂无越权规则，点击「新增越权规则」添加',
  'demandReview.label.leftValueLoading': '左值选项加载中',
  // 无接入点的提示两个配置 tab 共用：子契约的 eventPoint 来自接入方案，缺了谁都配不了
  'demandReview.hint.selectEventPointForSubContract': '请先在接入方案中为该子契约选择接入点',
  'demandReview.empty.subContractRequestFields': '该接入点未取到请求字段，无法配置越权规则',

  // 决策一致率配置
  'demandReview.hint.consistencyConfig': '决策一致率比对口径，SQL 可预览后写回当前行',
  'demandReview.empty.consistencyConfigs': '暂无决策一致率配置',
  // 「SQL」与中文间不加空格：与原型稿 / cloudweb 及同列的「预览未匹配SQL」保持一种风格
  'demandReview.label.sqlPreview': 'SQL预览',
  'demandReview.action.generateInitialSql': '生成初始SQL',
  'demandReview.msg.sqlWrittenToRow': '已写入当前行',
  'demandReview.label.siteCtrip': '上海（CTRIP）',
  'demandReview.label.siteTrip': '新加坡（TRIP）',
  // 预览未匹配 SQL（与「SQL 预览」共用同一个 Modal，只换标题、生成接口与写回字段）
  'demandReview.label.unmatchedSqlPreview': '预览未匹配SQL',
  // SQL Modal footer：查看态只有一个「关闭」（Modal footer 在 Form 之外，不受 Form disabled 覆盖）
  'demandReview.action.ok': '确定',
  'demandReview.action.cancel': '取消',
  'demandReview.action.close': '关闭',
  // 抽样执行（关联字段采样）
  'demandReview.action.relatedSample': '抽样执行',
  'demandReview.label.sampleResult': '抽样执行结果',
  'demandReview.label.sampleEventId': '事件ID',
  // {0} 为接口返回的列名
  'demandReview.label.sampleRelatedValue': '关联字段值（{0}）',
  'demandReview.empty.sampleResult': '暂无抽样数据',
  'demandReview.hint.sampleTakesTwoMinutes': '执行中，需等待约2分钟，请稍等',
  'demandReview.hint.sampleRunning': '正在抽样执行中，请稍候',
  'demandReview.validate.completeRowFirst': '请先完善当前行配置',
  'demandReview.error.sampleFailed': '抽样执行失败',
  'demandReview.error.sampleTimeout': '抽样执行超时，请稍后重试',

  // NewAndOr 的 getData() 失败但未带可读文案时的兜底错误文案
  'demandReview.validate.conditionCheckFailed': '条件校验未通过',

  // 子契约配置校验失败提示（{0} agent 名称 / {1} 子契约编码 / {2} tab 名称 / {3} 行号 / {4} 错误文案）
  'demandReview.validate.subContractConfigFailed': '「{0}」{1} · {2} 第 {3} 条：{4}',
  // 下一条的文案贴切性待确认（懒挂载未点开的 tab 也会命中），见 constants.js 的 INTEGRATION_PENDING.IP_17
  'demandReview.validate.subContractConfigUnverified':
    '「{0}」{1} · {2} 的配置尚未校验，请切回该 Agent 确认后再提交',

  // 按 agent 的修改原因内联输入框。标签 / placeholder / 为空校验复用上方既有的
  // demandReview.field.modifyReason / placeholder.modifyReason / validate.modifyReasonRequired
  // 三条 key；下面两条是本次新增（弹框已删除，原 demandReview.modal.modifyReasonTitle 随之移除）
  // 提交校验未通过的汇总提示（{0} 为「、」连接的 agent 名称列表）
  'demandReview.validate.agentModifyReasonRequired': '「{0}」存在人工修改，请填写修改原因',
  'demandReview.hint.modifyReason':
    '检测到人工修改了接入方式 / 接入 CP 点 / 子契约字段，请说明修改原因',
  // ===== 本批新增 END =====
}

const ROLE_KEY = {
  [ROLE.BUSINESS_USER]: 'demandReview.role.businessUser',
  [ROLE.REVIEWER_PRODUCT]: 'demandReview.role.reviewerProduct',
  [ROLE.REVIEWER_STRATEGY]: 'demandReview.role.reviewerStrategy',
  [ROLE.REVIEWER_QA]: 'demandReview.role.reviewerQa',
  [ROLE.REVIEWER_OPERATION]: 'demandReview.role.reviewerOperation',
}

const ROLE_SHORT_KEY = {
  [ROLE.BUSINESS_USER]: 'demandReview.roleShort.businessUser',
  [ROLE.REVIEWER_PRODUCT]: 'demandReview.roleShort.reviewerProduct',
  [ROLE.REVIEWER_STRATEGY]: 'demandReview.roleShort.reviewerStrategy',
  [ROLE.REVIEWER_QA]: 'demandReview.roleShort.reviewerQa',
  [ROLE.REVIEWER_OPERATION]: 'demandReview.roleShort.reviewerOperation',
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

// 角色全称，未知角色原样返回
export function roleLabel(role) {
  const key = ROLE_KEY[role]
  return key ? t(key) : role
}

// 角色简称，未知角色原样返回
export function roleShortLabel(role) {
  const key = ROLE_SHORT_KEY[role]
  return key ? t(key) : role
}
