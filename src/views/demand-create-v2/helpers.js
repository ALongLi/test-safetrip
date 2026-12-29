import dayjs from 'dayjs'
import { t } from './locale'
import {
  CARD_PAYMENT_FIELDS,
  OTHER_ENUM_VALUE,
  PAYMENT_CHANNEL_MODULE,
  PHASE_ORDER,
  THIRD_PARTY_PAYMENT_FIELDS,
} from './paymentChannelFields'

// 品牌所属区域，对应后端 CampaignV2Brand 枚举项的 region 字段
export const BRAND_REGION = {
  OVERSEAS: 'OVERSEAS',
  DOMESTIC: 'DOMESTIC',
}

// 安全取品牌枚举：来自 redux enumList.CampaignV2Brand，元素形如 { value, label, region }
export function getBrandEnumList(enumList) {
  return Array.isArray(enumList?.CampaignV2Brand) ? enumList.CampaignV2Brand : []
}

// 品牌下拉选项：直接用后端枚举的码值与文案，顺序沿用后端返回（海外在前、国内在后）
export function getBrandOptions(brandEnumList) {
  return (brandEnumList || []).map((b) => ({ value: b.value, label: b.label || b.value }))
}

/**
 * 取品牌所属区域
 * 优先按码值匹配；历史草稿里可能存的是品牌文案，再按 label 兜底一次
 * @returns {string} 'OVERSEAS' / 'DOMESTIC'，品牌未选或枚举未加载时返回空串
 */
export function getBrandRegion(brandEnumList, brand) {
  if (!brand) return ''
  const list = brandEnumList || []
  const hit = list.find((b) => b.value === brand) || list.find((b) => b.label === brand)
  return hit?.region || ''
}

// 需要填写品牌的需求类型（用 jobType 码值判断，与 campaignV2JobType 一致）
const BRAND_TYPES = ['NEW_BUSINESS_SCENARIO', 'PAYMENT_REQUIREMENT']
// 支付需求：仅该类型下再按品牌国内/海外分出外卡/新支付通道
const PAY_TYPE = 'PAYMENT_REQUIREMENT'

/**
 * 根据需求类型与品牌，计算品牌 / 是否涉及外卡 / 是否涉及新支付通道 三个条件字段的显隐与必填
 * - 品牌：需求类型为「新业务场景接入」或「支付需求」时展示且必填
 * - 是否涉及外卡：需求类型为「支付需求」且品牌区域为 DOMESTIC 时展示且必填
 * - 是否涉及新支付通道/支付方式：需求类型为「支付需求」且品牌区域为 OVERSEAS 时展示且必填
 * @param {string} jobType 需求类型码值
 * @param {string} brand 品牌码值
 * @param {Array} brandEnumList 品牌枚举（enumList.CampaignV2Brand），区域判定依赖它
 */
export function getConditionalFields(jobType, brand, brandEnumList) {
  const showBrand = BRAND_TYPES.includes(jobType)
  const isPay = jobType === PAY_TYPE
  const region = getBrandRegion(brandEnumList, brand)
  const showForeignCard = isPay && region === BRAND_REGION.DOMESTIC
  const showNewChannel = isPay && region === BRAND_REGION.OVERSEAS
  return {
    brand: { visible: showBrand, required: showBrand },
    foreignCardRelated: { visible: showForeignCard, required: showForeignCard },
    newPaymentChannelRelated: { visible: showNewChannel, required: showNewChannel },
  }
}

export function formatLaunchDate(v) {
  return v ? dayjs(v).format('YYYY-MM-DD HH:mm:ss') : ''
}

export function resolveParseStatus(resp) {
  if (!resp || resp.error) {
    return { status: 'failed', message: t('demandCreate.parse.requestError'), fields: null }
  }
  const { code, message = '', body } = resp
  const success = body && body.success

  if (code === '-1' || code === -1 || success === false) {
    return {
      status: 'failed',
      message: message || (body && body.message) || t('demandCreate.parse.failed'),
      fields: null,
    }
  }
  if (code === '-2' || code === -2) {
    return {
      status: 'failed',
      message: message || t('demandCreate.parse.missingInfo'),
      fields: null,
    }
  }
  if (code === '1' || code === 1) {
    return {
      status: 'success',
      message: message || t('demandCreate.parse.partialSuccess'),
      partial: true,
      fields: pickFields(body),
    }
  }
  if ((code === '0' || code === 0) && success) {
    return { status: 'success', message: '', fields: pickFields(body) }
  }
  return { status: 'failed', message: message || t('demandCreate.parse.failed'), fields: null }
}

function pickFields(body) {
  return {
    requirementsFormExtraFields: body?.requirementsFormExtraFields || [],
    solutionDataExtraFields: body?.solutionDataExtraFields || [],
  }
}

export function mapInteractionType(field) {
  const t = String(field?.interactionType || '').trim().toLowerCase()
  const hasEnum = Array.isArray(field?.enumOptions) && field.enumOptions.length > 0
  const multi = field?.multipleValue === true
  if (
    hasEnum ||
    t === 'select' ||
    t === 'enum' ||
    t === 'enum_select' ||
    t === 'extra_select_area' ||
    t === 'dropdown' ||
    t === 'multiselect'
  ) {
    return multi ? 'multiSelect' : 'select'
  }
  switch (t) {
    case 'datetime':
    case 'date-time':
      return 'dateTime'
    case 'date':
    case 'date_picker':
      return 'date'
    case 'number':
    case 'integer':
    case 'int':
    case 'float':
    case 'double':
      return 'number'
    case 'text_area':
    case 'textarea':
    case 'multiline':
      return 'textarea'
    case 'text_input':
    default:
      return 'text'
  }
}

// 按语言取字段标签
export function getFieldLabel(field, isEn) {
  if (!field) return ''
  return (isEn ? field.fieldLabelEn : field.fieldLabel) || field.fieldLabel || field.fieldName || ''
}

// 按语言取枚举选项：value 统一用中文 label 作为规范值，显示文案按语言切换
export function getFieldOptions(field, isEn) {
  const opts = Array.isArray(field?.enumOptions) ? field.enumOptions : []
  return opts.map((o) => ({
    value: o.label,
    label: (isEn ? o.labelEn : o.label) || o.label || o.labelEn || '',
  }))
}

// 安全取补充字段数组：非数组返回 []
export function getSupplementList(field) {
  return Array.isArray(field?.supplementFields) ? field.supplementFields : []
}

// 是否渲染父字段的补充区：hasSupplement 为 true 且 supplementFields 非空才渲染
export function shouldRenderSupplements(field) {
  return field?.hasSupplement === true && getSupplementList(field).length > 0
}

// 按 supplementLogic.matchMode 分派显隐判定；空值/空 triggerValue 恒不可见
export function isSupplementVisible(parentValue, supplementField) {
  const logic = supplementField?.supplementLogic || {}
  const triggers = Array.isArray(logic.triggerValue) ? logic.triggerValue : []
  if (triggers.length === 0) return false
  if (parentValue === null || parentValue === undefined) return false
  const selected = Array.isArray(parentValue) ? parentValue : [parentValue]
  if (selected.length === 0) return false

  const mode = logic.matchMode === 'equals' ? 'equals' : 'contains'
  if (mode === 'equals') {
    // Equals_Match：父值集合与 triggerValue 集合严格相等（不区分顺序、元素一一对应）
    const selSet = new Set(selected)
    const trigSet = new Set(triggers)
    if (selSet.size !== trigSet.size) return false
    for (const v of selSet) {
      if (!trigSet.has(v)) return false
    }
    return true
  }
  // Contains_Match（默认/兜底）：父值规范化为数组后与 triggerValue 有非空交集
  return selected.some((v) => triggers.includes(v))
}

// 补充字段表单名：${prefix}_${父fieldName}__${补充fieldName}，双下划线分隔父与补充
export function getSupplementFormName(prefix, parentFieldName, supplementFieldName) {
  return `${prefix}_${parentFieldName}__${supplementFieldName}`
}

// 补充字段标签：父/补充字段共用同套命名，直接委托 getFieldLabel
export function getSupplementLabel(field, isEn) {
  return getFieldLabel(field, isEn)
}

// 补充字段下拉选项：复用 getFieldOptions 语义（value 用中文 label，显示按语言）
export function getSupplementOptions(field, isEn) {
  return getFieldOptions(field, isEn)
}

// 条件必填规则：仅当补充字段可见且 required 为 true 才加必填规则
export function getSupplementRules(field, visible, requiredMessage) {
  if (visible && field?.required === true) {
    return [{ required: true, message: requiredMessage }]
  }
  return []
}

// 详情回显：supplementFields[].fieldValue -> 表单值（按类型转 dayjs / 反序列化）
export function buildSupplementInitValues(prefix, parentField) {
  const values = {}
  getSupplementList(parentField).forEach((sup) => {
    const name = getSupplementFormName(prefix, parentField.fieldName, sup.fieldName)
    const type = mapInteractionType(sup)
    let v = sup.fieldValue
    if ((type === 'date' || type === 'dateTime') && v) {
      const d = dayjs(v)
      v = d.isValid() ? d : undefined
    } else if ((type === 'text' || type === 'textarea') && v && typeof v === 'object') {
      v = JSON.stringify(v)
    }
    values[name] = v
  })
  return values
}

// 提交回收：表单值 -> supplementFields[].fieldValue；隐藏项 fieldValue 置空
export function collectSupplementValues(prefix, parentField, values, parentValue) {
  const list = getSupplementList(parentField)
  const nextSupplements = list.map((sup) => {
    const visible = isSupplementVisible(parentValue, sup)
    if (!visible) return { ...sup, fieldValue: '' }
    const name = getSupplementFormName(prefix, parentField.fieldName, sup.fieldName)
    let v = values?.[name]
    if (v && typeof v === 'object' && typeof v.format === 'function') {
      v = v.format('YYYY-MM-DD HH:mm:ss')
    }
    return { ...sup, fieldValue: v === undefined ? '' : v }
  })
  return { ...parentField, supplementFields: nextSupplements }
}

// 文档解析字段中不展示给用户的字段（值仍随提交透传，仅在渲染时隐藏）
export const HIDDEN_EXTRA_FIELD_NAMES = ['activityId']

// 是否为需隐藏渲染的解析字段
export function isHiddenExtraField(field) {
  return HIDDEN_EXTRA_FIELD_NAMES.includes(field?.fieldName)
}

export function isRequiredType(requiredType) {
  const v = String(requiredType || '').trim().toLowerCase()
  return ['required', 'true', '1', 'yes', 'y', '必填'].includes(v)
}

export function collectExtraFields(fields, values) {
  return (fields || []).map((f) => {
    let v = values?.[f.fieldName]
    if (v === undefined) v = f.fieldValue
    if (v && typeof v === 'object' && typeof v.format === 'function') {
      // dayjs 值 -> 字符串
      v = v.format('YYYY-MM-DD HH:mm:ss')
    } else if (
      typeof v === 'string' &&
      f.fieldValue &&
      typeof f.fieldValue === 'object' &&
      typeof f.fieldValue.format !== 'function'
    ) {
      // 原始值是对象/数组、编辑态用 JSON 字符串展示，提交时尝试还原为原结构
      try {
        v = JSON.parse(v)
      } catch (e) {
        // 解析失败则保持字符串
      }
    }
    return { ...f, fieldValue: v }
  })
}

export const AGENT_REVIEW_STATUS = {
  GENERATING: 'GENERATING',
  FAILED: 'FAILED',
  SUCCESS: 'SUCCESS',
}

// 后端 agentReviewStatus -> 前端解析状态与提示
export function mapAgentReviewStatus(agentReviewStatus) {
  switch (agentReviewStatus) {
    case 'GENERATING':
      return { status: 'parsing', message: t('demandCreate.parse.generatingTip') }
    case 'FAILED':
      return { status: 'failed', message: t('demandCreate.parse.failedTip') }
    case 'SUCCESS':
      return { status: 'success', message: '' }
    default:
      return { status: 'idle', message: '' }
  }
}

// Agent 重试的任务类型（CampaignV2SaveAndRetryRequest.taskType）
export const AGENT_TASK_TYPE = {
  PRD_PARSE: 'PRD_PARSE',
  REVIEW: 'REVIEW',
  TESTCASE: 'TESTCASE',
  PRD_GENERATE: 'PRD_GENERATE',
}

// 单个 Agent 的 PRD 解析状态（AgentPrdParseResult.parseStatus）
export const AGENT_PARSE_STATUS = {
  GENERATING: 'GENERATING',
  SUCCESS: 'SUCCESS',
  PARTIAL_SUCCESS: 'PARTIAL_SUCCESS',
  FAILED: 'FAILED',
}

// 单个 Agent 的 parseStatus -> 前端状态与提示
export function mapAgentParseStatus(parseStatus) {
  switch (parseStatus) {
    case AGENT_PARSE_STATUS.GENERATING:
      return { status: 'parsing', message: t('demandCreate.parse.generatingTip') }
    case AGENT_PARSE_STATUS.FAILED:
      return { status: 'failed', message: t('demandCreate.parse.failedTip') }
    case AGENT_PARSE_STATUS.PARTIAL_SUCCESS:
      return { status: 'success', message: t('demandCreate.parse.partialSuccess') }
    case AGENT_PARSE_STATUS.SUCCESS:
      return { status: 'success', message: '' }
    default:
      return { status: 'idle', message: '' }
  }
}

/**
 * 汇总各 Agent 的 PRD 解析状态，供「提交评审」的放行判定使用
 * 口径与 mapAgentParseStatus 一致：SUCCESS / PARTIAL_SUCCESS 算成功（部分成功由人工补全字段），
 * GENERATING / FAILED / 状态缺失 都算未完成
 * 后端可能返回了 agent 但该 agent 调用失败，此时分组里是 FAILED + 空字段，
 * 只看分组数量或字段数量都会把这种情况当成解析完成，必须逐个看 parseStatus
 * @param {Array} groups normalizeAgentParseGroups 的结果
 * @returns {{ total: number, pendingNames: string[], allSuccess: boolean }}
 *          无分组时 allSuccess 为 true：此时没有按 Agent 的解析信息，由需求级 agentReviewStatus 判定
 */
export function getAgentParseSummary(groups) {
  const list = Array.isArray(groups) ? groups : []
  const pending = list.filter((g) => mapAgentParseStatus(g && g.parseStatus).status !== 'success')
  return {
    total: list.length,
    pendingNames: pending.map((g) => getAgentGroupTitle(g) || t('demandCreate.agent.defaultName')),
    allSuccess: pending.length === 0,
  }
}

/**
 * 把详情/预览 body 的 agentPrdParseResults 规范化成「按 Agent 分组」的解析字段列表
 * 存量的扁平 requirementsFormExtraFields 已由后端刷数回填到 agentPrdParseResults，前端不再兼容
 * @param {object} body 详情 body
 * @returns {Array} [{ key, agentCode, agentName, parseStatus, fields, raw }]
 */
export function normalizeAgentParseGroups(body) {
  const results = Array.isArray(body?.agentPrdParseResults) ? body.agentPrdParseResults : []
  return results.map((r, i) => ({
    // 表单命名空间用 agentCode，缺失时用下标兜底，保证多 agent 之间字段名不串
    key: r?.agentCode || `agent${i}`,
    agentCode: r?.agentCode || '',
    agentName: r?.agentName || '',
    parseStatus: r?.parseStatus || '',
    fields: Array.isArray(r?.requirementsFormExtraFields) ? r.requirementsFormExtraFields : [],
    raw: r || {},
  }))
}

// 分组的表单字段前缀：`req_${agentCode}`，非单词字符转下划线
export function getAgentFieldPrefix(group) {
  const key = String(group?.key || '')
  return key ? `req_${key.replace(/\W/g, '_')}` : 'req'
}

// 分组内解析字段 -> 表单初始值（含补充字段），按交互类型做 dayjs / JSON 转换
export function buildGroupInitValues(group) {
  const prefix = getAgentFieldPrefix(group)
  const values = {}
  ;(group?.fields || []).forEach((f) => {
    const type = mapInteractionType(f)
    let val = f.fieldValue
    if ((type === 'date' || type === 'dateTime') && val) {
      const d = dayjs(val)
      val = d.isValid() ? d : undefined
    } else if ((type === 'text' || type === 'textarea') && val && typeof val === 'object') {
      val = JSON.stringify(val)
    }
    values[`${prefix}_${f.fieldName}`] = val
    // 含补充配置的父字段：用 supplementFields[].fieldValue 初始化补充字段表单值
    if (shouldRenderSupplements(f)) {
      Object.assign(values, buildSupplementInitValues(prefix, f))
    }
  })
  return values
}

// 表单值 -> 分组内解析字段（复用 collectExtraFields / collectSupplementValues 的归集语义）
export function collectGroupFields(group, values) {
  const prefix = getAgentFieldPrefix(group)
  const fields = group?.fields || []
  return collectExtraFields(
    fields,
    Object.fromEntries(fields.map((f) => [f.fieldName, values?.[`${prefix}_${f.fieldName}`]]))
  ).map((f) =>
    // 含补充配置的父字段：回收补充值并保持 supplementFields 嵌套结构
    shouldRenderSupplements(f)
      ? collectSupplementValues(prefix, f, values, values?.[`${prefix}_${f.fieldName}`])
      : f
  )
}

// 分组标题：优先 agentName，兜底 agentCode
export function getAgentGroupTitle(group) {
  return group?.agentName || group?.agentCode || ''
}
/**
 * 支付通道扩展表单区是否展开
 * 建立在既有 getConditionalFields 的 newPaymentChannelRelated.visible 之上（支付需求 + 海外品牌），
 * 再叠加基础区「是否涉及新通道/新支付方式」的取值。该字段是真布尔而非 'T'/'F'，
 * 故严格用 === true 判定，null / undefined / false 均返回 false
 * @param {string} jobType 需求类型码值
 * @param {string} brand 品牌码值
 * @param {Array} brandEnumList 品牌枚举（enumList.CampaignV2Brand）
 * @param {boolean} newPaymentChannelRelated 是否涉及新通道/新支付方式
 * @returns {boolean} 扩展表单区是否展开
 */
export function isPaymentChannelSectionVisible(
  jobType,
  brand,
  brandEnumList,
  newPaymentChannelRelated
) {
  const conditional = getConditionalFields(jobType, brand, brandEnumList)
  return !!conditional.newPaymentChannelRelated.visible && newPaymentChannelRelated === true
}

/**
 * 扩展表单内某字段自身是否可见（条件必填字段的显隐）
 * 无 visibleWhen 的字段恒可见；有则把 visibleWhen 包装成 { supplementLogic } 同形结构，
 * 复用 isSupplementVisible 的 triggerValue / matchMode 边界语义
 * @param {object} field 字段元数据（PaymentChannelField）
 * @param {object} moduleValues 当前模块的表单值（键为 fieldName）
 * @returns {boolean} 该字段是否渲染并参与校验
 */
export function isPaymentFieldVisible(field, moduleValues) {
  const cond = field && field.visibleWhen
  if (!cond) return true
  const parentValue = moduleValues ? moduleValues[cond.field] : undefined
  return isSupplementVisible(parentValue, { supplementLogic: cond })
}

/**
 * 扩展表单内某字段的「其他」补充文本框是否可见
 * 触发源是本字段自己的值；未配置 supplementLogic 的字段恒不展示补充框
 * @param {object} field 字段元数据（PaymentChannelField）
 * @param {string|string[]} value 本字段当前取值
 * @returns {boolean} 补充文本框是否渲染并必填
 */
export function isPaymentSupplementVisible(field, value) {
  if (!field || !field.supplementLogic) return false
  return isSupplementVisible(value, field)
}

/**
 * 扩展表单字段的下拉选项：value 保留后端码值，label 按语言切换
 * 不可复用 getFieldOptions —— 后者把 value 设为中文 label（动态字段的规范值约定），
 * 而扩展表单需要固定码值直接提交给后端
 * @param {object} field 字段元数据（PaymentChannelField）
 * @param {boolean} isEn 是否英文环境
 * @returns {Array<{value: string, label: string}>} Antd Select 选项
 */
export function getPaymentFieldOptions(field, isEn) {
  const opts = Array.isArray(field?.enumOptions) ? field.enumOptions : []
  return opts.map((o) => ({
    value: o.value,
    label: (isEn ? o.labelEn : o.label) || o.label || o.value,
  }))
}
// 只读回显占位符（与评审页 PLACEHOLDER 保持一致，此处不反向依赖评审页常量）
export const PAYMENT_VALUE_PLACEHOLDER = '-'

/**
 * 支付通道字段的只读回显文案。
 * 码值按 enumOptions 翻成当前语言标签；valueKind 为 stringArray 时用「、」连接；
 * 不在枚举内的值（即「其他」的用户自由输入）原样展示；空值返回 '-'。
 *
 * 本版（「空值一律 null」+ `exemptionAmount` 为 number）下，有两处**已天然成立、无需改动**：
 * - `null` 兼容：内部 `isBlank` 已覆盖 `null`，归集层把空值统一写成 `null` 不需要额外分支；
 *   数组分支的 `filter((v) => !isBlank(v))` 也会把混进数组里的 `null` 项滤掉
 * - 多条「其他」自由文本：枚举外的值走 `toLabel` 时 `find` 不命中，原样返回，
 *   因此多条自由文本会各自展示并用「、」连接，与枚举码值混排也不受影响
 *
 * 唯一新增的是 `number` 分支：该字段当前无 `enumOptions`，走 `toLabel` 结果虽相同，
 * 但显式分支能避免「将来给它加了枚举」时把数值误翻成标签。
 */
export function formatPaymentChannelValue(field, raw, isEn) {
  const opts = Array.isArray(field?.enumOptions) ? field.enumOptions : []
  const toLabel = (v) => {
    const str = String(v)
    const hit = opts.find((o) => o.value === str)
    if (!hit) return str
    return (isEn ? hit.labelEn : hit.label) || hit.label || hit.labelEn || str
  }
  const isBlank = (v) => v === null || v === undefined || String(v).trim() === ''
  // 数值字段（exemptionAmount）：原样展示，不走 toLabel
  if (field?.valueKind === 'number') {
    return isBlank(raw) ? PAYMENT_VALUE_PLACEHOLDER : String(raw)
  }
  if (field?.valueKind === 'stringArray' || Array.isArray(raw)) {
    const list = (Array.isArray(raw) ? raw : [raw]).filter((v) => !isBlank(v))
    if (list.length === 0) return PAYMENT_VALUE_PLACEHOLDER
    return list.map(toLabel).join('、')
  }
  if (isBlank(raw)) return PAYMENT_VALUE_PLACEHOLDER
  return toLabel(raw)
}

/**
 * 扩展表单字段值 -> 提交值：剔除「其他」占位，追加用户填写的其他输入项
 * `OTHER` 是纯前端占位，经本函数处理后不会出现在请求体里
 * - `valueKind` 为 `stringArray`：`[...已选值.filter(v => v !== OTHER), ...其他项.filter(trim 非空)]`。
 *   注意其他项是**追加到末尾**而非原位替换（原型 `zi` 的语义），因此「已选值里 `OTHER` 的位置」
 *   不被保留 —— 这导致与 `deserializePaymentFieldValue` 的 round-trip 等价性降级为
 *   **多重集等价**（元素集合不变、顺序可变），属预期行为而非缺陷
 * - `valueKind` 为 `number`：空值 -> `null`，否则 `Number(value)`（校验已保证是正数），
 *   非有限数兜回 `null`
 * - 单值字段：带其他输入组时**沿用同一套拼接语义再取首项**，而不是直接取 `others[0]` ——
 *   两类字段的「其他」语义必须同源，否则「选了其他 + 填了 3 条」在多值取 3 条、单值取第 1 条
 *   这件事会分散在两段代码里各写一遍；这样写等价于原型的 `t[0] || null`，
 *   让一个参考实现能同时覆盖两类字段。普通单值字段空值 -> `null`，否则 `String(value)`
 * 结果为空（无任何选中、无任何非空其他项、未填）统一返回 `null`，键由归集层保证存在
 * @param {object} field 字段元数据（PaymentChannelField）
 * @param {string|string[]} value 表单当前值
 * @param {string[]} [supplementItems] 「其他输入组」的值（非数组一律视为无其他项）
 * @returns {string|string[]|number|null} 提交值（按 valueKind 返回字符串 / 字符串数组 / 数字）
 */
export function serializePaymentFieldValue(field, value, supplementItems) {
  const others = (Array.isArray(supplementItems) ? supplementItems : [])
    .map((v) => (v === undefined || v === null ? '' : String(v).trim()))
    .filter(Boolean)
  const kind = field && field.valueKind

  if (kind === 'stringArray') {
    const selected = Array.isArray(value) ? value : value ? [value] : []
    const merged = selected.filter((v) => v !== OTHER_ENUM_VALUE).concat(others)
    // 去重并保序：回填/归集往返多次后不应累积重复项
    const uniq = merged.reduce((acc, v) => (acc.includes(v) ? acc : acc.concat(v)), [])
    return uniq.length > 0 ? uniq : null
  }

  if (kind === 'number') {
    if (value === '' || value === null || value === undefined) return null
    const n = Number(value)
    return Number.isFinite(n) ? n : null
  }

  // 单值字段：带其他输入组时沿用同一套拼接语义再取首项，保证两类字段的「其他」行为同源
  if (field && field.supplementLogic) {
    const selected = value === undefined || value === null || value === '' ? [] : [value]
    const merged = selected.filter((v) => v !== OTHER_ENUM_VALUE).concat(others)
    return merged.length > 0 ? String(merged[0]) : null
  }

  if (value === '' || value === null || value === undefined) return null
  return String(value)
}

/**
 * 详情返回值 -> 扩展表单字段值 + 「其他输入组」各项（serializePaymentFieldValue 的逆运算）
 * 仅对**配置了 `supplementLogic`** 的字段做「未知值 → `OTHER`」反解：
 * 这类字段才有其他输入组，枚举外的值一定来自用户自由输入；
 * 无其他输入组的普通枚举字段若回传脏数据，原样保留，避免被误判成「其他」
 * - `valueKind` 为 `stringArray`：未知值**逐个**收进 `supplementItems`（去重保序），
 *   `value` 里 `OTHER` 占位只出现一次
 * - `valueKind` 为 `number`：后端已按 number 回传，这里兼容历史草稿里的数字字符串；
 *   表单控件是文本框（`Input` 需要字符串值），故回填为**字符串**
 * - 单值字段：未知值反解为 `OTHER` + 原文作为其他输入组的唯一一项；空值返回 `undefined`（表单未填态）
 *
 * **返回键为 `supplementItems` 而非 `supplement`**：本版起类型从 `string` 变为 `string[]`，
 * 同名不同类型是最容易踩的坑；且该键只在 `buildPaymentChannelInitValues` 一处被解构，
 * 改名成本接近零，故一并改名把类型变化暴露在调用点上。
 *
 * **round-trip 等价性降级为「多重集等价」**：`serializePaymentFieldValue` 把其他项统一
 * 追加到末尾而非原位替换（原型 `zi` 的语义），因此 `['TOKEN', 'Account Updater', 'REFUND']`
 * 往返一次后变为 `['TOKEN', 'REFUND', 'Account Updater']` —— 元素集合不变、顺序可变。
 * 这是原型语义的必然结果而非缺陷，相关断言按「去重后集合相等」而非「序列相等」来写。
 *
 * 备注：`OTHER` 是前端自拟占位，不会由后端回传；若后端后续约定了固定的「其他」码值，
 * 只需把该码值加进下面的 `known` 集合（枚举里已含 `OTHER` 项的字段天然命中 known）
 * @param {object} field 字段元数据（PaymentChannelField）
 * @param {string|string[]|number} raw 详情接口返回的字段值
 * @returns {{value: (string|string[]|undefined), supplementItems: string[]}}
 *          表单值与其他输入组各项（无其他项时为空数组）
 */
export function deserializePaymentFieldValue(field, raw) {
  const known = new Set((field?.enumOptions || []).map((o) => o.value))
  // 无其他输入组的字段不参与「未知值 → OTHER」反解：枚举外的脏数据原样保留
  const canReverse = !!field?.supplementLogic
  const kind = field && field.valueKind

  if (kind === 'stringArray') {
    // `''` 要和 `null` / `undefined` 一样视为「未填」：否则带其他输入组的多值字段会把空串
    // 当成一个枚举外的值，误反解出 `{ value: ['OTHER'], supplementItems: [''] }`，
    // UI 上表现为「选中了其他 + 一个空行」
    const list = Array.isArray(raw)
      ? raw
      : raw === null || raw === undefined || raw === ''
      ? []
      : [raw]
    const supplementItems = []
    const value = []
    list.forEach((v) => {
      const isOther = canReverse && !known.has(v)
      if (isOther) {
        if (!supplementItems.includes(v)) supplementItems.push(String(v))
        if (!value.includes(OTHER_ENUM_VALUE)) value.push(OTHER_ENUM_VALUE)
        return
      }
      if (!value.includes(v)) value.push(v)
    })
    return { value, supplementItems }
  }

  if (kind === 'number') {
    if (raw === null || raw === undefined || raw === '') {
      return { value: undefined, supplementItems: [] }
    }
    return { value: String(raw), supplementItems: [] }
  }

  if (raw === undefined || raw === null || raw === '') {
    return { value: undefined, supplementItems: [] }
  }
  if (!canReverse || known.has(raw)) return { value: raw, supplementItems: [] }
  return { value: OTHER_ENUM_VALUE, supplementItems: [String(raw)] }
}

// 「其他」补充文本框的末级字段名：与 getSupplementFormName 拼出
// `cardPaymentChannel_basicAbility__other` 这种**顶层扁平键**
// 命名规则：嵌套路径 [module, fieldName] = 结构化后端对象；扁平键 = 辅助输入（不进请求体）
export const PAYMENT_OTHER_FIELD_NAME = 'other'

// 模块键 -> 字段元数据；供 buildPaymentChannelOverrides 按已选模块取字段表
const PAYMENT_CHANNEL_FIELDS_MAP = {
  [PAYMENT_CHANNEL_MODULE.CARD]: CARD_PAYMENT_FIELDS,
  [PAYMENT_CHANNEL_MODULE.THIRD_PARTY]: THIRD_PARTY_PAYMENT_FIELDS,
}

/**
 * 取某字段「其他输入组」的各项文本
 * `supplementValues` 是整个 `form.getFieldsValue(true)`（输入组是顶层扁平键，不在 module 命名空间内）。
 * 传了 `module` 时按 `getSupplementFormName` 精确取键；未传时退化为后缀匹配，
 * 以便归集层在不知道模块名的情况下也能取到（键名形如 `*_${fieldName}__other`）
 *
 * **返回值恒为数组**：输入组由 `Form.List` 承载，值天然是数组，但未填 / 清空后可能是
 * `undefined`，历史草稿里还可能残留单个字符串。这里统一把非数组归一为 `[]`，
 * 避免把字符串喂进 `serializePaymentFieldValue` —— 那边 `Array.isArray` 判否会直接丢掉全部其他文本。
 * @param {object} supplementValues 扁平表单值
 * @param {string} module 模块键（PAYMENT_CHANNEL_MODULE 之一），可为空
 * @param {string} fieldName 父字段名
 * @returns {string[]} 其他输入组各项，未填返回空数组
 */
function getPaymentSupplementItems(supplementValues, module, fieldName) {
  const flat = supplementValues || {}
  const toItems = (v) => (Array.isArray(v) ? v : [])
  if (module) {
    const exact = flat[getSupplementFormName(module, fieldName, PAYMENT_OTHER_FIELD_NAME)]
    if (exact !== undefined) return toItems(exact)
  }
  const suffix = `_${fieldName}__${PAYMENT_OTHER_FIELD_NAME}`
  const hit = Object.keys(flat).find((k) => k.endsWith(suffix))
  return hit ? toItems(flat[hit]) : []
}

/**
 * 扩展表单某模块的表单值 -> 提交对象（需求 1.9 / 1.10 / 1.11 / 4.13 / 4.14 的落点）
 *
 * **两步法**：
 * 1. 先按字段表 `reduce` 铺满全部键并一律置 `null`
 * 2. 再只覆盖 `isPaymentFieldVisible` 为真的字段，走 `serializePaymentFieldValue`
 *
 * 这样「键恒存在」与「空值一律 `null`」是结构上的既成事实，不依赖每个分支都记得写对。
 * 不可见字段、未填字段、以及 UI 没清干净的残留值，统统在第一步被定义为 `null`。
 * UI 清空是副作用（受渲染时序 / preserve / 卸载顺序影响），后端要求的「键恒存在、隐藏值为空」
 * 是对请求体的约束，因此由本函数兜底而非依赖 UI。
 *
 * **本版最易改漏的一处**：旧实现在循环内「按 `valueKind` 造空值」（`stringArray → []`，否则 `''`）。
 * 该写法已彻底删除 —— 本版之后 `valueKind` 只在 `serializePaymentFieldValue` 与
 * `formatPaymentChannelValue` 两处被读到，它的语义已收窄为「只决定序列化形态」，不再兼管空值。
 *
 * `exemptionAmount` 的 number 转换**不在本函数做**，由 `serializePaymentFieldValue` 按
 * `valueKind` 分派，避免归集层出现字段名硬编码。
 * @param {Array} fields 字段元数据数组（CARD_PAYMENT_FIELDS / THIRD_PARTY_PAYMENT_FIELDS）
 * @param {object} moduleValues 该模块的表单值，即 form.getFieldValue(module)，键为 fieldName
 * @param {object} supplementValues 扁平表单值（整个 form.getFieldsValue(true)），内含其他输入组键
 * @param {string} [module] 模块键，传入可让其他输入组键精确匹配
 * @returns {object} 待提交的通道对象，键集合恒等于字段表的 fieldName 集合
 */
export function collectPaymentChannelValues(fields, moduleValues, supplementValues, module) {
  const values = moduleValues || {}
  const list = Array.isArray(fields) ? fields.filter((f) => f && f.fieldName) : []
  const result = list.reduce((acc, field) => {
    acc[field.fieldName] = null
    return acc
  }, {})
  list.forEach((field) => {
    if (!isPaymentFieldVisible(field, values)) return
    const items = field.supplementLogic
      ? getPaymentSupplementItems(supplementValues, module, field.fieldName)
      : undefined
    result[field.fieldName] = serializePaymentFieldValue(field, values[field.fieldName], items)
  })
  return result
}

/**
 * 保存请求里 `cardPaymentChannel` / `thirdPartyPaymentChannel` 两键的覆盖补丁
 * 两键**恰有 0 或 1 个非 null**：
 * - 区隐藏（`sectionVisible` 为假）或未选模块（`module` 为空）：两键均为 `null`（需求 1.9）
 * - 已选卡支付：`cardPaymentChannel` 为归集对象，`thirdPartyPaymentChannel` 为 `null`（需求 1.7）
 * - 已选三方支付：反之（需求 1.8）
 * `module` 为未知值时按「未选模块」处理，避免往请求体里塞出第三个键
 * @param {boolean} sectionVisible 扩展表单区是否展开（走 isPaymentChannelSectionVisible）
 * @param {string} module 已选模块键（PAYMENT_CHANNEL_MODULE 之一）
 * @param {object} moduleValues 该模块的表单值，即 form.getFieldValue(module)
 * @param {object} supplementValues 扁平表单值（整个 form.getFieldsValue(true)）
 * @returns {{cardPaymentChannel: (object|null), thirdPartyPaymentChannel: (object|null)}} 覆盖补丁
 */
export function buildPaymentChannelOverrides(
  sectionVisible,
  module,
  moduleValues,
  supplementValues
) {
  const overrides = { cardPaymentChannel: null, thirdPartyPaymentChannel: null }
  if (!sectionVisible || !module) return overrides
  const fields = PAYMENT_CHANNEL_FIELDS_MAP[module]
  if (!fields) return overrides
  overrides[module] = collectPaymentChannelValues(fields, moduleValues, supplementValues, module)
  return overrides
}

/**
 * 详情 / 草稿返回的通道对象 -> 表单初始值（`collectPaymentChannelValues` 的逆向入口）
 * 逐字段走 `deserializePaymentFieldValue`：枚举外的值反解为 `OTHER` 占位 + 原文逐条写进其他输入组
 *
 * **其他输入组的值是 `string[]`（本版起）**：`deserializePaymentFieldValue` 的返回键已由
 * `supplement`（`string`）改名为 `supplementItems`（`string[]`），本函数是它唯一的解构点。
 *
 * **空数组归一为 `undefined`**：输入组由 `Form.List` 承载，喂 `[]` 与喂 `undefined` 的渲染结果
 * 相同（都是零行），但 `undefined` 才是 Antd「该字段未填」的规范表示，也与 `clearHiddenPaymentFields`
 * / `buildSupplementClears` / 既有 `clearHiddenSupplements` 的清空写法一致。
 * 取舍点在于：若直接把空数组塞进 `setFieldsValue`，部分 `Form.List` 用法会按「已有一项空值」
 * 渲染出一个空行，用户看到的是「没填却多了一行」。宁可统一走未填态。
 * @param {string} module 模块键（PAYMENT_CHANNEL_MODULE 之一），用于拼其他输入组的扁平键名
 * @param {Array} fields 字段元数据数组
 * @param {object} raw 详情返回的 cardPaymentChannel / thirdPartyPaymentChannel 对象
 * @returns {{moduleValues: object, supplementValues: object}}
 *          `moduleValues` 以 fieldName 为键，可直接 `form.setFieldsValue({ [module]: moduleValues })`；
 *          `supplementValues` 是扁平补丁（值为 `string[]` 或 `undefined`），
 *          可直接 `form.setFieldsValue(supplementValues)`
 */
export function buildPaymentChannelInitValues(module, fields, raw) {
  const moduleValues = {}
  const supplementValues = {}
  ;(fields || []).forEach((field) => {
    const name = field && field.fieldName
    if (!name) return
    const { value, supplementItems } = deserializePaymentFieldValue(
      field,
      raw ? raw[name] : undefined
    )
    moduleValues[name] = value
    if (field.supplementLogic) {
      // 空数组归一为 undefined，让 Form.List 回到零行空态而不是渲染一个空行
      supplementValues[getSupplementFormName(module, name, PAYMENT_OTHER_FIELD_NAME)] =
        supplementItems.length > 0 ? supplementItems : undefined
    }
  })
  return { moduleValues, supplementValues }
}

/**
 * 父字段 onChange 后即时清空当前不可见的字段与其他输入组（体验层，与归集层兜底互为双保险）
 * 与既有 `clearHiddenSupplements` 同一模式：取父值 → 判定不可见 → `setFieldValue(name, undefined)`。
 * 目的是让「`isChannelSupport3ds` 由 T 切 F 再切回 T」时下拉回到未选态，而非显示上一轮残留值（需求 4.3）
 *
 * **其他输入组仍置 `undefined`，不改为 `[]`**（本版起输入组的值是 `string[]`，但清空写法不变）：
 * 对 `Form.List` 而言两者渲染结果相同（都是零行），而 `undefined` 才是 Antd「该字段未填」的
 * 规范表示，也与既有 `clearHiddenSupplements` 一致；归集层的 `getPaymentSupplementItems` 已对
 * 非数组做 `[]` 归一，`serializePaymentFieldValue` 对两者的处理完全等价，提交结果相同。
 * 行为既然等价，就选与既有模式一致的那个。
 * @param {object} form Antd form 实例
 * @param {string} module 模块键，字段的嵌套路径首段
 * @param {Array} fields 字段元数据数组
 */
/**
 * 通道对象是否为「空壳」
 *
 * 后端要求 cardPaymentChannel / thirdPartyPaymentChannel 两键恒存在，草稿暂存会提交
 * 所有键都为空的对象。这类空壳不应触发选中模块，否则一打开草稿就被迫进入扩展表单。
 * 判空范围：falsy / 非对象 / 所有值均为 '' | null | undefined | 空数组
 *
 * 原先只是 demand-create-v2/index.jsx 里的局部函数，评审页也要按同一口径判「有没有填过
 * 支付通道」，故抽到 helpers 共用，避免两边各写一份判空
 */
export function isEmptyPaymentChannel(raw) {
  if (!raw || typeof raw !== 'object') return true
  return Object.keys(raw).every((key) => {
    const val = raw[key]
    if (Array.isArray(val)) return val.length === 0
    return val === '' || val == null
  })
}

/**
 * 从详情 body 里判定「已填写的那个支付通道模块」
 * 两键恰有 0 或 1 个非空壳；都为空壳时返回 null（未填过支付通道）
 * @returns {{ module: string, fields: Array, raw: object } | null}
 */
export function resolvePaymentChannelModule(body) {
  const card = body && body.cardPaymentChannel
  const thirdParty = body && body.thirdPartyPaymentChannel
  if (!isEmptyPaymentChannel(card)) {
    return {
      module: PAYMENT_CHANNEL_MODULE.CARD,
      fields: PAYMENT_CHANNEL_FIELDS_MAP[PAYMENT_CHANNEL_MODULE.CARD],
      raw: card,
    }
  }
  if (!isEmptyPaymentChannel(thirdParty)) {
    return {
      module: PAYMENT_CHANNEL_MODULE.THIRD_PARTY,
      fields: PAYMENT_CHANNEL_FIELDS_MAP[PAYMENT_CHANNEL_MODULE.THIRD_PARTY],
      raw: thirdParty,
    }
  }
  return null
}

export function clearHiddenPaymentFields(form, module, fields) {
  if (!form || !module) return
  const moduleValues = form.getFieldValue(module) || {}
  ;(fields || []).forEach((field) => {
    const name = field && field.fieldName
    if (!name) return
    const visible = isPaymentFieldVisible(field, moduleValues)
    if (!visible) form.setFieldValue([module, name], undefined)
    if (!field.supplementLogic) return
    // 字段本身隐藏，或值里不再含「其他」，补充框一并清空（需求 4.5）
    const supplementVisible = visible && isPaymentSupplementVisible(field, moduleValues[name])
    if (!supplementVisible) {
      form.setFieldValue(getSupplementFormName(module, name, PAYMENT_OTHER_FIELD_NAME), undefined)
    }
  })
}

/**
 * 整模块其他输入组的清空补丁：切换模块 / 收起扩展表单区时一次性清掉另一侧的输入组
 * 嵌套对象一行 `form.setFieldValue(module, undefined)` 即可清空，
 * 但输入组是顶层扁平键，不在 module 命名空间内，需按字段列表逐个置 `undefined`
 *
 * **仍置 `undefined`，不改为 `[]`**（同 `clearHiddenPaymentFields` 的结论）：`Form.List` 下
 * 两者都渲染零行，`undefined` 是 Antd「未填」的规范表示且与既有清空写法一致；归集层已对非数组
 * 做 `[]` 归一，提交结果等价。返回值语义因此保持不变（`{ [扁平键]: undefined }`），
 * `index.jsx` 里收起扩展表单区的清空 effect 无需连带改动。
 * @param {string} module 待清空的模块键
 * @param {Array} fields 该模块的字段元数据数组
 * @returns {object} 扁平补丁 `{ [supplementName]: undefined }`，直接喂给 form.setFieldsValue
 */
export function buildSupplementClears(module, fields) {
  const clears = {}
  ;(fields || []).forEach((field) => {
    const name = field && field.fieldName
    if (!name || !field.supplementLogic) return
    clears[getSupplementFormName(module, name, PAYMENT_OTHER_FIELD_NAME)] = undefined
  })
  return clears
}
/**
 * 扩展表单字段自身的校验规则（需求 2.4 / 2.5 / 4.1 / 4.2 的落点）
 * - **不可见时返回 `[]`**：条件必填字段隐藏后不得阻断提交，「可见 ⇔ 必填生效」
 * - 可见且 `required === true` 时加必填规则（元数据里条件必填字段的 `required` 也是 `true`，
 *   是否生效完全由 `visible` 决定，与 `isPaymentFieldVisible` 的判定共用一个入口）
 * - `numericPositive` 为真时追加正数 validator（走 `isNumericPositiveValue`，服务 `exemptionAmount`，
 *   该字段语义本版已由「仅数字串」变为「大于 0 的数值」），报 `messages.positiveNumber`
 * - `pattern` 为 `RegExp` 时追加格式 validator（服务 `collectionId`），报 `messages.pattern`
 * - 两个 validator 统一用局部 `skipBlank` 放过空值（`''` / `null` / `undefined`），
 *   由必填规则单独报错，避免一个空值同时报两条提示
 * - **刻意用 validator 而非 Antd 原生的 `{ pattern }` 规则**：原生 `pattern` 规则对空串
 *   也判定失败，会与必填规则双重报错；包成 validator 后才能统一走 `skipBlank` 放过
 * 备注（design「Open Questions」第 6）：`exemptionAmount` 暂按**单个**数值校验，
 * 文档示例「如 500，250」的多值形态不支持；若后续确认支持多值，只需在此放宽 validator 并约定分隔符
 * @param {object} field 字段元数据（PaymentChannelField）
 * @param {boolean} visible 该字段当前是否可见（走 isPaymentFieldVisible）
 * @param {{required?: string, positiveNumber?: string, pattern?: string}} messages 文案，由调用方传入
 *        （`required` 用 `t('demandCreate.validate.required', [label])`，
 *        `positiveNumber` 用 `t('demandCreate.payChannel.positiveNumber')`，
 *        `pattern` 用 `t('demandCreate.payChannel.collectionIdPattern')`；
 *        文案在外部拼装是因为 `label` 要按语言取自 `fieldLabel` / `fieldLabelEn`）
 * @returns {Array} Antd Form.Item 的 rules 数组
 */
export function getPaymentFieldRules(field, visible, messages) {
  if (!visible) return []
  const msg = messages || {}
  const rules = []
  if (field?.required === true) {
    rules.push({ required: true, message: msg.required })
  }
  // 空值统一放过，交给必填规则报错，避免一个空值报两条提示
  const skipBlank = (v) => v === '' || v === null || v === undefined
  if (field?.numericPositive) {
    rules.push({
      validator: (_rule, value) =>
        skipBlank(value) || isNumericPositiveValue(value)
          ? Promise.resolve()
          : Promise.reject(new Error(msg.positiveNumber)),
    })
  }
  if (field?.pattern instanceof RegExp) {
    rules.push({
      validator: (_rule, value) =>
        skipBlank(value) || field.pattern.test(String(value))
          ? Promise.resolve()
          : Promise.reject(new Error(msg.pattern)),
    })
  }
  return rules
}

/**
 * 其他输入组的**列表级**校验规则（需求 4.8 的落点）
 * - 挂在 `Form.List` 的 `rules` 上（不是单个输入框的 rules），错误用 `<Form.ErrorList />` 渲染；
 *   因此 validator 的第二参是整个列表的值（`string[]`），而非某一行的文本
 * - 语义：组**可见时组内至少要有一条 trim 后非空**的文本项；不可见时不校验
 * - 与既有 `getSupplementRules` 的差异沿用上一版：后者判的是 `field.required === true`，
 *   那里的 `field` 是**补充字段自己**的元数据；而扩展表单的 `supplementLogic` 挂在**父字段**上，
 *   父字段的 `required` 指**父字段自己**是否必填（如 `basicAbility` 本版已改选填），
 *   **不能当成输入组的必填性**——这是两个独立的校验
 * - 不可见时返回 `[]`，与 `getPaymentFieldRules` 同构
 * @param {object} field 父字段元数据（PaymentChannelField），仅为与同族函数签名同构而保留
 * @param {boolean} visible 其他输入组当前是否可见（走 isPaymentSupplementVisible）
 * @param {string} message 提示文案（`t('demandCreate.payChannel.otherGroupRequired')`）
 * @returns {Array} Antd Form.List 的列表级 rules 数组
 */
export function getPaymentSupplementRules(field, visible, message) {
  if (!visible) return []
  return [
    {
      validator: (_rule, items) =>
        hasNonEmptyOtherItem(items) ? Promise.resolve() : Promise.reject(new Error(message)),
    },
  ]
}

// 政府补贴需求类型码值
// 备注（design「Open Questions」第 3）：码值已在 `src/services/api.json` 的 `jobType` 枚举中
// 确认存在 `GOVERNMENT_SUBSIDY`；但 redux `enumMap` 是否下发该码值未经验证，
// 故 getJobTypeOptions 保留前端兜底追加分支
// 评审页 `demand-review/constants.js` 另有一份同值常量，两处各自定义是刻意的：
// 避免创建页 helpers 反向依赖评审页模块
export const GOVERNMENT_SUBSIDY_JOB_TYPE = 'GOVERNMENT_SUBSIDY'

/**
 * 需求类型下拉选项（需求 6.1）
 * 数据源优先 `enumMap.CampaignV2JobType`，兼容旧键 `enumMap.CampaignType`；
 * 枚举里缺「政府补贴」时前端兜底追加一项，保证该类型恒可选
 * `label: isEn ? value : label` 沿用 index.jsx 现有写法（英文环境直接展示码值）
 * @param {object} enumMap redux 的 enumMap
 * @param {boolean} isEn 是否英文环境
 * @returns {Array<{value: string, label: string}>} Antd Select 选项
 */
export function getJobTypeOptions(enumMap, isEn) {
  const map = (enumMap && (enumMap.CampaignV2JobType || enumMap.CampaignType)) || {}
  const opts = Object.entries(map).map(([value, label]) => ({ value, label: isEn ? value : label }))
  if (!opts.some((o) => o.value === GOVERNMENT_SUBSIDY_JOB_TYPE)) {
    opts.push({
      value: GOVERNMENT_SUBSIDY_JOB_TYPE,
      label: isEn ? GOVERNMENT_SUBSIDY_JOB_TYPE : t('demandCreate.jobType.governmentSubsidy'),
    })
  }
  return opts
}

/**
 * 「需求链接」（larkDocUrl）是否展示（需求 6.2）
 * 政府补贴无飞书文档可解析，恒隐藏；其余类型恒展示
 * 调用方须把同一返回值同时用于渲染与 `rules`，保证「隐藏 ⇔ 跳过必填」
 * @param {string} jobType 需求类型码值
 * @returns {boolean} 是否展示该字段
 */
export function isLarkDocUrlVisible(jobType) {
  return jobType !== GOVERNMENT_SUBSIDY_JOB_TYPE
}

/**
 * 需求名称的默认值（需求 6.3 / 6.4）
 * 政府补贴且名称为空（含纯空白）时给出默认名「政府补贴」；
 * 其余情形原样返回当前值（用户已填的名称不被覆盖，非政府补贴不注入默认名）
 * @param {string} jobType 需求类型码值
 * @param {string} currentName 当前需求名称
 * @returns {string} 应写回表单的名称
 */
export function resolveDefaultName(jobType, currentName) {
  const blank =
    currentName === null || currentName === undefined || String(currentName).trim() === ''
  if (jobType === GOVERNMENT_SUBSIDY_JOB_TYPE && blank) {
    return t('demandCreate.jobType.governmentSubsidy')
  }
  return currentName
}

/**
 * 详情返回的 couponInfos -> Form.List 初始值（需求 7.3 / 7.9）
 * `null` / `undefined` / 非数组 / 空数组一律返回 `[{}]`，保证至少保留一组录入行；
 * 非空数组按原顺序映射，只取 `couponId` / `description` 两个键，
 * 缺值归一为 `''`（Antd Input 的受控空值）
 * @param {*} raw 详情接口返回的 couponInfos
 * @returns {Array<object>} Form.List 的初始值，长度恒 ≥ 1
 */
export function normalizeCouponInfos(raw) {
  if (!Array.isArray(raw) || raw.length === 0) return [{}]
  return raw.map((it) => ({
    couponId: it && it.couponId !== undefined && it.couponId !== null ? it.couponId : '',
    description:
      it && it.description !== undefined && it.description !== null ? it.description : '',
  }))
}

/**
 * 保存请求里 `couponInfos` 的取值（需求 6.6 / 7.7 / 7.8）
 * - 非政府补贴：返回 `null`（键恒存在、值为空，与 brand / 支付通道的「隐藏即 null」写法一致）
 * - 政府补贴：按界面顺序返回数组，元素键**恰为** `couponId` / `description`
 *   （不透传 Antd Form.List 可能带入的其他键），两值 `trim` 后空值归一为 `''`
 * - 政府补贴但 `list` 非数组（组件尚未挂载 / 值未初始化）：返回 `[]` 而非 `null`，
 *   以免与需求 7.7「政府补贴须携带数组」冲突；必填校验由 Form.List 的 rules 负责
 * @param {string} jobType 需求类型码值
 * @param {Array} list Form.List 的当前值（form.getFieldValue('couponInfos')）
 * @returns {Array<{couponId: string, description: string}>|null} 待提交的 couponInfos
 */
export function buildCouponInfosPayload(jobType, list) {
  if (jobType !== GOVERNMENT_SUBSIDY_JOB_TYPE) return null
  if (!Array.isArray(list)) return []
  const text = (v) => (v === undefined || v === null ? '' : String(v).trim())
  return list.map((it) => ({
    couponId: text(it && it.couponId),
    description: text(it && it.description),
  }))
}

/**
 * 某组券信息的删除操作是否可用（需求 7.6）
 * 仅剩一组时禁用删除，保证至少保留一组录入行
 * @param {number} len 当前组数（Form.List 的 fields.length）
 * @returns {boolean} 删除是否可用
 */
export function canRemoveCoupon(len) {
  return Number(len) > 1
}
/**
 * 按风控阶段把字段表切成有序分段（需求 1.14 / 1.15 / 1.16 的落点）
 * - 段顺序恒为 `PHASE_ORDER` 的子序列（基础 → 事前 → 事中 → 事后）
 * - **空段不产出**：卡支付没有「事后」阶段的字段，结果里不会出现空的事后段，
 *   界面上也就不会多出一张空卡片
 * - 段内字段顺序与字段表的行序一致（`filter` 天然保序）
 * - `phase` 缺失或不在 `PHASE_ORDER` 内的字段不进任何段，**静默丢弃而非抛错**：
 *   这类数据属于元数据错误，运行时抛错会被一条元数据笔误把整个创建页打白；
 *   该风险由任务 1.4 的「字段元数据结构完备」属性测试在 CI 侧拦住
 * - `fields` 非数组时返回 `[]`
 * @param {Array} fields 字段元数据数组（CARD_PAYMENT_FIELDS / THIRD_PARTY_PAYMENT_FIELDS）
 * @returns {Array<{phase: string, fields: Array}>} 有序分段
 */
export function getPhaseSections(fields) {
  const list = Array.isArray(fields) ? fields : []
  return PHASE_ORDER.map((phase) => ({
    phase,
    fields: list.filter((f) => f && f.phase === phase),
  })).filter((section) => section.fields.length > 0)
}

/**
 * `collectionId`（通道编码）的大写规范化（需求 2.2 / 3.3）
 * 语义恒等于 `String(value).toUpperCase()`，**幂等**：
 * `normalizeUpperCase(normalizeUpperCase(v)) === normalizeUpperCase(v)`
 * 空值（`null` / `undefined` / `''`）归一为 `''`，
 * 避免接管 `onChange` 时往 `setFieldValue` 里写进字符串 `'UNDEFINED'` / `'NULL'`
 * @param {*} value 输入框当前值
 * @returns {string} 规范化后的大写字符串
 */
export function normalizeUpperCase(value) {
  if (value === null || value === undefined) return ''
  return String(value).toUpperCase()
}

/**
 * 是否为「可转为有限正数」的值（需求 2.5，`exemptionAmount` 的校验落点）
 * 语义恒等于 `Number.isFinite(Number(v)) && Number(v) > 0`：
 * - `''` / `null` / `undefined` / 纯空白 → `false`（`Number('')` 为 0，不大于 0，天然落到 false）
 * - `'0'` / `'-1'` / `'-0.5'` → `false`
 * - `'500'` / `'0.01'` / `' 250 '` / `'1e3'` → `true`
 * - `'abc'` / `'12a'` / 全角数字 `'５００'` / `NaN` / `Infinity` → `false`
 * 刻意直接用 `Number()` 以对齐原型（原型校验即 `Number.isFinite(Number(e)) && Number(e) > 0`），
 * **不额外收紧**：不禁止科学计数法、不禁止首尾空白（`Number(' 1 ')` 为 1 是 JS 语义，原型就是这样），
 * 避免前端行为与原型分叉
 * 本函数**替代已移除的 `isNumericOnlyValue`**：后者语义是 `/^\d+$/`（仅 ASCII 数字串），
 * 与本版 `exemptionAmount` 的「正数」语义不同（旧实现会拒掉 `'0.5'`、放过 `'0'`）
 * @param {*} value 待判定的值
 * @returns {boolean} 是否为有限正数
 */
export function isNumericPositiveValue(value) {
  if (value === null || value === undefined) return false
  const n = Number(value)
  return Number.isFinite(n) && n > 0
}

/**
 * 其他输入组内是否存在非空项（需求 4.8，`getPaymentSupplementRules` 的判定依据）
 * 过滤口径与 `serializePaymentFieldValue` 的 `others` 处理**同源**：
 * 两处都是 `String(v).trim()` 后判非空，保证「校验放行」与「提交后非空」口径一致
 *（否则会出现「校验通过但提交值为空」或反之的错配）
 * - 非数组 / `undefined` / `null` → `false`
 * - 空数组、全空白项数组（如 `['', '  ']`）→ `false`
 * - 含任一 `trim` 后非空项 → `true`
 * @param {*} items 其他输入组的当前值（Form.List 的值，期望为 string[]）
 * @returns {boolean} 是否存在非空项
 */
export function hasNonEmptyOtherItem(items) {
  return (Array.isArray(items) ? items : []).some(
    (v) => v !== undefined && v !== null && String(v).trim() !== ''
  )
}
