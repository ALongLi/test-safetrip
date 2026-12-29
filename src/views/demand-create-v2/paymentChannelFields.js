/**
 * 支付通道扩展表单（卡支付通道接入 / 三方支付接入）的字段元数据与枚举常量。
 *
 * 体积大的共享枚举（收单国 231 条 / 币种 60 条）单独放在 ./paymentChannelEnums，
 * 本文件只放小枚举与字段元数据；两份枚举在此 re-export，调用方统一从本文件取用。
 *
 * @typedef {object} PaymentChannelField
 * @property {string} fieldName       后端键名（camelCase），同时作为 Form.Item 的末级 name
 * @property {string} fieldLabel      中文标签
 * @property {string} fieldLabelEn    英文标签
 * @property {string} phase           所属风控阶段，取 PAYMENT_PHASE 之一
 *                                    （'基础' / '事前' / '事中' / '事后'），决定渲染在哪张分段卡片
 * @property {boolean} [updated]      本版新增或调整的字段，标签旁展示「本次更新」徽标
 * @property {'text'|'select'|'multiSelect'} interactionType 控件类型，直接喂给既有 renderControlByType
 * @property {'string'|'stringArray'|'number'} valueKind
 *           提交值形态。语义已收窄为「只决定序列化形态」，不再用于造空值——
 *           原先它还兼管「隐藏时写什么空值」（'' / []），本版空值统一为 null，该职责已删除。
 *           'string' -> 字符串或 null；'stringArray' -> 字符串数组或 null；'number' -> number 或 null
 * @property {boolean} required       是否必填（条件必填字段也写 true，由 visibleWhen 决定是否生效）
 * @property {boolean} [numericPositive] 正数校验（exemptionAmount），替代已移除的 numericOnly
 * @property {boolean} [upperCase]    输入时自动转大写（collectionId）
 * @property {RegExp} [pattern]       格式校验正则（collectionId）
 * @property {boolean} [showSearch]   下拉是否支持输入模糊匹配
 * @property {Array<{value:string,label:string,labelEn:string}>} [enumOptions] 下拉选项
 * @property {{field:string,triggerValue:string[],matchMode:'equals'|'contains'}} [visibleWhen]
 *           条件必填/显隐：父字段取到 triggerValue 时本字段才展示并校验
 * @property {{triggerValue:string[],matchMode:'equals'|'contains'}} [supplementLogic]
 *           「其他」输入组的触发条件；存在该键即表示本字段带其他输入组（值为 string[]）
 */

import { COLLECTION_REGION_OPTIONS, CURRENCY_OPTIONS } from './paymentChannelEnums'

export { COLLECTION_REGION_OPTIONS, CURRENCY_OPTIONS }

// 两个互斥模块的键名，同时作为 Antd 表单的嵌套路径首段与后端请求体的键
export const PAYMENT_CHANNEL_MODULE = {
  CARD: 'cardPaymentChannel',
  THIRD_PARTY: 'thirdPartyPaymentChannel',
}

// 「其他」的纯前端占位码值：提交时一定被补充文本替换或剔除，不会出现在请求体里
export const OTHER_ENUM_VALUE = 'OTHER'

// 风控阶段：值用中文字面量（与 requirements 的 phase 取值一致），同时作为分组键
export const PAYMENT_PHASE = {
  BASE: '基础',
  BEFORE: '事前',
  DURING: '事中',
  AFTER: '事后',
}

// 分段渲染的阶段顺序，getPhaseSections 按此顺序产出段；卡支付无「事后」段时该段不产出
export const PHASE_ORDER = [
  PAYMENT_PHASE.BASE,
  PAYMENT_PHASE.BEFORE,
  PAYMENT_PHASE.DURING,
  PAYMENT_PHASE.AFTER,
]

// 阶段 -> 徽标配色 + 文案 locale key。配色取自原型（事前蓝、事中橙、事后绿、基础灰）
export const PHASE_META = {
  [PAYMENT_PHASE.BASE]: { color: 'default', localeKey: 'demandCreate.payChannel.phase.base' },
  [PAYMENT_PHASE.BEFORE]: { color: 'blue', localeKey: 'demandCreate.payChannel.phase.before' },
  [PAYMENT_PHASE.DURING]: { color: 'orange', localeKey: 'demandCreate.payChannel.phase.during' },
  [PAYMENT_PHASE.AFTER]: { color: 'green', localeKey: 'demandCreate.payChannel.phase.after' },
}

// 阶段 -> locale key 的英文段，避免把中文阶段名拼进 locale key
export const PHASE_LOCALE_SEG = {
  [PAYMENT_PHASE.BASE]: 'base',
  [PAYMENT_PHASE.BEFORE]: 'before',
  [PAYMENT_PHASE.DURING]: 'during',
  [PAYMENT_PHASE.AFTER]: 'after',
}

// 卡支付 prepayType（多选）
export const PREPAY_TYPE_OPTIONS = [
  { value: 'CCARD', label: 'CCARD', labelEn: 'CCARD' },
  { value: 'DCARD', label: 'DCARD', labelEn: 'DCARD' },
]

// collectionId 格式：字母开头，其后仅字母、数字与英文句点
export const COLLECTION_ID_PATTERN = /^[A-Za-z][A-Za-z0-9.]*$/

// 布尔下拉：扩展表单内全部布尔字段共用，valueKind 恒为 'string'，空值是 ''（未填）而非 'F'
export const BOOL_OPTIONS = [
  { value: 'T', label: '是', labelEn: 'Yes' },
  { value: 'F', label: '否', labelEn: 'No' },
]

// 支持的卡组（14 条，value 与中英 label 同为原字面量）
export const CARD_GROUP_OPTIONS = [
  { value: 'KOREA', label: 'KOREA', labelEn: 'KOREA' },
  {
    value: 'DINERS CLUB INTERNATIONAL',
    label: 'DINERS CLUB INTERNATIONAL',
    labelEn: 'DINERS CLUB INTERNATIONAL',
  },
  { value: 'EFTPOS', label: 'EFTPOS', labelEn: 'EFTPOS' },
  { value: 'NSPK MIR', label: 'NSPK MIR', labelEn: 'NSPK MIR' },
  { value: 'JCB', label: 'JCB', labelEn: 'JCB' },
  { value: 'CHINA UNION PAY', label: 'CHINA UNION PAY', labelEn: 'CHINA UNION PAY' },
  { value: 'VISA', label: 'VISA', labelEn: 'VISA' },
  { value: 'MASTERCARD', label: 'MASTERCARD', labelEn: 'MASTERCARD' },
  { value: 'MADA', label: 'MADA', labelEn: 'MADA' },
  { value: 'AMERICAN EXPRESS', label: 'AMERICAN EXPRESS', labelEn: 'AMERICAN EXPRESS' },
  { value: 'ELO', label: 'ELO', labelEn: 'ELO' },
  { value: 'MAESTRO', label: 'MAESTRO', labelEn: 'MAESTRO' },
  { value: 'CARTESBANCAIRES', label: 'CARTESBANCAIRES', labelEn: 'CARTESBANCAIRES' },
]

// 接入的主体（8 条）
export const RISK_BIZ_BRAND_OPTIONS = [
  { value: 'TRIP', label: 'Trip', labelEn: 'Trip' },
  { value: 'TRAINPAL', label: 'TrainPal', labelEn: 'TrainPal' },
  { value: 'TRAVIX', label: 'Travix', labelEn: 'Travix' },
  { value: 'TEAFLIGHT', label: 'TeaFlight', labelEn: 'TeaFlight' },
  { value: 'TRIPBIZ', label: 'TripBiz', labelEn: 'TripBiz' },
  { value: 'CTRIP', label: '携程', labelEn: 'Ctrip' },
  { value: 'CTRIPBIZ', label: '携程商旅', labelEn: 'Ctrip Corporate Travel' },
  { value: 'YONGAN', label: '永安', labelEn: 'Yongan' },
]

// 基础能力（带「其他」输入组）：
// 前 4 项是标准枚举（即会原样提交给后端的码值集合），
// 末项 OTHER 是纯 UI 占位——它只出现在下拉里，用于触发「其他输入组」，
// 经 serializePaymentFieldValue 处理后一定被剔除或替换为用户填写的文本，绝不进请求体
export const BASIC_ABILITY_OPTIONS = [
  { value: 'TOKEN', label: 'Tokenization', labelEn: 'Tokenization' },
  { value: 'INSTALLMENT', label: 'Installment', labelEn: 'Installment' },
  { value: 'REFUND', label: 'Refund', labelEn: 'Refund' },
  { value: 'RECURRING', label: 'Recurring', labelEn: 'Recurring' },
  { value: OTHER_ENUM_VALUE, label: '其他', labelEn: 'Other' },
]

// 支持的 3ds 模式
// 需求表格只给了两个展示串、未区分码值与标签，暂定 value 与中英 label 同为原字面量，
// 待后端确认码值约定（见 .kiro/specs/demand-phase3/design.md「Open Questions」第 7 条）
export const THREE_DS_MODE_OPTIONS = [
  { value: 'full stack', label: 'full stack', labelEn: 'full stack' },
  { value: 'stand alone', label: 'stand alone', labelEn: 'stand alone' },
]

// 收集方式（拒付收集方式与 TC40 收集方式共用，均带「其他」补充框）
export const COLLECTION_METHOD_OPTIONS = [
  { value: 'API', label: 'API', labelEn: 'API' },
  { value: 'WEBHOOK', label: 'Webhook', labelEn: 'Webhook' },
  { value: 'EMAIL', label: '邮件', labelEn: 'Email' },
  { value: 'SFTP', label: 'SFTP', labelEn: 'SFTP' },
  { value: OTHER_ENUM_VALUE, label: '其他', labelEn: 'Other' },
]

// 3ds 验证方式（带「其他」补充框）
export const THREEDS_VALIDATION_OPTIONS = [
  { value: 'EMAIL', label: '邮箱OTP', labelEn: 'Email OTP' },
  { value: 'SMS', label: '短信OTP', labelEn: 'SMS OTP' },
  { value: 'APP', label: 'APP PUSH', labelEn: 'APP PUSH' },
  { value: 'BIOMETRIC', label: '生物识别', labelEn: 'Biometrics' },
  { value: OTHER_ENUM_VALUE, label: '其他', labelEn: 'Other' },
]

// 重试可能包含哪些方式
export const PSP_RETRY_OPTIONS = [
  { value: 'DROP_CVV', label: 'drop cvv', labelEn: 'drop cvv' },
  { value: 'DROP_AVS', label: 'drop avs', labelEn: 'drop avs' },
  { value: 'RETRY_2D_TO_3D', label: '2D转3D', labelEn: '2D to 3D' },
  { value: 'RETRY_3D_TO_2D', label: '3D转2D', labelEn: '3D to 2D' },
  { value: 'STANDARD_2D_RETRY', label: '普通2D重试', labelEn: 'Standard 2D Retry' },
]

// 接入的收银台类型
export const CASHIER_TYPE_OPTIONS = [
  { value: 'standCashier', label: '标准收银台', labelEn: 'Standard Cashier' },
  { value: 'preCashier', label: '前置收银台', labelEn: 'Pre-Cashier' },
  { value: 'lightCashier', label: '轻量收银台', labelEn: 'Lightweight Cashier' },
]

// 资金主要沉淀（托管）主体账户类型（带「其他」补充框）
export const FUND_CUSTODY_OPTIONS = [
  { value: 'a2a_direct_account', label: '账户直连A2A', labelEn: 'A2A Direct Account' },
  { value: 'e_wallet', label: '电子钱包', labelEn: 'E-Wallet' },
  { value: OTHER_ENUM_VALUE, label: '其他', labelEn: 'Other' },
]

// 清算时效与资金确认速度
export const SETTLEMENT_TYPE_OPTIONS = [
  { value: 'real_time_settlement', label: '实时清算', labelEn: 'Real-time Settlement' },
  { value: 'extended_confirmation', label: '延迟确认', labelEn: 'Extended Confirmation' },
]

// 用户资金来源和授信主体类型（带「其他」补充框）
export const FUNDING_SOURCE_OPTIONS = [
  { value: 'own_funds', label: '自有资金', labelEn: 'Own Funds' },
  { value: 'buy_now_pay_later', label: '先买后付', labelEn: 'Buy Now Pay Later' },
  { value: OTHER_ENUM_VALUE, label: '其他', labelEn: 'Other' },
]

// 交互方式或触达场景（带「其他」补充框）
export const PAYMENT_INTERACTION_OPTIONS = [
  { value: 'digital_alias', label: '数字别名', labelEn: 'Digital Alias' },
  { value: 'qr_code', label: '二维码', labelEn: 'QR Code' },
  { value: 'app_to_app', label: 'App-to-APP唤起', labelEn: 'App-to-App' },
  { value: 'barcode', label: '条码', labelEn: 'Barcode' },
  { value: OTHER_ENUM_VALUE, label: '其他', labelEn: 'Other' },
]

/**
 * 卡支付通道接入模块（后端 cardPaymentChannel / CardPaymentChannel）的 28 个字段元数据。
 * 顺序与 requirements.md 需求 2.1 的表格逐行一致，fieldName 与后端 schema 的键名 1:1。
 *
 * 其中 isSupportReturingThreedsValidationMethod / isSupportReturingAvsValidationResult
 * 的拼写照抄后端（Returing 少一个 r），前端不做纠正，否则提交键名对不上。
 */
export const CARD_PAYMENT_FIELDS = [
  {
    fieldName: 'prepayType',
    fieldLabel: 'prepayType',
    fieldLabelEn: 'prepayType',
    phase: PAYMENT_PHASE.BASE,
    interactionType: 'multiSelect',
    valueKind: 'stringArray',
    required: true,
    enumOptions: PREPAY_TYPE_OPTIONS,
  },
  {
    fieldName: 'collectionId',
    fieldLabel: '通道编码/collectionID',
    fieldLabelEn: 'Channel Code / Collection ID',
    phase: PAYMENT_PHASE.BASE,
    interactionType: 'text',
    valueKind: 'string',
    required: true,
    upperCase: true,
    pattern: COLLECTION_ID_PATTERN,
  },
  {
    fieldName: 'acquireName',
    fieldLabel: '新通道/收单渠道官方名称',
    fieldLabelEn: 'Official Name of New Channel / Acquirer',
    phase: PAYMENT_PHASE.BASE,
    interactionType: 'text',
    valueKind: 'string',
    required: true,
  },
  {
    fieldName: 'collectionRegion',
    fieldLabel: '收单国（仅支持单选）',
    fieldLabelEn: 'Acquiring Country (single choice)',
    phase: PAYMENT_PHASE.BASE,
    interactionType: 'select',
    valueKind: 'string',
    required: true,
    showSearch: true,
    enumOptions: COLLECTION_REGION_OPTIONS,
  },
  {
    fieldName: 'currency',
    fieldLabel: '支持的币种',
    fieldLabelEn: 'Supported Currencies',
    phase: PAYMENT_PHASE.BASE,
    interactionType: 'multiSelect',
    valueKind: 'stringArray',
    required: true,
    showSearch: true,
    enumOptions: CURRENCY_OPTIONS,
  },
  {
    fieldName: 'cardGroup',
    fieldLabel: '支持的卡组',
    fieldLabelEn: 'Supported Card Schemes',
    phase: PAYMENT_PHASE.BASE,
    interactionType: 'multiSelect',
    valueKind: 'stringArray',
    required: true,
    enumOptions: CARD_GROUP_OPTIONS,
  },
  {
    fieldName: 'riskBizBrand',
    fieldLabel: '接入的主体',
    fieldLabelEn: 'Onboarding Entities',
    phase: PAYMENT_PHASE.BASE,
    updated: true,
    interactionType: 'multiSelect',
    valueKind: 'stringArray',
    required: true,
    enumOptions: RISK_BIZ_BRAND_OPTIONS,
  },
  {
    fieldName: 'basicAbility',
    fieldLabel: '基础能力',
    fieldLabelEn: 'Basic Abilities',
    phase: PAYMENT_PHASE.BASE,
    updated: true,
    interactionType: 'multiSelect',
    valueKind: 'stringArray',
    // 必填：其他输入组的「至少一条非空」由 getPaymentSupplementRules
    // 独立施加，与本字段的必填性无关
    required: true,
    enumOptions: BASIC_ABILITY_OPTIONS,
    supplementLogic: { triggerValue: [OTHER_ENUM_VALUE], matchMode: 'contains' },
  },
  {
    fieldName: 'isChannelSupport3ds',
    fieldLabel: '是否支持3ds（单选）',
    fieldLabelEn: 'Supports 3DS (single choice)',
    phase: PAYMENT_PHASE.BEFORE,
    interactionType: 'select',
    valueKind: 'string',
    required: true,
    enumOptions: BOOL_OPTIONS,
  },
  {
    fieldName: 'threeDsMode',
    fieldLabel: '支持的3ds模式',
    fieldLabelEn: 'Supported 3DS Modes',
    phase: PAYMENT_PHASE.BEFORE,
    interactionType: 'multiSelect',
    valueKind: 'stringArray',
    required: true,
    enumOptions: THREE_DS_MODE_OPTIONS,
    visibleWhen: { field: 'isChannelSupport3ds', triggerValue: ['T'], matchMode: 'equals' },
  },
  {
    fieldName: 'isChannelSupportTra',
    fieldLabel: '是否支持豁免（单选）',
    fieldLabelEn: 'Supports TRA Exemption (single choice)',
    phase: PAYMENT_PHASE.BEFORE,
    interactionType: 'select',
    valueKind: 'string',
    required: true,
    enumOptions: BOOL_OPTIONS,
  },
  {
    fieldName: 'exemptionCurrency',
    fieldLabel: '豁免金额对应币种',
    fieldLabelEn: 'Currency of Exemption Amount',
    phase: PAYMENT_PHASE.BEFORE,
    updated: true,
    interactionType: 'select',
    valueKind: 'string',
    required: true,
    showSearch: true,
    enumOptions: CURRENCY_OPTIONS,
    visibleWhen: { field: 'isChannelSupportTra', triggerValue: ['T'], matchMode: 'equals' },
  },
  {
    fieldName: 'exemptionAmount',
    fieldLabel: '支持豁免的金额',
    fieldLabelEn: 'Exemption Amount',
    phase: PAYMENT_PHASE.BEFORE,
    updated: true,
    interactionType: 'text',
    valueKind: 'number',
    required: true,
    numericPositive: true,
    visibleWhen: { field: 'isChannelSupportTra', triggerValue: ['T'], matchMode: 'equals' },
  },
  {
    fieldName: 'chargebackCollectionMethod',
    fieldLabel: '拒付收集方式',
    fieldLabelEn: 'Chargeback Collection Method',
    phase: PAYMENT_PHASE.BEFORE,
    interactionType: 'multiSelect',
    valueKind: 'stringArray',
    required: true,
    enumOptions: COLLECTION_METHOD_OPTIONS,
    supplementLogic: { triggerValue: [OTHER_ENUM_VALUE], matchMode: 'contains' },
  },
  {
    fieldName: 'tc40CollectionMethod',
    fieldLabel: 'TC40的收集方式',
    fieldLabelEn: 'TC40 Collection Method',
    phase: PAYMENT_PHASE.BEFORE,
    interactionType: 'multiSelect',
    valueKind: 'stringArray',
    required: true,
    enumOptions: COLLECTION_METHOD_OPTIONS,
    supplementLogic: { triggerValue: [OTHER_ENUM_VALUE], matchMode: 'contains' },
  },
  {
    fieldName: 'isSupportReturingThreedsValidationMethod',
    fieldLabel: '是否能够返回3ds验证方式（单选）',
    fieldLabelEn: 'Can Return 3DS Validation Method (single choice)',
    phase: PAYMENT_PHASE.DURING,
    interactionType: 'select',
    valueKind: 'string',
    required: true,
    enumOptions: BOOL_OPTIONS,
  },
  {
    fieldName: 'threedsValidationMethod',
    fieldLabel: '3ds验证方式',
    fieldLabelEn: '3DS Validation Method',
    phase: PAYMENT_PHASE.DURING,
    interactionType: 'multiSelect',
    valueKind: 'stringArray',
    required: true,
    enumOptions: THREEDS_VALIDATION_OPTIONS,
    visibleWhen: {
      field: 'isSupportReturingThreedsValidationMethod',
      triggerValue: ['T'],
      matchMode: 'equals',
    },
    supplementLogic: { triggerValue: [OTHER_ENUM_VALUE], matchMode: 'contains' },
  },
  {
    fieldName: 'isSupportReturningIssuerDeclineCode',
    fieldLabel: '失败订单是否支持返回卡行错误原码',
    fieldLabelEn: 'Returns Issuer Decline Code for Failed Orders',
    phase: PAYMENT_PHASE.DURING,
    interactionType: 'select',
    valueKind: 'string',
    required: true,
    enumOptions: BOOL_OPTIONS,
  },
  {
    fieldName: 'isSupportReturningCvcValidationResult',
    fieldLabel: '是否支持返回 CVC 验证码',
    fieldLabelEn: 'Returns CVC Validation Result',
    phase: PAYMENT_PHASE.DURING,
    interactionType: 'select',
    valueKind: 'string',
    required: true,
    enumOptions: BOOL_OPTIONS,
  },
  {
    fieldName: 'isSupportReturingAvsValidationResult',
    fieldLabel: '是否支持返回 AVS 验证码',
    fieldLabelEn: 'Returns AVS Validation Result',
    phase: PAYMENT_PHASE.DURING,
    interactionType: 'select',
    valueKind: 'string',
    required: true,
    enumOptions: BOOL_OPTIONS,
  },
  {
    fieldName: 'isSupportFpanToNetworktokenConversion',
    fieldLabel: '是否支持 fpan 自动转 Network token',
    fieldLabelEn: 'Supports Automatic FPAN to Network Token Conversion',
    phase: PAYMENT_PHASE.DURING,
    interactionType: 'select',
    valueKind: 'string',
    required: true,
    enumOptions: BOOL_OPTIONS,
  },
  {
    fieldName: 'isSupportReturningNetworktokenIdentifier',
    fieldLabel: '是否能提供可识别 Network token 的标识',
    fieldLabelEn: 'Provides an Identifier for Network Token',
    phase: PAYMENT_PHASE.DURING,
    interactionType: 'select',
    valueKind: 'string',
    required: true,
    enumOptions: BOOL_OPTIONS,
    visibleWhen: {
      field: 'isSupportFpanToNetworktokenConversion',
      triggerValue: ['T'],
      matchMode: 'equals',
    },
  },
  {
    fieldName: 'isSupportFpanToPsptokenConversion',
    fieldLabel: '是否支持 fpan 自动转 PSP token',
    fieldLabelEn: 'Supports Automatic FPAN to PSP Token Conversion',
    phase: PAYMENT_PHASE.DURING,
    interactionType: 'select',
    valueKind: 'string',
    required: true,
    enumOptions: BOOL_OPTIONS,
  },
  {
    fieldName: 'isSupportReturningPsptokenIdentifier',
    fieldLabel: '是否能提供可识别 PSP token 的标识',
    fieldLabelEn: 'Provides an Identifier for PSP Token',
    phase: PAYMENT_PHASE.DURING,
    interactionType: 'select',
    valueKind: 'string',
    required: true,
    enumOptions: BOOL_OPTIONS,
    visibleWhen: {
      field: 'isSupportFpanToPsptokenConversion',
      triggerValue: ['T'],
      matchMode: 'equals',
    },
  },
  {
    fieldName: 'isSupportSelfRetry',
    fieldLabel: '对于失败交易，有无自行重试策略',
    fieldLabelEn: 'Has Self Retry Strategy for Failed Transactions',
    phase: PAYMENT_PHASE.DURING,
    interactionType: 'select',
    valueKind: 'string',
    required: true,
    enumOptions: BOOL_OPTIONS,
  },
  {
    fieldName: 'pspRetryMethod',
    fieldLabel: '重试可能包含哪些方式',
    fieldLabelEn: 'Retry Methods Possibly Involved',
    phase: PAYMENT_PHASE.DURING,
    updated: true,
    interactionType: 'multiSelect',
    valueKind: 'stringArray',
    required: true,
    enumOptions: PSP_RETRY_OPTIONS,
    visibleWhen: { field: 'isSupportSelfRetry', triggerValue: ['T'], matchMode: 'equals' },
  },
  {
    fieldName: 'isSupportReturningRetryMessage',
    fieldLabel: '重试信息是否提供完整返回',
    fieldLabelEn: 'Returns Complete Retry Message',
    phase: PAYMENT_PHASE.DURING,
    interactionType: 'select',
    valueKind: 'string',
    required: true,
    enumOptions: BOOL_OPTIONS,
    visibleWhen: { field: 'isSupportSelfRetry', triggerValue: ['T'], matchMode: 'equals' },
  },
  {
    // 上一版按飞书表头规则（未备注条件必填的字段均为必填）取必填，
    // 原型 v1.1 已确认「补充说明」为选填，本版改为 required: false
    fieldName: 'additionalMessage',
    fieldLabel: '补充说明',
    fieldLabelEn: 'Additional Notes',
    phase: PAYMENT_PHASE.DURING,
    interactionType: 'text',
    valueKind: 'string',
    required: false,
  },
]

/**
 * 三方支付接入模块（后端 thirdPartyPaymentChannel / ThirdPartyPaymentChannel）的 22 个字段元数据。
 * 顺序与 requirements.md 需求 3.1 的表格逐行一致，fieldName 与后端 schema 的键名 1:1。
 *
 * 注意 fraudChargebackOccuredReason 的触发值是 'F'（只有非欺诈资损 = 否时才要备注欺诈资损原因），
 * 与其余条件必填字段的 'T' 相反；fieldName 的拼写（Occured 少一个 r）照抄后端，前端不做纠正。
 */
export const THIRD_PARTY_PAYMENT_FIELDS = [
  {
    // 与卡支付侧不同：三方支付的 prepayType 仍是自由文本，提交 string，本版不改多选
    fieldName: 'prepayType',
    fieldLabel: 'prepayType',
    fieldLabelEn: 'prepayType',
    phase: PAYMENT_PHASE.BASE,
    interactionType: 'text',
    valueKind: 'string',
    required: true,
  },
  {
    fieldName: 'collectionId',
    fieldLabel: '通道编码/collectionID',
    fieldLabelEn: 'Channel Code / Collection ID',
    phase: PAYMENT_PHASE.BASE,
    interactionType: 'text',
    valueKind: 'string',
    required: true,
    upperCase: true,
    pattern: COLLECTION_ID_PATTERN,
  },
  {
    fieldName: 'acquireName',
    fieldLabel: '新通道/收单渠道官方名称',
    fieldLabelEn: 'Official Name of New Channel / Acquirer',
    phase: PAYMENT_PHASE.BASE,
    interactionType: 'text',
    valueKind: 'string',
    required: true,
  },
  {
    fieldName: 'currency',
    fieldLabel: '支持的币种',
    fieldLabelEn: 'Supported Currencies',
    phase: PAYMENT_PHASE.BASE,
    interactionType: 'multiSelect',
    valueKind: 'stringArray',
    required: true,
    showSearch: true,
    enumOptions: CURRENCY_OPTIONS,
  },
  {
    fieldName: 'officialName',
    fieldLabel: '支付方式官方名称',
    fieldLabelEn: 'Official Name of Payment Method',
    phase: PAYMENT_PHASE.BASE,
    interactionType: 'text',
    valueKind: 'string',
    required: true,
  },
  {
    fieldName: 'cashierType',
    fieldLabel: '接入的收银台类型',
    fieldLabelEn: 'Onboarding Cashier Types',
    phase: PAYMENT_PHASE.BASE,
    updated: true,
    interactionType: 'multiSelect',
    valueKind: 'stringArray',
    required: true,
    enumOptions: CASHIER_TYPE_OPTIONS,
  },
  {
    fieldName: 'hasPaymentFee',
    fieldLabel: '是否涉及手续费',
    fieldLabelEn: 'Involves Payment Fee',
    phase: PAYMENT_PHASE.BASE,
    updated: true,
    interactionType: 'select',
    valueKind: 'string',
    required: true,
    enumOptions: BOOL_OPTIONS,
  },
  {
    fieldName: 'fundCustodyAccountType',
    fieldLabel: '资金主要沉淀（托管）在什么主体账户中',
    fieldLabelEn: 'Entity Account Where Funds Are Mainly Custodied',
    phase: PAYMENT_PHASE.BEFORE,
    interactionType: 'select',
    valueKind: 'string',
    required: true,
    enumOptions: FUND_CUSTODY_OPTIONS,
    supplementLogic: { triggerValue: [OTHER_ENUM_VALUE], matchMode: 'equals' },
  },
  {
    fieldName: 'settlementType',
    fieldLabel: '清算时效与资金确认速度',
    fieldLabelEn: 'Settlement Timeliness and Fund Confirmation Speed',
    phase: PAYMENT_PHASE.BEFORE,
    interactionType: 'select',
    valueKind: 'string',
    required: true,
    enumOptions: SETTLEMENT_TYPE_OPTIONS,
  },
  {
    fieldName: 'fundingSourceAndCreditType',
    fieldLabel: '用户资金来源和授信主体类型',
    fieldLabelEn: 'User Funding Source and Credit Entity Type',
    phase: PAYMENT_PHASE.BEFORE,
    interactionType: 'select',
    valueKind: 'string',
    required: true,
    enumOptions: FUNDING_SOURCE_OPTIONS,
    supplementLogic: { triggerValue: [OTHER_ENUM_VALUE], matchMode: 'equals' },
  },
  {
    fieldName: 'paymentInteractionMethod',
    fieldLabel: '交互方式或触达场景',
    fieldLabelEn: 'Interaction Method or Reach Scenario',
    phase: PAYMENT_PHASE.BEFORE,
    interactionType: 'multiSelect',
    valueKind: 'stringArray',
    required: true,
    enumOptions: PAYMENT_INTERACTION_OPTIONS,
    supplementLogic: { triggerValue: [OTHER_ENUM_VALUE], matchMode: 'contains' },
  },
  {
    // 归「事中」而非事前：原型 v1.1 的权威归属，直觉上容易误放到事前段
    fieldName: 'fundFlowType',
    fieldLabel: '资金流是什么样的',
    fieldLabelEn: 'Fund Flow Description',
    phase: PAYMENT_PHASE.DURING,
    interactionType: 'text',
    valueKind: 'string',
    required: true,
  },
  {
    fieldName: 'isChannelSupportRiskDetectionAndIntervention',
    fieldLabel: '通道对该支付方式是否有风险识别和干预能力',
    fieldLabelEn: 'Channel Supports Risk Detection and Intervention for This Payment Method',
    phase: PAYMENT_PHASE.DURING,
    interactionType: 'select',
    valueKind: 'string',
    required: true,
    enumOptions: BOOL_OPTIONS,
  },
  {
    fieldName: 'isChannelSupportReturningThirdPartyAccountInfo',
    fieldLabel: '是否支持返回三方账户信息',
    fieldLabelEn: 'Returns Third-Party Account Info',
    phase: PAYMENT_PHASE.DURING,
    interactionType: 'select',
    valueKind: 'string',
    required: true,
    enumOptions: BOOL_OPTIONS,
  },
  {
    fieldName: 'isAbleToRaiseChargeback',
    fieldLabel: '是否有资损',
    fieldLabelEn: 'Has Chargeback Loss',
    phase: PAYMENT_PHASE.AFTER,
    interactionType: 'select',
    valueKind: 'string',
    required: true,
    enumOptions: BOOL_OPTIONS,
  },
  {
    fieldName: 'hasNonFraudChargebackOnly',
    fieldLabel: '是否只有非欺诈资损',
    fieldLabelEn: 'Has Non-Fraud Chargeback Only',
    phase: PAYMENT_PHASE.AFTER,
    interactionType: 'select',
    valueKind: 'string',
    required: true,
    enumOptions: BOOL_OPTIONS,
    visibleWhen: { field: 'isAbleToRaiseChargeback', triggerValue: ['T'], matchMode: 'equals' },
  },
  {
    fieldName: 'chargebackDisputeProcess',
    fieldLabel: '描述 chargeback/dispute 的流程',
    fieldLabelEn: 'Description of the Chargeback / Dispute Process',
    phase: PAYMENT_PHASE.AFTER,
    interactionType: 'text',
    valueKind: 'string',
    required: true,
    visibleWhen: { field: 'hasNonFraudChargebackOnly', triggerValue: ['T'], matchMode: 'equals' },
  },
  {
    // 触发值是 'F'：只有在「非欺诈资损 = 否」（即存在欺诈资损）时才需要备注原因
    fieldName: 'fraudChargebackOccuredReason',
    fieldLabel: '备注会产生欺诈资损的原因',
    fieldLabelEn: 'Reason for Fraud Chargeback Loss',
    phase: PAYMENT_PHASE.AFTER,
    interactionType: 'text',
    valueKind: 'string',
    required: true,
    visibleWhen: { field: 'hasNonFraudChargebackOnly', triggerValue: ['F'], matchMode: 'equals' },
  },
  {
    fieldName: 'isChannelSupportFraudEarlyWarning',
    fieldLabel: '是否支持欺诈预警机制',
    fieldLabelEn: 'Supports Fraud Early Warning Mechanism',
    phase: PAYMENT_PHASE.AFTER,
    interactionType: 'select',
    valueKind: 'string',
    required: true,
    enumOptions: BOOL_OPTIONS,
  },
  {
    fieldName: 'hasMerchantFundFreezeRisk',
    fieldLabel: '是否存在冻结商户资金风险',
    fieldLabelEn: 'Has Risk of Freezing Merchant Funds',
    phase: PAYMENT_PHASE.AFTER,
    interactionType: 'select',
    valueKind: 'string',
    required: true,
    enumOptions: BOOL_OPTIONS,
  },
  {
    fieldName: 'isRefundToOriginalPaymentMethod',
    fieldLabel: '是否为原路退',
    fieldLabelEn: 'Refunds to Original Payment Method',
    phase: PAYMENT_PHASE.AFTER,
    interactionType: 'select',
    valueKind: 'string',
    required: true,
    enumOptions: BOOL_OPTIONS,
  },
  {
    // 上一版按飞书表头规则（未备注条件必填的字段均为必填）取必填，
    // 原型 v1.1 已确认「补充说明」为选填，本版改为 required: false
    fieldName: 'additionalMessage',
    fieldLabel: '补充说明',
    fieldLabelEn: 'Additional Notes',
    phase: PAYMENT_PHASE.AFTER,
    interactionType: 'text',
    valueKind: 'string',
    required: false,
  },
]
