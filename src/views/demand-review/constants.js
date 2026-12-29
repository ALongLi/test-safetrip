// 需求状态
export const STATUS = {
  DRAFT: 'DRAFT',
  AGENT_REVIEWED: 'AGENT_REVIEWED',
  REVIEW_CONCLUSION: 'REVIEW_CONCLUSION',
  DEV: 'DEV',
  TEST: 'TEST',
  VERIFY: 'VERIFY',
  // 线下分支：转线下人工后进入 OFFLINE_FOLLOWUP，确认完成后进入终态 OFFLINE_COMPLETED。
  // 两者都不在 FLOW_SEQUENCE 里——它们是主流程的旁支，不参与正向推进
  OFFLINE_FOLLOWUP: 'OFFLINE_FOLLOWUP',
  OFFLINE_COMPLETED: 'OFFLINE_COMPLETED',
  COMPLETED: 'COMPLETED',
  TERMINATED: 'TERMINATED',
}

// 转线下原因（CampaignV2OfflineRequest.reason 枚举）
export const OFFLINE_REASON = {
  AGENT_NO_SOLUTION: 'AGENT_NO_SOLUTION',
  PLATFORM_UNSUPPORTED: 'PLATFORM_UNSUPPORTED',
  OTHER: 'OTHER',
}

// 线下接入结论类型（CampaignV2OfflineConclusion.type 枚举）。三种最终都进入 OFFLINE_COMPLETED
export const OFFLINE_CONCLUSION_TYPE = {
  INTEGRATED: 'INTEGRATED',
  BUSINESS_ABANDONED: 'BUSINESS_ABANDONED',
  NOT_ELIGIBLE: 'NOT_ELIGIBLE',
}

// 「其他」原因说明的字数上限（后端口径：必填且最多 100 字）
export const OTHER_REASON_MAX_LEN = 100

// 转线下「原因说明」的后端字段名（原因选「其他」时填写，后端限 100 字）。
// 已在 api.json 发布：CampaignV2OfflineRequest.otherReason 与
// CampaignV2OfflineHandling.otherReason，不再是待确认项。
// 字面量收口在此处，读写两侧都从这里取
export const OFFLINE_OTHER_REASON_FIELD = 'otherReason'

// 正向推进顺序
export const FLOW_SEQUENCE = [
  STATUS.AGENT_REVIEWED,
  STATUS.REVIEW_CONCLUSION,
  STATUS.DEV,
  STATUS.TEST,
  STATUS.VERIFY,
  STATUS.COMPLETED,
]

// 角色
export const ROLE = {
  BUSINESS_USER: 'BUSINESS_USER',
  REVIEWER_PRODUCT: 'REVIEWER_PRODUCT',
  REVIEWER_STRATEGY: 'REVIEWER_STRATEGY',
  REVIEWER_QA: 'REVIEWER_QA',
  REVIEWER_OPERATION: 'REVIEWER_OPERATION',
}

// 权限码 → 角色
export const PERMISSION_ROLE_MAP = {
  FP28579: ROLE.BUSINESS_USER,
  FP28580: ROLE.REVIEWER_PRODUCT,
  FP54422: ROLE.REVIEWER_STRATEGY,
  FP54423: ROLE.REVIEWER_QA,
  // 风控需求运营评审
  FP59357: ROLE.REVIEWER_OPERATION,
}

// 角色中文名（兜底，正式走 shark）
export const ROLE_LABEL = {
  BUSINESS_USER: '业务用户',
  REVIEWER_PRODUCT: '审批员-产品',
  REVIEWER_STRATEGY: '审批员-策略',
  REVIEWER_QA: '审批员-QA',
  REVIEWER_OPERATION: '审批员-运营',
}

// 转线下时可勾选的协作角色。
// 后端 collaborationRoles 枚举里还有 REVIEWER_PRODUCT，但产品是固定的通知接收人、
// 不是可勾选的协作方（见 PRD 2.5 的枚举），故选项只给这四项
export const OFFLINE_COLLABORATION_ROLES = [
  ROLE.REVIEWER_STRATEGY,
  ROLE.REVIEWER_OPERATION,
  ROLE.REVIEWER_QA,
  ROLE.BUSINESS_USER,
]

// 支付路由 agent：该 agent 参与评审时，评审结论阶段需要增加运营确认环节
// 优先取 qconfig home 的 PAY_ROUTING_OVERSEAS_AGENT，未配置时回落到该兑底值
export const PAY_ROUTING_OVERSEAS_AGENT_FALLBACK = 'pay-routing-overseas-agent'

// 对外联动平台：支付路由 agent 参与时，需求详情上方的离线账单抛送提示里跳转此处查费用详情。
// 这是外部平台的页面地址（不是本项目的后端接口），与 TestCasePanel 的 NSE 事件查询地址同类，
// 故按常量写死而不走 serviceUrl
export const EXTERNAL_CONNECT_GATEWAY_URL = 'http://connect-gateway.risk.sgp.tripws.com/'

export const REASON_MAX_LEN = 500
export const PLACEHOLDER = '-'

// 政府补贴需求类型码值，用于数据自动录入提示等一切政府补贴判定
export const GOVERNMENT_SUBSIDY_JOB_TYPE = 'GOVERNMENT_SUBSIDY'

// 政府补贴数据自动录入提示的兜底数据产品
// 详情 schema（CampaignV2DetailResponse）暂无 dataProductType / dataProductCode 字段，
// 后端补齐后把 getSubsidyDataProductTip 的 fallback 传 undefined 即切到动态来源
export const SUBSIDY_DATA_PRODUCT = { type: '名单库', code: 'BLC00210' }
// 子契约级配置字段名。后端 schema 未发布，字段名一律从这里取，
// 严禁在组件里内联字面量；后端发布后只改本块。
// 定位关键字：PENDING_BE_FIELD
export const SUB_CONTRACT_FIELD = {
  UNAUTHORIZED_CONDITION: 'unauthorizedCondition',
  DECISION_CONSISTENCY_CONFIGS: 'decisionConsistencyConfigs',
}

// 子契约出参字段名。刻意**不**放进 SUB_CONTRACT_FIELD：那张表是「后端 schema 未发布、
// 前端暂定」的字段名集合（有一条与 PENDING_BE_FIELD 双向相等的契约守卫测试），
// 而 outgoingFields 已在 api.json 发布（SubContractReview / SubContractReviewRequest），
// 不属于待确认项，无需登记
export const OUTGOING_FIELDS_FIELD = 'outgoingFields'

// agent 是否生成了该配置的标识字段名，下发在配置数组的元素对象上
export const AGENT_GENERATED_FLAG = 'agentGenerated'

// 配置模块标识：区分两个字段的读写与标识判定
export const MODULE_KEY = {
  // 入参字段表。它的值只活在 SubContractCheckTable 内部 state、不回写 agents，
  // 必须经子契约快照带进提交体，否则暂存 / 提交会丢掉用户新增或修改的字段
  CHECK: 'CHECK',
  OUTGOING: 'OUTGOING',
  UNAUTHORIZED: 'UNAUTHORIZED',
  CONSISTENCY: 'CONSISTENCY',
}

export const MODULE_FIELD_MAP = {
  [MODULE_KEY.OUTGOING]: OUTGOING_FIELDS_FIELD,
  [MODULE_KEY.UNAUTHORIZED]: SUB_CONTRACT_FIELD.UNAUTHORIZED_CONDITION,
  [MODULE_KEY.CONSISTENCY]: SUB_CONTRACT_FIELD.DECISION_CONSISTENCY_CONFIGS,
}

// 测试 / 验证用例的三个校验指标。生产验证阶段三项通过率都需为 100% 用例才自动通过，
// 其中属性校验与越权校验未配置时默认通过（见 helpers.isAllMetricsPassed）。
//
// 值直接取后端 CheckType 枚举的 code，抽样接口的 checkType 入参原样传这个值，
// 故**必须小写**，不要为了与其他常量风格统一改成大写：
//   VERIFY("verify", "校验")  AUTHORITY("authority", "越权请求")  ATTRIBUTE("attribute", "属性")
// CONTRACT 这个键名对应后端的 verify（即界面上的「契约校验」），键名与值刻意不同名。
export const CASE_METRIC = {
  CONTRACT: 'verify',
  ATTRIBUTE: 'attribute',
  UNAUTHORIZED: 'authority',
}

// 指标 -> monitorCounter 返回体里的计数字段名。
// 契约校验沿用原有的 requestCount / passCount，另两项是后端为三指标新增的字段
export const CASE_METRIC_COUNT_FIELD = {
  [CASE_METRIC.CONTRACT]: { request: 'requestCount', pass: 'passCount' },
  [CASE_METRIC.ATTRIBUTE]: { request: 'attrRequestCount', pass: 'attrPassCount' },
  [CASE_METRIC.UNAUTHORIZED]: { request: 'authRequestCount', pass: 'authPassCount' },
}

// 子契约级 UI tab 标识（与 agent 维度的 tabKey / _tabKey / activeTab 不重名）
export const SUB_TAB_KEY = {
  CHECK: 'subTabCheck',
  OUTGOING: 'subTabOutgoing',
  UNAUTHORIZED: 'subTabUnauthorized',
  CONSISTENCY: 'subTabConsistency',
}

// 点击即视为修改的两个配置 tab
export const DIRTY_ON_VISIT_SUB_TABS = [SUB_TAB_KEY.UNAUTHORIZED, SUB_TAB_KEY.CONSISTENCY]

// 待后端确认的字段名登记表：后端 schema 未发布，字段名字面量只在本块出现，
// `grep -rn PENDING_BE_FIELD src` 一次定位全部待改点。
// 后端发布 schema 后逐项核对，核对完删除本块与对应测试。
// 本块只管「字段名」。联调待确认的**取舍与暂定取值**（含字段名以外的一切）登记在下方的
// `INTEGRATION_PENDING`，两者职责不同、并存；交集只有 agentGeneratedFlag（见 IP_03）。
export const PENDING_BE_FIELD = {
  unauthorizedCondition: SUB_CONTRACT_FIELD.UNAUTHORIZED_CONDITION,
  decisionConsistencyConfigs: SUB_CONTRACT_FIELD.DECISION_CONSISTENCY_CONFIGS,
  agentGeneratedFlag: AGENT_GENERATED_FLAG,
}

/* ------------------------------------------------------------------ *
 * 联调待确认项登记表（INTEGRATION_PENDING）
 * ------------------------------------------------------------------ *
 * 本块是「越权配置与决策一致率配置更新」全部待确认项的**唯一登记处**。
 * `grep -rn INTEGRATION_PENDING src` 一次拿到全部条目与改动面——各组件内只允许留
 * 「见 INTEGRATION_PENDING.IP_xx」这类交叉引用注释，不再重复描述暂定值与影响范围。
 *
 * 编号稳定：IP_01…IP_13 与 design「Open Questions」第 1…13 条一一对应，IP_14 起为
 * 实现期新增。编号只增不改、不复用；某项确认落地后删除该条目，但不要重排其余编号。
 *
 * 与同文件 `PENDING_BE_FIELD` 的职责区分：
 *   - `PENDING_BE_FIELD`：后端 schema 未发布的**字段名**，是字面量的收口处，有测试守卫；
 *   - `INTEGRATION_PENDING`：**待确认的取舍与暂定取值**，是纯文档常量，不参与任何运行逻辑。
 * 两者交集只有 IP_03（AgentGeneratedFlag 的字段名同时登记在 `PENDING_BE_FIELD`）。
 *
 * 每条的四个字段：
 *   topic     待确认的是什么
 *   tentative 当前代码按什么暂定值在跑
 *   impact    确认后要改哪些文件 / 函数（具体到可直接下手的粒度）
 *   ref       出处（design 条目 / 需求编号）
 *
 * 已评估、**不**登记在此的两项（它们有代码注释，但不是待确认项，无需联调拍板）：
 *   1. `getAttrFeature`（v1 未装饰版）与 `getAttrFeatureV2` 必须并存、不可合并——原因已
 *      实测确定（v2 给节点的 `title` 赋了 React 元素，`AttrFeatTreeSelect` 的模板串会渲染成
 *      `[object Object]`），不依赖任何外部确认；理由写在
 *      `src/components/NewAndOr/util/attrFeature.jsx` 的 `getAttrFeature` 文档块。
 *   2. `NewAndOr.getData()` 与 `TestModal` 的两处 `isCustom` 缺口修补（design 改造点表 A / B
 *      两行）——已定的实测缺陷修复，由往返测试回归；代码内已标「与 cloudweb 的有意偏离，
 *      同步时请勿覆盖」，不需要确认，只需要同步 cloudweb 时别覆盖掉。
 */
export const INTEGRATION_PENDING = {
  IP_01: {
    topic: '站点下拉的码值（Comparison 头部死常量是 SHA / SGP，实际消费的是 CTRIP / TRIP）',
    tentative: 'SITE_OPTIONS = CTRIP / TRIP，label 走「上海（CTRIP）」「新加坡（TRIP）」',
    impact:
      'SubContractTabs/Comparison.jsx 的 SITE_OPTIONS 常量。' +
      '若 cloudweb redux common.webSite.list 只是 label 不同，改 label 即可；' +
      '若其 value 确为 SHA / SGP，则 cloudweb 线上站点分支本就是坏的，需与 NSE 侧对账 sourceRegion',
    ref: 'design Open Questions 1 / R3.6',
  },

  IP_02: {
    topic: '契约字段 type 与运算符 dataTypes 两份词表未实测对齐',
    tentative: 'helpers.js 的 CONTRACT_TYPE_TO_DATA_TYPE 映射 + 未命中回落 FALLBACK_DATA_TYPE',
    impact:
      'helpers.js 的 CONTRACT_TYPE_TO_DATA_TYPE / FALLBACK_DATA_TYPE 两处。' +
      '备选方案是改用 openApi/bizContract/queryFieldListAsTreeNode（节点自带引擎词表的 dataType，' +
      '不需要映射），但数据来源与 R2.7 指定的不同，要先确认再改。' +
      '联调第一步：打开越权 tab 看运算符下拉是否为空',
    ref: 'design Open Questions 2 / R2.7',
  },

  IP_03: {
    topic: 'AgentGeneratedFlag 的下发层级与字段名',
    tentative: '字段名 agentGenerated，下发在配置数组的元素对象上（层级两种都已兼容）',
    impact:
      '字段名改动面是 constants.js 的 AGENT_GENERATED_FLAG（同时登记在 PENDING_BE_FIELD）；' +
      '层级改动面是 helpers.js 的 isAgentGenerated 一个函数。' +
      '若要「整块由 agent 生成」与「逐行由 agent 生成」两种语义并存，需后端先明确',
    ref: 'design Open Questions 3 / CA-3 / R4.1',
  },

  IP_04: {
    topic: 'field_option（Comparison 写进表单的候选项缓存）是否应当随配置行提交',
    tentative: '原样保留、随行提交，与 cloudweb 行为一致',
    impact:
      '若后端不接受该键，在 ConsistencyConfigTab 的归集最后一步过滤掉；' +
      'Comparison.jsx 的 form.setFieldValue([name, index, "field_option"], opt) 取值路径不动（R3.3）',
    ref: 'design Open Questions 4 / R3.3',
  },

  IP_05: {
    topic: '两个配置字段的 schema 发布时点与更新语义（PATCH 还是 PUT 全量覆盖）',
    tentative: '前端先行合入；按 PATCH 语义实现——未 dirty 的子契约不下发这两个 key',
    impact:
      'api.json 未含这两个字段期间，提交体带 key 可能在反序列化阶段被拒（表现为 saveReview 非 "0"）。' +
      '若后端实际是 PUT 全量覆盖，ReviewPanel 的 buildSubContractsPayload 必须改为全量回传，' +
      '设计里的「未 dirty 不下发」与对应属性测试同步作废',
    ref: 'design Open Questions 5 / CA-1 / CA-2 / R5.3',
  },

  IP_06: {
    topic: 'generateSql 的 contractNo 是否就是 subContractCode',
    tentative: 'contractNo = subContractCode（已核对它等于 NSE bizContract 的 configNo）',
    impact:
      'ConsistencyConfigTab 注入 Comparison 的 contractNo prop。' +
      '若后端要的是 epNo 维度的另一个编号，需补一次查询再注入',
    ref: 'design Open Questions 6',
  },

  IP_07: {
    topic: 'conditionTest 的 configVersion / masterFlowNo 在越权场景没有对应概念',
    tentative: '两者都传空串',
    impact:
      '链路是 UnauthorizedConfigTab → NewAndOr（props 默认值 configVersion = "" / masterFlowNo 不传）' +
      ' → NewAndOr/components/TestModal/index.jsx 的 conditionTest 入参。' +
      '后端不接受空值时在这条链路上补真实取值，三处都要改',
    ref: 'design Open Questions 7 / R2.6',
  },

  IP_08: {
    topic: 'Comparison 内部中文字面量是否纳入本期 i18n',
    tentative: '不做。13 个列头与各类 placeholder 保持中文硬编码',
    impact:
      '若海外站点要用决策一致率配置，需单独一轮 i18n 改造（Comparison.jsx 全文抽 key + locale.js 补' +
      '约 40 条），本期 R11.1 的范围界定为「SubContractTabs 自身文案 + 需求显式列举项」',
    ref: 'design Open Questions 8 / R11.1',
  },

  IP_09: {
    topic: '搬运层是否必须逐文件对齐 cloudweb 的 9 个文件',
    tentative:
      '不搬运两个空/死文件（config/index.js 0 行、util/index.js 4 行死 import），' +
      '实际为 7 文件 + 新增 config/common.js 与 _compat.scss',
    impact: '若评审要求逐文件对齐 R8.1，在 src/components/NewAndOr 下补这两个文件即可，成本 1 分钟',
    ref: 'design Open Questions 9 / R8.1',
  },

  IP_10: {
    topic: 'RiskEditor 内部固定 id="monaco_editor"，SQL 预览 Modal 内 3 个实例会重复 DOM id',
    tentative: '不改既有组件。该 id 在 RiskEditor 内未被查询使用（容器靠 ref 拿），仅违反 DOM 规范',
    impact: '若后续有基于该 id 的样式或脚本，给 components/RiskEditor/RiskEditor.jsx 加 id prop',
    ref: 'design Open Questions 10',
  },

  // IP_11 已删除：原条目是「修改原因弹框标题文案待产品确认」，弹框已改为各 agent Tab 内的
  // 内联输入框（ReviewPanel 的 renderModifyReason），标题这一问随之消失。编号只删不重排

  IP_12: {
    topic: '发布链路上「先校验修改原因、后发布」的顺序',
    tentative:
      '按 R12.5 的零请求要求实现：prepareSubmit() 整体排在 publishContract 之前。' +
      '原因现由内联输入框收集，校验未通过只做提示 + 定位到对应 agent Tab，本次不发任何请求，' +
      '不再有「弹框取消时请求已发出」的取舍',
    impact:
      '若要调整顺序（如先发布后校验），会留下「后端已发布、前端未保存 published: true」' +
      '的不一致态，需先改需求再调整 ReviewPanel 的 handlePublishContract',
    ref: 'design Open Questions 12 / R12.5 / R12.13',
  },

  IP_13: {
    topic: '发布动作新获得 validateReview 与子契约配置校验的阻断，属产品可见变化',
    tentative: '按 R12.10 实现，四个提交入口同一顺序、同一形状，发布不例外',
    impact:
      '产品可见变化：评审必填项没填完时点「发布」会被拦住并提示（改造前该入口无任何前置校验）。' +
      '若发布需要豁免，要为 ReviewPanel 的 prepareSubmit 加 skipReviewValidate 之类的开关并在' +
      'handlePublishContract 传入——本设计刻意不提供该开关，避免四入口行为再次分叉',
    ref: 'design Open Questions 13 / R12.10 / R12.12',
  },

  // ===== 以下为实现期新增（design「Open Questions」尚未收录） =====

  IP_14: {
    topic: 'Comparison 只读态由「可编辑但静默丢弃」改为真只读，是行为增强',
    tentative:
      'mode === "view" 时三处 RiskEditor 传 options.readOnly，配置表单整体 disabled。' +
      'cloudweb 的 view 态输入框与 SQL 编辑器都能打字，改动不进提交体、静默丢弃',
    impact:
      '产品可见变化，需确认是否接受（预期是接受——静默丢弃用户输入本身是缺陷）。' +
      '若要还原 cloudweb 行为，改 Comparison.jsx 三处 RiskEditor 的 options.readOnly 与' +
      'ConsistencyConfigTab 的 Form disabled / ConfigProvider componentDisabled',
    ref: 'R1.7 / 实现期新增',
  },

  IP_15: {
    topic: 'RiskEditor 不传 className 时拼出 borderundefined 类名',
    tentative:
      '不改既有组件。RiskEditor.jsx 是 `"monaco_editor_container border" + className` 直接拼接，' +
      'className 缺省时得到 monaco_editor_container borderundefined——border 类随之丢失，纯外观，不报错',
    impact:
      '既有缺陷，与 IP_10 同类（都是 RiskEditor 自身问题，本期不动既有组件）。' +
      '要修就改 components/RiskEditor/RiskEditor.jsx 的 className 拼接（模板串 + 兜底空串）；' +
      '只想修本页面则在 Comparison.jsx 的三处 RiskEditor 上传 className=""',
    ref: '实现期新增',
  },

  IP_16: {
    topic: '搬运层保留的 3 个继承 eslint error 是否要修',
    tentative: '保留不修，优先保证与 cloudweb 逐行可比对（搬运层只接受改造点清单上的改动）',
    impact:
      '三处全在 SubContractTabs/Comparison.jsx：1 处 no-extra-boolean-cast（原接入点底表 Select 的' +
      ' onChange 里 `if (!!value)`）+ 2 处 react/jsx-key（「操作」列 elem 数组里的 SQL预览 / 删除 Button）。' +
      '`npx eslint --ext .js,.jsx src/views/demand-review/components/SubContractTabs` 可定位；' +
      '修复后会与 cloudweb 产生 diff，需在改造点清单上补行',
    ref: '实现期新增',
  },

  IP_18: {
    topic: 'modifyReason 的下发层级（已按 api.json 修正）',
    tentative:
      '根因已查明：modifyReason 是 per-conclusion 字段' +
      '（api.json 的 ReviewConclusionRequest.modifyReason，描述为「review 状态下人工修改该结论的' +
      '接入方式、接入CP点或子契约字段时必填,写入评审结论」），而顶层 CampaignV2ReviewSaveRequest / ' +
      'CampaignV2SaveAndGeneratePrdRequest 均只有 jobCode / agents / riskParams（后者多一个 agentCode）。' +
      '原实现放在提交体顶层，后端收不到、必填校验恒不通过，' +
      '现已改为写入每个 agents[].conclusion，且按 agent 分别下发各自填写的原因；' +
      '原因为空时不写该键，沿用后端原值而不清库',
    impact:
      '① 第一条（原因是否按结论粒度分别填写）已落实：原因改为各 agent Tab 内的内联输入框收集' +
      '（ReviewPanel 的 renderModifyReason），按 _tabKey 存、逐 agent 写 conclusion.modifyReason；' +
      '显隐与必填由前端基线 diff（helpers 的 snapshotReviewBaseline / hasAgentManualChange）判定，' +
      '子契约相关的 dirty 已带 agent 维度；' +
      '② 后端「修改原因不可为空」校验已由后端去除，前端对应的失败识别与重试兜底' +
      '（backendReasonRequired）已删除，修改原因的必填判定只剩前端基线 diff。',
    ref: '实现期新增 / R12.2 / R12.6 / R12.7 / R12.21-23',
  },

  IP_19: {
    topic: 'solutionDataExtraFields 下发在提交体顶层，但 api.json 把它定义在 agent 层',
    tentative:
      'buildReviewPayload 当前把 solutionDataExtraFields 放在提交体顶层（本期未改动该行为），' +
      '而 api.json 里顶层 CampaignV2ReviewSaveRequest / CampaignV2SaveAndGeneratePrdRequest ' +
      '都没有这个键，它属于 AgentReviewRequest（即 agents[].solutionDataExtraFields）。' +
      '与 IP_18 修正前的 modifyReason 是同一类层级错位',
    impact:
      '若 api.json 准确，则该字段一直未被后端接收，「数据产品字段」的保存可能从未生效' +
      '（也可能后端另有兼容读取）。请后端确认接收层级：' +
      '确认在 agent 层则需把它移进 agents[].map 的返回体，' +
      '并同步 ReviewPanel 的 draftPatchFnRef（暂存补丁目前也按顶层取 payload.solutionDataExtraFields）。' +
      '因属既有行为、改动面涉及暂存链路，本期不擅自调整',
    ref: '实现期新增 / 由 IP_18 的层级核对顺带发现',
  },

  IP_17: {
    topic: '未点开过的配置 tab 在提交时被判为「未校验」而阻断，提示文案可能不够贴切',
    tentative:
      'Antd Tabs 懒挂载，没点开过的配置 tab 其子 api 为 null、快照 valid === undefined；' +
      'dirty 且 valid === undefined 一律按未通过处理，提示 demandReview.validate.subContractConfigUnverified' +
      '（「…的配置尚未校验，请切回该 Agent 确认后再提交」）',
    impact:
      '判定在 ReviewPanel 的 collectSubContractConfigs，文案在 locale.js 的' +
      ' demandReview.validate.subContractConfigUnverified。' +
      '只是文案不贴切就改 locale 一行；若产品认为这种情形不该阻断，要改的是判定而不是文案' +
      '（当前阻断是有意的：dirty 说明用户点开过，不能把未校验的配置当通过下发）',
    ref: '实现期新增 / R6.5 / R6.6',
  },

  IP_20: {
    topic: '「抽样执行 / 预览未匹配SQL」补齐：两接口响应 schema 由 cloudweb 消费代码反推',
    tentative:
      'relatedSample / generateMatchDetailSql 均走 openApi/bizSceneContract/*（BackAppEnum.NSECONFIG），' +
      '入参与 generateSql 同形 { contractNo, epNo, decisionConsistencyConfig }；' +
      'generateMatchDetailSql 响应按 body.{diffSql,sourceTableSql,targetTableSql} 消费，' +
      '写回行内 unmatchedDiffSql / unmatchedSourceTableSql / unmatchedTargetTableSql（api.json 的' +
      ' DecisionConsistencyConfig 已含这三个键，保存链路天然透传）；' +
      'relatedSample 响应按 body.{columns,rows,executedSql} 消费，耗时约 2 分钟、走 request 默认 200s 超时。' +
      'body.executedSql 在 cloudweb 里只存 state 从不渲染，本仓同样只存不渲染，用途待确认',
    impact:
      '① 两份 schema 非后端契约文档，字段名与成功码（code === "0"）与 generateSql 同族，联调需核对；' +
      '② 抽样结果的 eventid 列在本仓渲染为纯文本——cloudweb 渲染成指向 /event-query/detailsView 的链接，' +
      '本项目无该路由，照搬即死链（Comparison.jsx 的 renderSampleCell 已标注「请勿覆盖」）；' +
      '③ 上游「查看态只读」主题本仓以 ConsistencyConfigTab 的 <Form disabled> + RiskEditor options.readOnly ' +
      '集中覆盖，不补迁逐控件 disabled，仅补 SQL Modal footer 一处（okText / cancelButtonProps）；' +
      '④ IP_16 记的 2 处 react/jsx-key 已随操作列改为 <div> 纵排消除，该条原文保留备查；' +
      '⑤ 抽样执行未照搬 cloudweb 的 try/catch/finally：本仓 request 在底层 fetch 拒绝时只弹 ' +
      'notification、既不 resolve 也不 reject（src/config/request.js），catch 与 finally 都不可达，' +
      '会把 loading 永久卡在该行。现改为前端看门狗（SAMPLE_WATCHDOG_MS = 210s，略大于 request 默认 200s，' +
      '卸载时清理定时器），超时 / 拒绝分支各自提示并解 loading；cloudweb 的 ECONNABORTED 判断是 axios ' +
      '语义，本仓走 @ctrip/nfes-model 命不中，已随之去掉。若后续 request 改为失败必 settle，' +
      '这层看门狗可退化为普通 try/catch；' +
      '⑥ 抽样进行中「删除」按钮整列禁用——loading 与结果均按行下标定位，删行会使下标前移错位',
    ref: 'cloudweb 25b72a702 / 3e3f36fc9 / fe46b7210 / 实现期新增',
  },
}
