import {
  STATUS,
  FLOW_SEQUENCE,
  ROLE,
  PERMISSION_ROLE_MAP,
  REASON_MAX_LEN,
  PLACEHOLDER,
  GOVERNMENT_SUBSIDY_JOB_TYPE,
  PAY_ROUTING_OVERSEAS_AGENT_FALLBACK,
  AGENT_GENERATED_FLAG,
  MODULE_FIELD_MAP,
  OFFLINE_COLLABORATION_ROLES,
} from './constants'
import { t } from './locale'

/**
 * 权限码数组 → 去重稳定角色集合
 * 未知码/空/undefined → []
 */
export function identifyRoles(permissions) {
  if (!Array.isArray(permissions) || permissions.length === 0) return []
  const seen = new Set()
  const roles = []
  for (const item of permissions) {
    const code = item && item.code
    const role = PERMISSION_ROLE_MAP[code]
    if (role && !seen.has(role)) {
      seen.add(role)
      roles.push(role)
    }
  }

  // return [
  //   // "BUSINESS_USER",
  //   // "REVIEWER_PRODUCT",
  //   "REVIEWER_STRATEGY",
  //   // 'REVIEWER_QA',
  // ]
  return roles
}

/**
 * 空/空白/null/undefined → '-'，否则字符串化
 */
export function formatValue(v) {
  if (v === null || v === undefined) return PLACEHOLDER
  const str = String(v)
  if (str.trim() === '') return PLACEHOLDER
  return str
}

/**
 * 映射为 FLOW_SEQUENCE.indexOf
 * COMPLETED → 全完成态（返回 FLOW_SEQUENCE.length - 1，即最后一步索引）
 * TERMINATED → 终止态（返回 -1）
 */
export function statusToStageIndex(status) {
  if (status === STATUS.TERMINATED) return -1
  if (status === STATUS.COMPLETED) return FLOW_SEQUENCE.length - 1
  const idx = FLOW_SEQUENCE.indexOf(status)
  return idx
}

/**
 * trim 后非空为 true
 */
export function shouldLoadDetail(jobCode) {
  if (jobCode === null || jobCode === undefined) return false
  return String(jobCode).trim().length > 0
}

/**
 * 阶段操作角色矩阵
 */
const STAGE_OPERATE_ROLES = {
  [STATUS.AGENT_REVIEWED]: [ROLE.REVIEWER_PRODUCT],
  [STATUS.REVIEW_CONCLUSION]: [ROLE.BUSINESS_USER, ROLE.REVIEWER_PRODUCT, ROLE.REVIEWER_STRATEGY],
  [STATUS.DEV]: [ROLE.BUSINESS_USER],
  [STATUS.TEST]: [ROLE.REVIEWER_QA],
  // 生产验证含策略：命中支付路由 agent 时该阶段需要「审批员-策略」确认
  // （见 getVerifyConfirmParties），不放进来策略角色看不到操作区、无从确认。
  // 未命中支付路由 agent 时策略不在参与方里，操作区对他只是没有可点的确认按钮，不影响他人
  [STATUS.VERIFY]: [ROLE.REVIEWER_PRODUCT, ROLE.REVIEWER_STRATEGY, ROLE.REVIEWER_QA],
}

/**
 * roles 与阶段操作角色集合有交集
 */
export function canOperateStage(roles, status) {
  if (!Array.isArray(roles) || roles.length === 0) return false
  const allowed = STAGE_OPERATE_ROLES[status]
  if (!allowed) return false
  return roles.some((r) => allowed.includes(r))
}

/**
 * 生产验证阶段的确认参与方（基线）：审批员-产品、审批员-QA
 * 命中支付路由 agent 时追加「审批员-策略」，见 getVerifyConfirmParties
 */
const BASE_VERIFY_CONFIRM_PARTIES = [ROLE.REVIEWER_PRODUCT, ROLE.REVIEWER_QA]

// 可见风控内部产品 PRD 的角色（业务用户不在内）
const INTERNAL_PRD_VISIBLE_ROLES = [
  ROLE.REVIEWER_PRODUCT,
  ROLE.REVIEWER_STRATEGY,
  ROLE.REVIEWER_QA,
  ROLE.REVIEWER_OPERATION,
]

/**
 * 生产验证阶段的确认参与方
 *
 * 命中支付路由 agent 时追加「审批员-策略」，判定复用评审结论阶段那套 needOperationConfirm
 * （同一个 qconfig 配置项、同一套 agentCode / agentName 命中规则），两个阶段追加的角色不同：
 * 评审结论追加运营，生产验证追加策略。
 * 策略插在产品之后、QA 之前：QA 的确认有「话术全确认」前置，排在最后更符合实际操作顺序。
 *
 * 面板渲染与 canForward 的推进判定共用本函数，避免两处各写一份判定而漂移。
 */
export function getVerifyConfirmParties(detail, payRoutingAgent) {
  // 通知配置可用时以它为准：need* 为 true 的角色才需要确认（见 isRoleRequiredByNotify）
  if (hasNotifyConfig(detail)) {
    return [ROLE.REVIEWER_PRODUCT, ROLE.REVIEWER_STRATEGY, ROLE.REVIEWER_QA].filter((role) =>
      isRoleRequiredByNotify(detail, role)
    )
  }
  if (!needOperationConfirm(detail, payRoutingAgent)) return BASE_VERIFY_CONFIRM_PARTIES
  return [ROLE.REVIEWER_PRODUCT, ROLE.REVIEWER_STRATEGY, ROLE.REVIEWER_QA]
}

/**
 * 角色 → getNotifyConfig 返回体中的「下一步是否需要该角色确认」布尔字段
 * （CampaignV2NotifyConfigResponse：nextStatus + needBusinessUser / needProduct / needStrategy /
 * needOperation / needQa）。返回的是推进到 nextStatus 所需的确认，只对当前阶段有意义
 */
const NOTIFY_NEED_FIELD = {
  [ROLE.BUSINESS_USER]: 'needBusinessUser',
  [ROLE.REVIEWER_PRODUCT]: 'needProduct',
  [ROLE.REVIEWER_STRATEGY]: 'needStrategy',
  [ROLE.REVIEWER_OPERATION]: 'needOperation',
  [ROLE.REVIEWER_QA]: 'needQa',
}

/**
 * detail 上是否挂着通知配置（由 demand-review/index.jsx 的 loadDetail 挂载）
 * 拉取失败 / 非评审结论与生产验证阶段时为 null，此时各方确认回落到原先的固定角色
 */
export function hasNotifyConfig(detail) {
  return !!(detail && detail.notifyConfig && typeof detail.notifyConfig === 'object')
}

/**
 * 该角色是否需要确认：返回体中对应的 need* 为 true 即需要。
 * 配置缺失或角色无对应字段时返回 false，调用方应先用 hasNotifyConfig 分流
 */
export function isRoleRequiredByNotify(detail, role) {
  const field = NOTIFY_NEED_FIELD[role]
  const cfg = detail && detail.notifyConfig
  return !!(field && cfg && cfg[field] === true)
}

/**
 * 评审结论阶段的确认参与方
 * - 通知配置可用：各角色按返回体的 need* 布尔值决定是否在内，
 *   含运营——不再只看支付路由 agent 是否命中
 * - 配置缺失：保持原先的固定角色 + 支付路由命中时追加运营
 * 面板渲染与 canForward 的推进判定共用本函数
 */
export function getConclusionConfirmParties(detail, payRoutingAgent) {
  if (hasNotifyConfig(detail)) {
    return [
      ROLE.BUSINESS_USER,
      ROLE.REVIEWER_PRODUCT,
      ROLE.REVIEWER_STRATEGY,
      ROLE.REVIEWER_OPERATION,
    ].filter((role) => isRoleRequiredByNotify(detail, role))
  }
  const base = [ROLE.BUSINESS_USER, ROLE.REVIEWER_PRODUCT, ROLE.REVIEWER_STRATEGY]
  return needOperationConfirm(detail, payRoutingAgent)
    ? [...base, ROLE.REVIEWER_OPERATION]
    : base
}

/**
 * 回退/终止属于破坏性操作
 * 需求评审仅产品可操作，评审结论、接入开发仅业务和产品可操作
 * 接入测试、生产验证：策略不可回退/终止
 * 其他阶段保持原有可见性
 */
const DESTRUCTIVE_ACTION_ROLES = {
  [STATUS.AGENT_REVIEWED]: [ROLE.REVIEWER_PRODUCT],
  [STATUS.REVIEW_CONCLUSION]: [ROLE.BUSINESS_USER, ROLE.REVIEWER_PRODUCT],
  [STATUS.DEV]: [ROLE.BUSINESS_USER, ROLE.REVIEWER_PRODUCT],
  [STATUS.TEST]: [ROLE.BUSINESS_USER, ROLE.REVIEWER_PRODUCT, ROLE.REVIEWER_QA],
  [STATUS.VERIFY]: [ROLE.BUSINESS_USER, ROLE.REVIEWER_PRODUCT, ROLE.REVIEWER_QA],
}

/**
 * 风控内部产品 PRD 的可见性：产品 / 策略 / QA / 运营任一审批角色可见，纯业务用户不可见。
 * 同时具备业务与审批角色时按审批角色算（可见）。
 * 只管「角色」这一维，「哪个阶段展示」由调用方判定（当前仅评审结论阶段）
 */
export function canViewInternalPrd(roles) {
  if (!Array.isArray(roles) || roles.length === 0) return false
  return roles.some((r) => INTERNAL_PRD_VISIBLE_ROLES.includes(r))
}

export function canOperateDestructiveAction(roles, status) {
  const allowed = DESTRUCTIVE_ACTION_ROLES[status]
  if (!allowed) return true
  if (!Array.isArray(roles) || roles.length === 0) return false
  return roles.some((r) => allowed.includes(r))
}

/**
 * 非空 agents → 一一对应 Tab 列表（无重复遗漏）
 */
export function buildReviewTabs(agents) {
  if (!Array.isArray(agents) || agents.length === 0) return []
  return agents.map((agent) => ({
    key: agent.agentCode,
    label: agent.agentName || agent.agentCode,
  }))
}

/**
 * 网关对接下游服务：每种服务需要的字段
 * key 与前端定义的 service code（riskInCard 一致）保持一致
 */
const GATEWAY_SERVICE_FIELDS = {
  tenant_risk: ['tenantCode', 'accessPoint'],
  risk_label: ['requestNo'],
  hotel: ['accessPoint'],
  infosec: ['businessName'],
  userprofile: ['businessName'],
}

/**
 * 单行网关下游数据完整性校验，返回缺失字段中文名数组（空数组即通过）
 */
function validateGatewayDownstreamRow(row) {
  const missing = []
  if (!row || !row.service) {
    missing.push(t('demandReview.field.gatewayService'))
    return missing
  }
  const need = GATEWAY_SERVICE_FIELDS[row.service] || []
  const labelMap = {
    tenantCode: t('demandReview.field.gatewayTenantCode'),
    accessPoint: t('demandReview.field.gatewayAccessPoint'),
    businessName: t('demandReview.field.gatewayBusinessName'),
    requestNo: t('demandReview.field.gatewayRequestNo'),
  }
  need.forEach((k) => {
    const v = row[k]
    if (v === undefined || v === null || String(v).trim() === '') {
      missing.push(labelMap[k] || k)
    }
  })
  return missing
}

/**
 * accessRiskControl === true 的 Agent 必填项校验
 * - 接入方式非空
 * - CP 点模式下：不校验接入配置
 * - 统一网关模式下：至少 1 行下游服务，且每行对应字段必填
 * 返回 { agentCode, missingFields: string[] }[]
 */
export function validateReview(agents) {
  if (!Array.isArray(agents) || agents.length === 0) return []
  const result = []
  for (const agent of agents) {
    if (agent.accessRiskControl !== true) continue
    const missingFields = []
    const conclusion =
      agent.conclusion && typeof agent.conclusion === 'object' ? agent.conclusion : {}
    const methods = Array.isArray(conclusion.accessMethods) ? conclusion.accessMethods : []
    if (methods.length === 0) {
      missingFields.push(t('demandReview.field.accessMethods'))
    }

    const isGateway = methods.includes('UNIFIED_GATEWAY')
    if (!isGateway) {
      // CP 点：接入配置不做必填校验
    } else {
      const list = Array.isArray(conclusion.downstreams) ? conclusion.downstreams : []
      if (list.length === 0) {
        missingFields.push(t('demandReview.section.gatewayDownstream'))
      } else {
        list.forEach((row, idx) => {
          const rowMissing = validateGatewayDownstreamRow(row)
          rowMissing.forEach((f) => missingFields.push(`#${idx + 1} ${f}`))
        })
      }
    }

    if (missingFields.length > 0) {
      result.push({ agentCode: agent.agentCode, missingFields })
    }
  }
  return result
}

/**
 * 派生「已确认/待确认」
 */
export function deriveConfirmStatus(stageConfirmations, stage, role) {
  const stageData = stageConfirmations && stageConfirmations[stage]
  const roleData = stageData && stageData.confirmations && stageData.confirmations[role]
  if (roleData && roleData.confirmedAt) {
    return {
      confirmed: true,
      operatorName: roleData.operatorName,
      confirmedAt: roleData.confirmedAt,
    }
  }
  return { confirmed: false }
}

/**
 * 可加签的确认行：审批员-策略、审批员-运营
 */
const COUNTERSIGNABLE_ROLES = [ROLE.REVIEWER_STRATEGY, ROLE.REVIEWER_OPERATION]

/**
 * role 是否属于 Countersignable_Row（策略 / 运营）
 */
export function canCountersignRole(role) {
  return COUNTERSIGNABLE_ROLES.includes(role)
}

/**
 * 从 Confirmation_Record 派生加签/确认状态，与 deriveConfirmStatus 互补
 * - confirmedAt 有值           → Confirmed_State（confirmed:true）
 * - operatorName 有值且未确认  → Countersigned_Unconfirmed_State（countersigned:true, confirmed:false）
 * - 两者皆空                   → 初始未加签（均 false）
 * 返回 { confirmed, countersigned, operatorName }
 */
export function deriveCountersignInfo(stageConfirmations, stage, role) {
  const stageData = stageConfirmations && stageConfirmations[stage]
  const roleData = stageData && stageData.confirmations && stageData.confirmations[role]
  const operatorName = (roleData && roleData.operatorName) || ''
  const confirmed = !!(roleData && roleData.confirmedAt)
  const countersigned = !confirmed && !!operatorName
  return { confirmed, countersigned, operatorName }
}

/**
 * 加签入口整体可见性：
 * 含产品审批员 且 role 为可加签行 且 该行未确认时返回 true
 */
export function canShowCountersignEntry(roles, stageConfirmations, stage, role) {
  if (!Array.isArray(roles) || !roles.includes(ROLE.REVIEWER_PRODUCT)) return false
  if (!canCountersignRole(role)) return false
  const info = deriveCountersignInfo(stageConfirmations, stage, role)
  return !info.confirmed
}

/**
 * 角色 → confirm 的 role 常量
 */
export function roleToConfirmParam(role) {
  return role
}

/**
 * 本方已确认则 true
 */
export function isConfirmDisabled(stageConfirmations, stage, role) {
  const status = deriveConfirmStatus(stageConfirmations, stage, role)
  return status.confirmed
}

/**
 * requestCount > 0 且 passCount === requestCount → true
 */
export function isAutoPassed(requestCount, passCount) {
  return requestCount > 0 && passCount === requestCount
}

/**
 * 自动通过 || passed === true
 */
export function isFinallyPassed(testCase) {
  if (!testCase) return false
  if (isAutoPassed(testCase.requestCount, testCase.passCount)) return true
  return testCase.passed === true
}

/**
 * 测试 / 验证用例分组（一个子契约）的整体状态，驱动用例页签的着色与徽标
 * - empty：未配置用例
 * - pass：全部用例最终通过（isFinallyPassed）
 * - fail：存在未通过或未测试的用例
 * @returns {{ status: 'empty'|'pass'|'fail', passed: number, total: number }}
 */
export function resolveCaseGroupStatus(group) {
  const cases = group && Array.isArray(group.cases) ? group.cases.filter(Boolean) : []
  const total = cases.length
  const passed = cases.filter((c) => isFinallyPassed(c)).length
  if (total === 0) return { status: 'empty', passed, total }
  return { status: passed === total ? 'pass' : 'fail', passed, total }
}

/**
 * 单个可选校验指标（属性校验 / 越权校验）是否通过
 *
 * 「未配置则默认通过」就落在这里：该指标的请求总量为 0 / 空 / 非数，说明这条用例
 * 压根没配这类校验，没有可判定的样本，按产品口径视作通过——而不是按「0 个通过 / 0 个请求」
 * 算出一个 0% 把用例卡死。
 * 与契约校验的 isAutoPassed 刻意不同：契约校验必须真的跑过请求才算通过（requestCount > 0），
 * 它不是可选项。
 */
export function isOptionalMetricPassed(requestCount, passCount) {
  const total = Number(requestCount) || 0
  if (total <= 0) return true
  return (Number(passCount) || 0) === total
}

/**
 * 生产验证阶段的自动通过判定：契约校验 & 属性校验 & 越权校验三项通过率都为 100%
 *
 * 入参是 monitorCounter 返回的单条计数，字段取自后端 schema：
 * requestCount / passCount（契约校验）、attrRequestCount / attrPassCount（属性校验）、
 * authRequestCount / authPassCount（越权校验）。
 * 未配置属性校验 / 越权校验的那一项默认通过（见 isOptionalMetricPassed）。
 */
export function isAllMetricsPassed(counter) {
  if (!counter) return false
  if (!isAutoPassed(Number(counter.requestCount) || 0, Number(counter.passCount) || 0)) return false
  if (!isOptionalMetricPassed(counter.attrRequestCount, counter.attrPassCount)) return false
  if (!isOptionalMetricPassed(counter.authRequestCount, counter.authPassCount)) return false
  return true
}

/**
 * true/false/null → 「已通过/未通过/未标记」
 */
export function verifyStatusLabel(passed) {
  if (passed === true) return t('demandReview.verify.passed')
  if (passed === false) return t('demandReview.verify.failed')
  return t('demandReview.verify.unmarked')
}

/**
 * 筛 needAdjust === true 接入点
 */
export function filterScriptChanges(complaintHandling) {
  if (!Array.isArray(complaintHandling)) return []
  return complaintHandling.filter((item) => item && item.needAdjust === true)
}

/**
 * 全部 needAdjust 接入点已被 QA 确认
 */
export function canQaVerifyConfirm(detail) {
  // if (!detail || !detail.review || !Array.isArray(detail.review.agents)) return true
  // const agents = detail.review.agents
  // for (const agent of agents) {
  //   if (!Array.isArray(agent.complaintHandling)) continue
  //   for (const item of agent.complaintHandling) {
  //     if (item.needAdjust === true && !item.qaConfirmed) {
  //       return false
  //     }
  //   }
  // }
  return true
}

/**
 * 客诉处理 / 风控请求参数展示规则：
 * - CP 点模式（不含 UNIFIED_GATEWAY）→ 展示
 * - 统一网关模式 → 仅当下游存在金融租户 finance 时才展示
 */
export function shouldShowComplaintHandling(agent) {
  if (!agent) return false
  const c = agent.conclusion || {}
  const methods = Array.isArray(c.accessMethods) ? c.accessMethods : []
  const isGateway = methods.includes('UNIFIED_GATEWAY')
  if (!isGateway) return true
  const downstreams = Array.isArray(c.downstreams) ? c.downstreams : []
  return downstreams.some((d) => d && d.tenantCode === 'finance')
}

/**
 * 需求级别的风控请求参数展示：任一 accessRiskControl agent 满足 shouldShowComplaintHandling 即可
 */
export function shouldShowRiskParams(detail) {
  const agents = detail && detail.review && detail.review.agents
  if (!Array.isArray(agents) || agents.length === 0) return false
  return agents.some(
    (a) => a && a.accessRiskControl === true && shouldShowComplaintHandling(a)
  )
}

/**
 * 需求评审阶段：收集「是否接入风控」还没有结论的 agent 名称
 *
 * 该结论由解决方案 agent 生成，生成中时字段为 null。这时点下一步会带着空结论进评审结论阶段，
 * 后续环节无从判断要不要接入，所以把它作为必填项挡在下一步之前（产品口径：这个字段有值就能下一步）。
 * agents 为空时返回空数组，保持原有放行行为——此时没有按 agent 的评审信息可判
 * @returns {string[]} agent 名称（取不到名称时回落 agentCode）
 */
export function collectAgentsMissingAccess(detail) {
  const agents = detail && detail.review && detail.review.agents
  if (!Array.isArray(agents)) return []
  return agents
    .filter((a) => a && a.accessRiskControl !== true && a.accessRiskControl !== false)
    .map((a) => a.agentName || a.agentCode || '')
}

/**
 * 需求评审阶段：收集 accessRiskControl 为 true 且接入方式为 CP 点，
 * 各组接入配置（accessConfigs[].suggestedSubContracts）中未发布（subContracts 里 published !== true）的项
 * - 统一网关（UNIFIED_GATEWAY）不参与该校验
 * - 只看当前实际勾选的子契约，避免把「历史勾过又取消」残留在 subContracts 的项误判为未发布
 * 返回 [{ agentCode, agentName, subContractCode }]
 */
export function collectUnpublishedSubContracts(detail) {
  const agents = detail && detail.review && detail.review.agents
  if (!Array.isArray(agents)) return []
  const result = []
  for (const agent of agents) {
    if (!agent || agent.accessRiskControl !== true) continue
    const conclusion = agent.conclusion || {}
    const methods = Array.isArray(conclusion.accessMethods) ? conclusion.accessMethods : []
    // 仅 CP 点接入方式参与「子契约发布」校验；统一网关跳过
    if (!methods.includes('CP_POINT')) continue
    // 汇总多组 accessConfigs 下所有选中的子契约 code
    const configs = Array.isArray(conclusion.accessConfigs) ? conclusion.accessConfigs : []
    const selectedCodes = configs.reduce((acc, cfg) => {
      const codes = Array.isArray(cfg && cfg.suggestedSubContracts)
        ? cfg.suggestedSubContracts.filter(Boolean)
        : []
      return acc.concat(codes)
    }, [])
    if (selectedCodes.length === 0) continue
    const subs = Array.isArray(conclusion.subContracts) ? conclusion.subContracts : []
    const subByCode = new Map()
    subs.forEach((s) => {
      if (s && s.subContractCode) subByCode.set(s.subContractCode, s)
    })
    // 多组接入配置间可能勾选到同一子契约，去重后再判断发布状态
    for (const code of Array.from(new Set(selectedCodes))) {
      const sc = subByCode.get(code)
      if (!sc || sc.published !== true) {
        result.push({
          agentCode: agent.agentCode,
          agentName: agent.agentName || agent.agentCode,
          subContractCode: code,
        })
      }
    }
  }
  return result
}

/**
 * 二期后部分需求未走 agent，详情接口返回的 testCaseGroups 为 null，
 * 页面拿不到任何分组 → 分组 Card 与「新增测试用例」按钮都不渲染。
 * 这里按评审结论里实际勾选的子契约派生出一份空分组，让 QA 能手工补用例。
 * - 跳过 accessRiskControl !== true 的 agent（与 collectUnpublishedSubContracts 口径一致，
 *   避免「曾接入后改为不接入」残留的 accessConfigs 造出幽灵分组）
 * - 不按 accessMethods 过滤：非 agent 链路的数据该字段可能为空，
 *   以 accessConfigs[].suggestedSubContracts 有无为唯一准绳
 * - 按 subContractCode 去重，先出现者胜
 * - agentSource 按 subContractCode 从 review.riskParams[] 继承，取不到则 null
 * 返回 [] 或
 * [{ subContractCode, eventPoint, collectStartTime, collectEndTime, cases, monitorId, agentSource }]
 */
export function buildInitialTestCaseGroups(review) {
  if (!review || typeof review !== 'object') return []
  const agents = Array.isArray(review.agents) ? review.agents : []
  if (agents.length === 0) return []

  const riskParams = Array.isArray(review.riskParams) ? review.riskParams : []
  const agentSourceByCode = new Map()
  riskParams.forEach((p) => {
    if (p && p.subContractCode && p.agentSource) {
      agentSourceByCode.set(p.subContractCode, p.agentSource)
    }
  })

  const seen = new Set()
  const groups = []
  for (const agent of agents) {
    if (!agent || agent.accessRiskControl !== true) continue
    const conclusion =
      agent.conclusion && typeof agent.conclusion === 'object' ? agent.conclusion : {}
    const configs = Array.isArray(conclusion.accessConfigs) ? conclusion.accessConfigs : []
    for (const cfg of configs) {
      const codes = Array.isArray(cfg && cfg.suggestedSubContracts) ? cfg.suggestedSubContracts : []
      for (const raw of codes) {
        // 空串 / 空白 / 非字符串的 code 跳过，避免渲染出空 Tag 分组
        if (typeof raw !== 'string') continue
        const code = raw.trim()
        if (!code || seen.has(code)) continue
        seen.add(code)
        groups.push({
          subContractCode: code,
          eventPoint: (cfg && cfg.eventPoint) || conclusion.eventPoint || null,
          collectStartTime: null,
          collectEndTime: null,
          cases: [],
          monitorId: null,
          agentSource: agentSourceByCode.get(code) || null,
        })
      }
    }
  }
  return groups
}

/**
 * 接入测试阶段的测试用例分组数据源兜底
 * - 已有非空 testCaseGroups → 原样返回该引用，绝不覆盖后端数据
 * - null / undefined / 空数组 → 按评审结论派生空分组
 */
export function resolveTestCaseGroups(detail) {
  const groups = detail && detail.testCaseGroups
  if (Array.isArray(groups) && groups.length > 0) return groups
  return buildInitialTestCaseGroups(detail && detail.review)
}

/**
 * 解析支付路由 agent 标识
 * 值来自 qconfig home 的 PAY_ROUTING_OVERSEAS_AGENT，可能是 agentCode 也可能是 agentName
 * 未配置 / 非字符串 / 空白时回落兑底值
 */
export function resolvePayRoutingAgent(configValue) {
  if (typeof configValue !== 'string') return PAY_ROUTING_OVERSEAS_AGENT_FALLBACK
  const trimmed = configValue.trim()
  return trimmed || PAY_ROUTING_OVERSEAS_AGENT_FALLBACK
}

/**
 * 本次评审是否调用了「支付路由」agent
 * 配置值可为 agentCode 或 agentName，两者任一命中即生效
 *
 * 这是三处分支的共同判定依据，各自要做的事不同，故按语义单独命名：
 * ① 评审结论阶段追加「审批员-运营」确认（needOperationConfirm）
 * ② 生产验证阶段追加「审批员-策略」确认（getVerifyConfirmParties）
 * ③ 需求详情上方展示离线账单抛送提示（视图层直接调用本函数）
 */
export function isPayRoutingAgentInvolved(detail, payRoutingAgent) {
  const agents = detail && detail.review && detail.review.agents
  if (!Array.isArray(agents)) return false
  const target = resolvePayRoutingAgent(payRoutingAgent)
  return agents.some((a) => a && (a.agentCode === target || a.agentName === target))
}

/**
 * 评审结论阶段是否需要运营确认环节
 * 命中条件：本次评审调用了「支付路由」agent
 */
export function needOperationConfirm(detail, payRoutingAgent) {
  return isPayRoutingAgentInvolved(detail, payRoutingAgent)
}

/**
 * PRD 是否还在解析中
 *
 * 需求级 agentReviewStatus 与单个 agent 的 parseStatus 任一为 GENERATING 都算解析中。
 * 解析没完时提交评审，后端拿不到解析出的需求字段，评审方案生成必然失败，
 * 所以草稿态要用它挡住「提交评审」
 */
export function isPrdParsing(detail) {
  if (!detail) return false
  if (detail.agentReviewStatus === 'GENERATING') return true
  const results = Array.isArray(detail.agentPrdParseResults) ? detail.agentPrdParseResults : []
  return results.some((r) => r && r.parseStatus === 'GENERATING')
}

/**
 * 分阶段推进闸门
 * DRAFT：PRD 解析完成
 * REVIEW_CONCLUSION：三方全确认
 * TEST：用例全通过
 * VERIFY：双方 + 话术全确认
 * 其他：true
 */
export function canForward(status, detail, payRoutingAgent) {
  if (!detail) return false

  // 草稿态：PRD 还在解析就不放行，否则评审方案生成会失败
  if (status === STATUS.DRAFT && isPrdParsing(detail)) return false
  // 通知配置说明当前状态无法推进（nextStatus 为空）时直接不可推进；
  // 否则参与方为空会被 every() 判为全部确认，把按钮放开
  if (
    (status === STATUS.REVIEW_CONCLUSION || status === STATUS.VERIFY) &&
    hasNotifyConfig(detail) &&
    !detail.notifyConfig.nextStatus
  ) {
    return false
  }

  if (status === STATUS.REVIEW_CONCLUSION) {
    const stageConf =
      detail.stageConfirmations && detail.stageConfirmations[STATUS.REVIEW_CONCLUSION]
    const confirmations = stageConf && stageConf.confirmations
    if (!confirmations) return false
    // 各方确认：参与方与面板共用 getConclusionConfirmParties（need* 为 true 的角色才需要确认）
    const parties = getConclusionConfirmParties(detail, payRoutingAgent)
    return parties.every((role) => confirmations[role] && confirmations[role].confirmedAt)
  }

  if (status === STATUS.TEST) {
    const groups = detail.testCaseGroups
    if (!Array.isArray(groups)) return false
    for (const group of groups) {
      if (!Array.isArray(group.cases)) continue
      for (const tc of group.cases) {
        if (!isFinallyPassed(tc)) return false
      }
    }
    return true
  }

  if (status === STATUS.VERIFY) {
    // 生产验证用例全部通过
    const groups = detail.verifyCaseGroups
    if (!Array.isArray(groups)) return false
    for (const group of groups) {
      if (!Array.isArray(group.cases)) continue
      for (const vc of group.cases) {
        if (!isFinallyPassed(vc)) return false
      }
    }
    // 各方确认：参与方与面板共用 getVerifyConfirmParties，
    // 命中支付路由 agent 时「审批员-策略」也在其中，缺它同样不能推进
    const stageConf = detail.stageConfirmations && detail.stageConfirmations[STATUS.VERIFY]
    const confirmations = stageConf && stageConf.confirmations
    if (!confirmations) return false
    const parties = getVerifyConfirmParties(detail, payRoutingAgent)
    const allPartiesConfirmed = parties.every(
      (role) => confirmations[role] && confirmations[role].confirmedAt
    )
    if (!allPartiesConfirmed) return false
    // 话术全确认
    return canQaVerifyConfirm(detail)
  }

  return true
}

/**
 * REVIEW_CONCLUSION 全不接入 → COMPLETED，否则 DEV
 */
export function nextForwardStatus(detail) {
  if (!detail || !detail.review || !Array.isArray(detail.review.agents)) return STATUS.DEV
  const agents = detail.review.agents
  if (agents.length === 0) return STATUS.DEV
  const allNotAccess = agents.every((a) => a.accessRiskControl === false)
  return allNotAccess ? STATUS.COMPLETED : STATUS.DEV
}

/**
 * 底部主流程操作条（下一步 / 回退 / 终止 / 转线下）是否展示
 *
 * 排除三类终态（COMPLETED / TERMINATED / OFFLINE_COMPLETED），
 * 以及线下跟进中——该阶段的操作（编辑跟进信息、保存结论、完成）都在面板内，
 * 主流程的「下一步」在旁支里没有语义
 */
export function canShowFlowActions(status) {
  return (
    status !== STATUS.COMPLETED &&
    status !== STATUS.TERMINATED &&
    status !== STATUS.OFFLINE_FOLLOWUP &&
    status !== STATUS.OFFLINE_COMPLETED
  )
}

/* ------------------------------------------------------------------ *
 * 线下跟进分支（转线下人工）
 * ------------------------------------------------------------------ */

/**
 * 线下跟进的多方确认参与方：**审批员-产品（恒含）** + 转线下时勾选的协作角色
 *
 * 产品恒在内是后端口径：api.json 的 `CampaignV2OfflineRequest.collaborationRoles`
 * 写明「选填；转线下默认需要产品确认，所选协作角色也需确认」。
 * 产品不在 OFFLINE_COLLABORATION_ROLES 里——那份常量是转线下弹窗的**可勾选项**，
 * 产品是固定参与方、不可勾选，两件事不要混为一谈：少了这一行，
 * 产品在界面上没有确认入口，而前端又会判成「均已确认」放开「完成线下接入」，
 * 后端随即以「结论未填写或确认未完成」拒绝。
 *
 * 勾选的角色按 OFFLINE_COLLABORATION_ROLES 的顺序归一，使确认行的顺序稳定、
 * 不随后端下发顺序抖动；下发了常量之外的角色一并保留在末尾，不静默丢弃。
 * 后端若把产品回写进 collaborationRoles，这里也只会出现一次
 */
export function getOfflineConfirmParties(detail) {
  const raw = detail && detail.offlineHandling && detail.offlineHandling.collaborationRoles
  const picked = new Set((Array.isArray(raw) ? raw : []).filter(Boolean))
  const ordered = OFFLINE_COLLABORATION_ROLES.filter((r) => picked.has(r))
  const extra = [...picked].filter(
    (r) => r !== ROLE.REVIEWER_PRODUCT && !OFFLINE_COLLABORATION_ROLES.includes(r)
  )
  return [ROLE.REVIEWER_PRODUCT, ...ordered, ...extra]
}

/**
 * 当前登录人是否为线下跟进人
 *
 * 比对口径由后端确认：跟进人取 `offlineHandling.owner.eid`，当前登录人取 `userInfo.employeeNo`。
 * 两者不同名但同源——这个项目里 userInfo 的 eid 与后端的 owner.eid 不是同一套标识，
 * 别改回按 eid 比 eid。任一侧缺失即 false，不靠「两边都空」判成相等
 */
export function isOfflineOwner(detail, userInfo) {
  const owner = detail && detail.offlineHandling && detail.offlineHandling.owner
  const ownerEid = owner && owner.eid
  const myEmployeeNo = userInfo && userInfo.employeeNo
  if (!ownerEid || !myEmployeeNo) return false
  return String(ownerEid).trim() === String(myEmployeeNo).trim()
}

/**
 * 线下接入结论是否已保存：以结论类型为准（说明与附件都可为空）
 */
export function isOfflineConclusionSaved(detail) {
  const conclusion = detail && detail.offlineHandling && detail.offlineHandling.conclusion
  return !!(conclusion && conclusion.type)
}

/**
 * 参与方是否已全部确认（产品 + 勾选的协作角色，见 getOfflineConfirmParties）
 *
 * parties 恒含产品、不会为空，这里的空数组判断只作兜底：
 * every() 对空数组返回 true，真空掉会把「完成」按钮放开
 */
export function isOfflineAllConfirmed(detail) {
  const parties = getOfflineConfirmParties(detail)
  if (parties.length === 0) return false
  const stageConfirmations = detail && detail.stageConfirmations
  return parties.every(
    (role) => deriveConfirmStatus(stageConfirmations, STATUS.OFFLINE_FOLLOWUP, role).confirmed
  )
}

/**
 * 能否编辑线下跟进信息与线下接入结论：线下跟进中阶段的跟进人本人或审批员-产品
 *
 * 注：detail.offlinePermissions 是后端下发的 Map<string, boolean>，但键名未发布，
 * 本期不消费（见 INTEGRATION_PENDING 与 .agents/tasks/demand-phase4/plan.md）。
 * 后端给出键名后应改为以它为准、本函数退为兜底
 */
export function canEditOfflineFollowup(detail, roles, userInfo) {
  if (!detail || detail.status !== STATUS.OFFLINE_FOLLOWUP) return false
  if (isOfflineOwner(detail, userInfo)) return true
  return Array.isArray(roles) && roles.includes(ROLE.REVIEWER_PRODUCT)
}

/**
 * 能否点「完成线下接入」：后端口径为「当前跟进人 + 结论已保存 + 所有协作角色已确认」，
 * 三条缺一不可，且完成权限只给跟进人（产品也不行）
 */
export function canCompleteOffline(detail, userInfo) {
  if (!detail || detail.status !== STATUS.OFFLINE_FOLLOWUP) return false
  if (!isOfflineOwner(detail, userInfo)) return false
  return isOfflineConclusionSaved(detail) && isOfflineAllConfirmed(detail)
}


/**
 * trim 非空且长度 ≤ 500
 */
export function isReasonValid(reason) {
  if (reason === null || reason === undefined) return false
  const trimmed = String(reason).trim()
  return trimmed.length > 0 && trimmed.length <= REASON_MAX_LEN
}

/**
 * 按 operateAt 倒序、不增删
 */
export function sortLogsDesc(logs) {
  if (!Array.isArray(logs)) return []
  return [...logs].sort((a, b) => {
    const timeA = a && a.operateAt ? new Date(a.operateAt).getTime() : 0
    const timeB = b && b.operateAt ? new Date(b.operateAt).getTime() : 0
    return timeB - timeA
  })
}

// 后端 prdGenerateStatus -> 前端展示状态与提示
export function mapPrdGenerateStatus(prdGenerateStatus) {
  switch (prdGenerateStatus) {
    case 'GENERATING':
      return {
        status: 'generating',
        message: t('demandReview.prd.generatingTip'),
      }
    case 'FAILED':
      return { status: 'failed', message: t('demandReview.prd.failedTip') }
    case 'SUCCESS':
      return { status: 'success', message: '' }
    default:
      return { status: 'idle', message: '' }
  }
}

// 后端 agentReviewStatus -> 接入测试阶段的测试用例生成状态与提示
export function mapTestCaseGenerateStatus(agentReviewStatus) {
  switch (agentReviewStatus) {
    case 'GENERATING':
      return {
        status: 'generating',
        message: t('demandReview.testCase.generatingTip'),
      }
    case 'FAILED':
      return { status: 'failed', message: t('demandReview.testCase.failedTip') }
    case 'SUCCESS':
      return { status: 'success', message: '' }
    default:
      return { status: 'idle', message: '' }
  }
}

// 单个 agent 的评审方案生成状态（review.agents[i].reviewGenerateStatus）→ Tab 上的状态标签。
// 枚举 GENERATING / SUCCESS / PARTIAL_SUCCESS / FAILED；缺失或未知值返回 null，不展示标签
const REVIEW_GENERATE_TAG = {
  GENERATING: { color: 'processing', labelKey: 'demandReview.review.agentStatus.generating' },
  SUCCESS: { color: 'success', labelKey: 'demandReview.review.agentStatus.success' },
  PARTIAL_SUCCESS: { color: 'warning', labelKey: 'demandReview.review.agentStatus.partial' },
  FAILED: { color: 'error', labelKey: 'demandReview.review.agentStatus.failed' },
}

export function mapReviewGenerateTag(reviewGenerateStatus) {
  const meta = REVIEW_GENERATE_TAG[reviewGenerateStatus]
  return meta ? { color: meta.color, label: t(meta.labelKey) } : null
}

/**
 * 按 agent 汇总评审方案生成状态，返回各状态下的 agent 名称列表。
 * 一个需求可能调用多个 agent，整体状态不能只看一个字段：任一 agent 生成中即整体生成中，
 * 顶部提示与「重新评审」按钮都依据这里的结果，并在提示里点出具体是哪几个 agent
 */
export function summarizeReviewGenerate(agents) {
  const names = { generating: [], failed: [], partial: [] }
  ;(Array.isArray(agents) ? agents : []).forEach((a) => {
    if (!a) return
    const name = a.agentName || a.agentCode || ''
    if (a.reviewGenerateStatus === 'GENERATING') names.generating.push(name)
    else if (a.reviewGenerateStatus === 'FAILED') names.failed.push(name)
    else if (a.reviewGenerateStatus === 'PARTIAL_SUCCESS') names.partial.push(name)
  })
  return names
}

// 多选值的比较投影：取副本排序 + 去掉空值，使「勾掉再勾回同一组」不算改动
function sortedCodes(list) {
  return [...(Array.isArray(list) ? list : [])].filter(Boolean).sort()
}

/**
 * 单个 agent 的评审基线切片：只取用户点名的三类内容（接入方式 / 接入 CP 点 / 子契约字段），
 * 深拷贝成朴素值，后续对 agents state 的编辑污染不到它
 * - accessMethods 排序后存：接入方式是集合语义，重新勾选导致的顺序变化不算改动
 * - accessConfigs 保序映射 { eventPoint, subContracts }：多组接入点有序，增、删、改任一都算改动；
 *   组内 suggestedSubContracts 是多选，排序后比较
 * - downstreams 仅在统一网关模式下参与：CP 点模式下 buildReviewPayload 本就把它置 []，
 *   拿残留值比较会误判。网关模式下子契约挂在下游行上（见 collectSelectedSubContracts）
 * - 不比较 service / tenantCode / businessName / requestNo：它们不属于这三类
 */
export function snapshotAgentBaseline(agent) {
  const c = (agent && agent.conclusion) || {}
  const accessMethods = sortedCodes(c.accessMethods)
  const isGateway = accessMethods.includes('UNIFIED_GATEWAY')
  return {
    // 是否接入风控：改这一项等于换了整个方案，必然算人工修改
    accessRiskControl: agent && agent.accessRiskControl === true,
    // 客诉处理模块：承接方在 agent 层（complaintReceiver），逐接入点的调整标记在
    // complaintHandling（ComplaintScript = { eventPoint, needAdjust, scriptGroups }）。
    // 按接入点保序比较，不排序——它是按接入点的有序列表，不是集合语义。
    // scriptGroups（话术明细）不纳入：它不在本次口径列举的范围内
    complaintReceiver: (agent && agent.complaintReceiver) || '',
    complaintHandling: (Array.isArray(agent && agent.complaintHandling)
      ? agent.complaintHandling
      : []
    ).map((it) => ({
      eventPoint: (it && it.eventPoint) || '',
      needAdjust: !!(it && it.needAdjust),
    })),
    accessMethods,
    accessConfigs: (Array.isArray(c.accessConfigs) ? c.accessConfigs : []).map((cfg) => ({
      eventPoint: (cfg && cfg.eventPoint) || '',
      subContracts: sortedCodes(cfg && cfg.suggestedSubContracts),
    })),
    downstreams: isGateway
      ? (Array.isArray(c.downstreams) ? c.downstreams : []).map((d) => ({
          accessPoint: (d && d.accessPoint) || '',
          subContracts: sortedCodes(d && d.suggestedSubContracts),
        }))
      : [],
  }
}

/**
 * 评审基线快照，形状是「按 _tabKey 索引的 Map（朴素对象）」而不是按下标的数组：
 * 后端刷新后 agents 顺序若变化，按下标比较会把 A 的基线套到 B 身上。
 * 键用 _tabKey（`${agentCode || 'AGENT'}#${index}`）而不是 agentCode —— 后端 agentCode
 * 非必填且可能重复/为空，拿它索引会让两个同码 agent 互相覆盖
 * 非数组 / 空 agents → {}；缺 _tabKey 的元素跳过（它无法被任何 state 索引到）
 */
export function snapshotReviewBaseline(agents) {
  const map = {}
  ;(Array.isArray(agents) ? agents : []).forEach((a) => {
    if (!a || !a._tabKey) return
    map[a._tabKey] = snapshotAgentBaseline(a)
  })
  return map
}

/**
 * 单个 agent 是否存在人工修改（当前值 ≠ 基线快照值，或入参字段被编辑过）
 * @param {Set} [fieldsDirtyTabKeys] 入参字段表被真的编辑过的 _tabKey 集合
 * - 基线还没采集（baselineMap 为 null，detail 尚未灌入）→ false，不误报
 * - 基线里没有该 _tabKey（agents 顺序变化或新增 agent）→ true，宁可多问一次原因
 * - 其余逐项深比较两份切片：都是同一函数产出的朴素值，JSON 级比较即可（键顺序一致）
 */
export function hasAgentManualChange(baselineMap, agent, fieldsDirtyTabKeys) {
  if (!agent) return false
  // 子契约入参字段的值不在 agent state 上（见 ReviewPanel 的 fieldsDirtyTabKeys 注释），
  // 基线比不出来，所以先看这一维；它独立于基线是否已采集
  if (fieldsDirtyTabKeys && typeof fieldsDirtyTabKeys.has === 'function') {
    if (fieldsDirtyTabKeys.has(agent._tabKey)) return true
  }
  if (!baselineMap || typeof baselineMap !== 'object') return false
  const base = baselineMap[agent._tabKey]
  if (!base) return true
  return JSON.stringify(base) !== JSON.stringify(snapshotAgentBaseline(agent))
}

/**
 * 提交前的逐 agent「修改原因必填」校验
 * 只有存在人工修改的 agent 才参与判空，没有人工修改的 agent 既不展示输入框也不校验
 * agentCode 为空的 agent 不展示修改原因（renderModifyReason 同口径），因此这里也不参与校验，
 * 否则会出现「界面上没有输入框、提交却被卡住」的情况
 * @param {object}   baselineMap    snapshotReviewBaseline 的产物
 * @param {Array}    agents         当前 agents（含 _tabKey）
 * @param {object}   reasonByTabKey 按 _tabKey 索引的已填原因
 * @returns {Array} [{ tabKey, agentName }]，保序；空数组表示通过
 */
export function validateAgentModifyReasons(
  baselineMap,
  agents,
  reasonByTabKey,
  fieldsDirtyTabKeys
) {
  const reasons = reasonByTabKey && typeof reasonByTabKey === 'object' ? reasonByTabKey : {}
  const missing = []
  ;(Array.isArray(agents) ? agents : []).forEach((a) => {
    // agentCode 为空的 agent 不展示修改原因，也不参与校验
    if (!a || !a.agentCode) return
    // 必须与 renderModifyReason 的显隐判定同口径（含 fieldsDirtyTabKeys），
    // 否则会出现「界面上没有输入框、提交却被卡住」
    const changed = hasAgentManualChange(baselineMap, a, fieldsDirtyTabKeys)
    if (!changed) return
    // 判空复用 validateModifyReason，不写第二份规则（纯空白串同样算空）
    if (validateModifyReason(true, reasons[a._tabKey]).valid) return
    missing.push({ tabKey: a._tabKey, agentName: a.agentName || a.agentCode || '' })
  })
  return missing
}

/**
 * 修改原因的下发口径：null / undefined / 非串统一成串后 trim
 * 与 validateModifyReason 共用同一份 trim 规则，避免「校验按 trim 判空、下发却原样带空白」这类漂移。
 * 它不关心是否存在人工改动——「该不该问原因」是 validateModifyReason 的职责，
 * 「调用方决定下发什么」是本函数的职责，两者刻意分开（见 ReviewPanel 的 buildReviewPayload 注释）
 */
export function normalizeModifyReason(reason) {
  return String(reason === null || reason === undefined ? '' : reason).trim()
}

/**
 * 修改原因校验，返回 { valid, value }
 * - 未改动：恒 { valid: true, value: '' }（不弹框，提交空字符串）
 * - 已改动且 trim 后为空（含纯空白串）：{ valid: false, value: '' }，阻止保存与下一步
 * - 已改动且非空：{ valid: true, value: trim 后内容 }
 * 这里只判空，字数上限由输入框的 maxLength（REASON_MAX_LEN）控制，不重复校验
 *
 * 注意本函数只用于「是否需要向用户索要原因」的判定，不要用它来过滤待下发的原因：
 * 用 changed === false 去清空调用方显式传入的原因，会把用户已填写的内容静默丢掉
 */
export function validateModifyReason(changed, reason) {
  if (!changed) return { valid: true, value: '' }
  const value = normalizeModifyReason(reason)
  return value ? { valid: true, value } : { valid: false, value: '' }
}

/**
 * 政府补贴「数据自动录入」提示的可见性与取值
 * 返回形状恒为 { visible, type, code }，不可见时 type / code 均为空字符串，便于调用方直接解构
 *
 * 三个可见条件需同时成立（缺一即 visible: false）：
 * 1. detail.jobType === GOVERNMENT_SUBSIDY_JOB_TYPE（政府补贴需求类型）
 * 2. detail.status === STATUS.REVIEW_CONCLUSION（处于评审结论阶段）
 * 3. 数据产品类型与编号取值均非空
 *
 * 取值的 fallback 降级语义：优先取详情字段 dataProductType / dataProductCode，
 * 详情字段为空时退回 fallback（调用方传 SUBSIDY_DATA_PRODUCT 常量）。
 * 详情 schema 当前还没有这两个字段，待后端补齐后把 fallback 传 undefined，即切到动态来源。
 *
 * @param {object} detail 需求详情
 * @param {{ type?: string, code?: string }} [fallback] 兜底数据产品
 * @returns {{ visible: boolean, type: string, code: string }}
 */
export function getSubsidyDataProductTip(detail, fallback) {
  const hidden = { visible: false, type: '', code: '' }
  if (!detail || detail.jobType !== GOVERNMENT_SUBSIDY_JOB_TYPE) return hidden
  if (detail.status !== STATUS.REVIEW_CONCLUSION) return hidden
  const type = detail.dataProductType || (fallback && fallback.type) || ''
  const code = detail.dataProductCode || (fallback && fallback.code) || ''
  if (!type || !code) return hidden
  return { visible: true, type, code }
}

/**
 * 操作日志条目的修改原因展示值
 * modifyReason 为去空白后非空的字符串时返回原值（保留原始空白与换行，交给样式 pre-wrap 渲染），
 * 缺失 / null / 非字符串 / 空串 / 纯空白串一律返回 ''，调用方据此隐藏该展示项
 */
export function getLogModifyReason(log) {
  const v = log && log.modifyReason
  return typeof v === 'string' && v.trim() ? v : ''
}

/* ------------------------------------------------------------------ *
 * 子契约级配置（越权配置 / 决策一致率配置）的集中判定与派生
 * ------------------------------------------------------------------ */

/**
 * 契约字段 type → 表达式引擎 dataType
 * 契约侧取值域为 String / Number / Boolean / Map / List（与子契约校验表的字段类型下拉一致），
 * 引擎侧取值域由 `openApi/expression/operators` 返回的 dataTypes 决定，两份词表不同必须映射。
 *
 * ⚠️ 待联调核对：两侧词表尚未实测对齐（见 design Open Questions 第 2 条）。
 * 联调第一步是打开越权 tab 看运算符下拉是否为空；若词表对不上只改本表。
 * 暂定值与改动面（含备选数据来源）登记在 constants.js 的 INTEGRATION_PENDING.IP_02，
 * 下方 FALLBACK_DATA_TYPE 的兜底取值同属该条。
 */
export const CONTRACT_TYPE_TO_DATA_TYPE = {
  String: 'string',
  Number: 'long',
  Boolean: 'boolean',
  Map: 'object',
  List: 'list',
}

// 未命中时的回落值。必须是已知取值而不是 undefined，否则 conditionItem 的
// operatorData.list.filter((v) => v.dataTypes.includes(dataType)) 会筛出空运算符下拉
const FALLBACK_DATA_TYPE = 'string'

function mapContractTypeToDataType(type) {
  return CONTRACT_TYPE_TO_DATA_TYPE[type] || FALLBACK_DATA_TYPE
}

/**
 * AgentGeneratedFlag 的底层读取。字段名取自 constants.js，此处不内联字面量
 * 兼容布尔与字符串 'true' 两种下发形式，其余一律视为未生成
 */
function readAgentGeneratedFlag(obj) {
  if (!obj || typeof obj !== 'object') return false
  const v = obj[AGENT_GENERATED_FLAG]
  return v === true || v === 'true'
}

/**
 * 单行配置是否由 Agent 生成，供规则卡片的「🤖 自动生成」标签使用
 */
export function isAgentGeneratedRow(row) {
  return readAgentGeneratedFlag(row)
}

/**
 * 某子契约的某个配置模块是否由 Agent 生成 —— AgentGeneratedFlag 的唯一读取入口
 * 后端 schema 未发布（CA-1 / CA-3），标识可能下发在配置数组的元素对象上，
 * 也可能下发在配置对象自身，两种层级都兼容：数组做 some、对象读自身键
 * 前端只读不写该字段；字段名变更时改动范围限定在本函数与 constants.js
 */
export function isAgentGenerated(subContract, moduleKey) {
  if (!subContract || typeof subContract !== 'object') return false
  const field = MODULE_FIELD_MAP[moduleKey]
  if (!field) return false
  const value = subContract[field]
  if (Array.isArray(value)) return value.some((row) => readAgentGeneratedFlag(row))
  return readAgentGeneratedFlag(value)
}

/**
 * 子契约实例键：dirty 集合、值快照仓与 api 仓的统一键
 * 用 `::` 分隔而不是 `-`，避开 `-` 在 agentCode / subContractCode 中出现时的歧义
 * （React 渲染 key 仍沿用既有的 `${_tabKey}-${code}` 写法，两者刻意分开）
 * 唯一性来自 `_tabKey`（`${agentCode || 'AGENT'}#${index}`）本身的唯一性
 */
export function buildSubContractKey(agentTabKey, subContractCode) {
  const tabKey = agentTabKey === null || agentTabKey === undefined ? '' : String(agentTabKey)
  const code =
    subContractCode === null || subContractCode === undefined ? '' : String(subContractCode)
  return `${tabKey}::${code}`
}

/**
 * 根据接入方式聚合当前 Agent 选中的子契约 + 对应接入点：
 * 统一网关：来自 conclusion.downstreams[i]（accessPoint × suggestedSubContracts）
 * CP 点：来自 conclusion.accessConfigs[i]（eventPoint × suggestedSubContracts）
 * 返回 [{ code, eventPoint }]，按编码去重、保持首次出现顺序
 */
export function collectSelectedSubContracts(conclusion) {
  const c = conclusion || {}
  const methods = Array.isArray(c.accessMethods) ? c.accessMethods : []
  const picks = []
  const seen = new Set()
  const pushOne = (code, eventPoint) => {
    if (!code || seen.has(code)) return
    seen.add(code)
    picks.push({ code, eventPoint: eventPoint || '' })
  }
  if (methods.includes('UNIFIED_GATEWAY')) {
    const list = Array.isArray(c.downstreams) ? c.downstreams : []
    list.forEach((d) => {
      const scs = Array.isArray(d.suggestedSubContracts) ? d.suggestedSubContracts : []
      scs.forEach((code) => pushOne(code, d.accessPoint))
    })
  } else {
    // CP 点：逐组 accessConfigs（eventPoint × suggestedSubContracts）
    const configs = Array.isArray(c.accessConfigs) ? c.accessConfigs : []
    configs.forEach((cfg) => {
      const scs = Array.isArray(cfg.suggestedSubContracts) ? cfg.suggestedSubContracts : []
      scs.forEach((code) => pushOne(code, cfg.eventPoint))
    })
  }
  return picks
}

/**
 * getEventPoints() 返回体 → 接入点下拉 options
 * 后端已按 { label, value } 下发，这里只做容错与去重（兼容字符串元素与 epNo / desc 命名）
 */
export function normalizeEventPointOptions(body) {
  if (!Array.isArray(body)) return []
  const seen = new Set()
  const options = []
  body.forEach((item) => {
    if (!item) return
    const isStr = typeof item === 'string'
    const value = isStr ? item : item.value || item.epNo || ''
    if (!value || seen.has(value)) return
    seen.add(value)
    const label = isStr ? item : item.label || item.desc || value
    options.push({ label, value })
  })
  return options
}

/**
 * 契约字段树（queryFieldList(epNo) 的 body.requestFieldList）→ NewAndOr 的 leftOptions
 * 拍平只取叶子节点（Map / List 这类有 children 的中间节点不可作为左值），
 * value 取字段 path、label 取 `${path}（${desc || name}）`、dataType 由契约 type 映射
 */
export function buildLeftOptionsFromFieldList(fieldList) {
  const options = []
  const walk = (list) => {
    if (!Array.isArray(list)) return
    list.forEach((f) => {
      if (!f) return
      const children = Array.isArray(f.children) ? f.children : []
      if (children.length > 0) {
        walk(children)
        return
      }
      const path = f.path === null || f.path === undefined ? '' : String(f.path)
      options.push({
        label: `${path}（${f.desc || f.name || ''}）`,
        value: path,
        dataType: mapContractTypeToDataType(f.type),
      })
    })
  }
  walk(fieldList)
  return options
}
