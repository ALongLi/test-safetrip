// Feature: review-override-consistency-config
// Property 15（Requirements 12.3 / 12.6 / 12.7 / 12.8 / 12.19）：每个 conclusion 的修改原因
//   恒等于本次提交显式传入的 reasonByTabKey 里该 agent（按 _tabKey）自己的那一项
// Property 17：暂存补丁的键集合、同步形态，以及**修改原因随暂存一起下发**
//   原 R12.14 要求「暂存补丁恒不含修改原因」，实现后发现这让用户填完原因再暂存等于白填
//   （saveDraft 的 conclusion.modifyReason 恒为后端原值 null，刷新即丢），故改为随暂存下发。
//   暂存出口显式传第二参（buildReviewPayload(undefined, modifyReasonMap)），
//   buildReviewPayload 的缺省值仍是 {}、仍不回读 state —— 那条约束与本次变更无关，继续钉住。
//
// ── 为什么用「源码取函数 + 注入作用域」而不是渲染 ReviewPanel ──────────────────
// `buildReviewPayload` 与 `draftPatchFnRef.current` 都是 ReviewPanel 组件函数内部的闭包，
// 既没导出、也没有任何能把取值路径暴露出来的运行时出口：
//   - 「缺省恒为 {}」只在源码层面可判定，渲染组件观测不到（没有入口会走到缺省分支）；
//   - 而它正是要钉住的那条回归（design 21.1 警告的「把缺省改成回读 modifyReason state」）。
// 所以这里直接从 `ReviewPanel/index.jsx` 的源文件里按大括号配平截出这两个函数的**真实源文本**，
// 用 `with (scope)` 注入它们的自由变量后实例化。被测对象是生产代码本身（不是等价重写的镜像），
// 且 scope 里**刻意放了一份非空的 `modifyReasonMap` state 与 `modifyStateRef.current.reasonByTabKey`**：
// 一旦有人把 buildReviewPayload 的缺省改成回读 state（`reasonByTabKey = modifyReasonMap` 或
// `= modifyStateRef.current.reasonByTabKey`），注入的干扰值就会流进缺省调用的 payload，
// 「缺省恒为 {}」那一组断言立即失败。
// 暂存出口是另一回事：它**显式**读 modifyReasonMap 当实参，所以同一份注入值在那里是预期输入
// 而非干扰值 —— 两组断言的方向相反，改动时别混为一谈。
//
// 代价与边界，写清楚不含糊：
//   1. scope 是测试构造的，不是真实 React 渲染闭包。本文件覆盖的是 payload 的**取值路径**，
//      不覆盖「某个提交入口漏传第二参」这类调用点回归 —— 那属于 Property 18（任务 11.12）。
//   2. 若将来 `buildReviewPayload` 新增了自由变量，本文件会以 `ReferenceError: xxx is not defined`
//      失败并指名缺哪个依赖。这是刻意的：它要求改动者回来确认取值路径没被破坏，而不是静默放行。

// 按既有测试写法屏蔽 Shark SDK（它会连带拉起服务端埋点依赖，在 jsdom 下无法加载）
jest.mock('@/util/shark', () => ({ translate: (key) => key }))

const fs = require('fs')
const path = require('path')

import {
  validateAgentModifyReasons,
  hasAgentManualChange,
  snapshotAgentBaseline,
  normalizeModifyReason,
  collectSelectedSubContracts,
} from '@/views/demand-review/helpers'
import { REASON_MAX_LEN } from '@/views/demand-review/constants'
import {
  collectExtraFields,
  shouldRenderSupplements,
  collectSupplementValues,
} from '@/views/demand-create-v2/helpers'

const SOURCE_PATH = path.join(__dirname, '..', 'components', 'ReviewPanel', 'index.jsx')
const SOURCE = fs.readFileSync(SOURCE_PATH, 'utf8')

/* ------------------------------------------------------------------ *
 * 源码截取：按大括号配平取出完整函数体，跳过字符串与注释
 * ------------------------------------------------------------------ */

const QUOTES = ["'", '"', '`']

function skipString(source, start) {
  const quote = source[start]
  let i = start + 1
  while (i < source.length) {
    const ch = source[i]
    if (ch === '\\') {
      i += 2
      continue
    }
    if (ch === quote) return i + 1
    i += 1
  }
  throw new Error(`未闭合的字符串字面量，起点 ${start}`)
}

// 从 bodyStart（必须指向 '{'）起扫描到配平的 '}'，返回其下标
function findBodyEnd(source, bodyStart) {
  if (source[bodyStart] !== '{') throw new Error(`bodyStart 未指向 '{'：${source[bodyStart]}`)
  let depth = 0
  let i = bodyStart
  while (i < source.length) {
    const ch = source[i]
    const next = source[i + 1]
    if (ch === '/' && next === '/') {
      const nl = source.indexOf('\n', i)
      i = nl < 0 ? source.length : nl + 1
      continue
    }
    if (ch === '/' && next === '*') {
      const end = source.indexOf('*/', i + 2)
      i = end < 0 ? source.length : end + 2
      continue
    }
    if (QUOTES.includes(ch)) {
      i = skipString(source, i)
      continue
    }
    if (ch === '{') depth += 1
    else if (ch === '}') {
      depth -= 1
      if (depth === 0) return i
    }
    i += 1
  }
  throw new Error('未找到配平的函数体结尾')
}

// 取 `<declaration>` 右侧那个箭头函数的完整源文本（含形参表，因此形参默认值也在被测范围内）
function extractArrowSource(declaration) {
  const start = SOURCE.indexOf(declaration)
  if (start < 0) throw new Error(`源码里找不到声明：${declaration}`)
  if (SOURCE.indexOf(declaration, start + 1) >= 0) {
    throw new Error(`声明在源码里不唯一，无法定位：${declaration}`)
  }
  const exprStart = start + declaration.length
  const arrow = SOURCE.indexOf('=>', exprStart)
  if (arrow < 0) throw new Error(`${declaration} 右侧不是箭头函数`)
  const bodyStart = SOURCE.indexOf('{', arrow)
  if (bodyStart < 0) throw new Error(`${declaration} 找不到函数体起点`)
  return SOURCE.slice(exprStart, findBodyEnd(SOURCE, bodyStart) + 1).trim()
}

// 用 with(scope) 注入自由变量后实例化。scope 取 null 原型，避免 Object.prototype 上的键
// 被 with 误判为「作用域里有这个标识符」
function instantiate(src, scope) {
  const bag = Object.assign(Object.create(null), scope)
  // eslint-disable-next-line no-new-func
  const factory = new Function('__scope__', `with (__scope__) { return (${src}) }`)
  return factory(bag)
}

const BUILD_PAYLOAD_SRC = extractArrowSource('const buildReviewPayload = ')
const DRAFT_PATCH_SRC = extractArrowSource('draftPatchFnRef.current = ')

/* ------------------------------------------------------------------ *
 * 作用域装配
 * ------------------------------------------------------------------ */

// 与 ReviewPanel / helpers 内同名私有常量一致；它只影响网关下游行的字段裁剪，与 modifyReason 无关
const GATEWAY_SERVICE_FIELDS = {
  tenant_risk: ['tenantCode', 'accessPoint'],
  risk_label: ['requestNo'],
  hotel: ['accessPoint'],
  infosec: ['businessName'],
  userprofile: ['businessName'],
}

const AGENT_CP = {
  _tabKey: 'A1#0',
  agentCode: 'A1',
  agentName: 'Agent 一号',
  accessRiskControl: true,
  conclusion: {
    accessMethods: ['CP_POINT'],
    accessConfigs: [{ eventPoint: 'EP_1', suggestedSubContracts: ['SC_1'] }],
    subContracts: [{ subContractCode: 'SC_1', eventPoint: 'EP_1', published: true }],
  },
}

const AGENT_GATEWAY = {
  _tabKey: 'A2#1',
  agentCode: 'A2',
  agentName: 'Agent 二号',
  accessRiskControl: true,
  conclusion: {
    accessMethods: ['UNIFIED_GATEWAY'],
    downstreams: [
      {
        service: 'tenant_risk',
        tenantCode: 'finance',
        accessPoint: 'AP_1',
        suggestedSubContracts: ['SC_2'],
      },
    ],
    subContracts: [{ subContractCode: 'SC_2', eventPoint: 'AP_1' }],
  },
}

const AGENT_NOT_ACCESSED = {
  _tabKey: 'A3#2',
  agentCode: 'A3',
  agentName: 'Agent 三号',
  accessRiskControl: false,
  noAccessReason: '无风控诉求',
  conclusion: {},
}

const AGENTS = [AGENT_CP, AGENT_GATEWAY, AGENT_NOT_ACCESSED]

const SOL_FIELDS = [
  { fieldName: 'bizScene', fieldLabel: '业务场景', interactionType: 'text_input', fieldValue: 'x' },
]

function makeDetail(overrides) {
  return Object.assign(
    {
      jobCode: 'JOB-1',
      review: { agents: AGENTS, riskParams: [{ subContractCode: 'SC_1', fields: [] }] },
      solutionDataExtraFields: SOL_FIELDS,
    },
    overrides
  )
}

// 注入作用域里的「干扰源」：modifyReasonMap state 与 modifyStateRef.current.reasonByTabKey
// 都给非空值，用来验证 payload 的取值与它们无关
function makeScope({ changed = false, state = {}, detail = makeDetail(), agents = AGENTS } = {}) {
  return {
    // 取值相关
    jobCode: detail.jobCode,
    detail,
    agents,
    modifyStateRef: { current: { reasonByTabKey: state } },
    normalizeModifyReason,
    // state 本体与 setter：源码不该读它们，放进来是为了让「改成回读 state」这类改法可被捕获
    modifyReasonMap: state,
    modifyChanged: changed,
    setModifyReasonMap: jest.fn(),
    // payload 其余部分的依赖
    solutionForm: { getFieldsValue: () => ({ sol_bizScene: 'x' }) },
    collectExtraFields,
    shouldRenderSupplements,
    collectSupplementValues,
    collectSelectedSubContracts,
    riskParamMap: {},
    riskParamFields: {},
    riskParamTiming: {},
    normalizeOtherConfirmationFields: (fields) => fields,
    buildSubContractsPayload: (agent, conclusion) =>
      Array.isArray(conclusion.subContracts) ? conclusion.subContracts : [],
    GATEWAY_SERVICE_FIELDS,
    // 暂存出口会先把活实例的配置现值同步刷进快照仓（修「暂存丢越权配置」）；
    // 这里给桩并计数，自由变量缺失会让 DRAFT_PATCH_SRC 以 ReferenceError 失败
    flushLiveSubContractSnapshots: jest.fn(),
    // 暂存出口不该碰的东西：留在作用域里并计数，便于将来有人往补丁里加副作用时被抓住
    collectSubContractConfigs: jest.fn(),
  }
}

function buildPayload(scope, ...args) {
  return instantiate(BUILD_PAYLOAD_SRC, scope)(...args)
}

/* ------------------------------------------------------------------ *
 * 输入集合
 * ------------------------------------------------------------------ */

const FULL_WIDTH_SPACE = '\u3000'
const LONG = 'x'.repeat(REASON_MAX_LEN)

const REASON_INPUTS = [
  '',
  ' ',
  '   ',
  '\n',
  '\t\n ',
  FULL_WIDTH_SPACE,
  FULL_WIDTH_SPACE + FULL_WIDTH_SPACE,
  '调整了接入方式',
  '  两端有空白  ',
  `${FULL_WIDTH_SPACE}全角空白包裹${FULL_WIDTH_SPACE}`,
  '第一行\n第二行',
  '\n换行开头与结尾\n',
  'x'.repeat(REASON_MAX_LEN - 1),
  LONG,
  ` ${LONG} `,
  'x'.repeat(REASON_MAX_LEN + 1),
  null,
  undefined,
]

// 可复现的伪随机串：无 fast-check 依赖，用 LCG 生成固定序列，失败可直接按下标复现
function randomReasons(count) {
  const alphabet = [' ', '\t', '\n', FULL_WIDTH_SPACE, 'a', 'Z', '9', '原', '因', '-', '。']
  let seed = 20250211
  const next = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648
    return seed / 2147483648
  }
  const out = []
  for (let i = 0; i < count; i += 1) {
    const len = Math.floor(next() * 24)
    let s = ''
    for (let j = 0; j < len; j += 1) s += alphabet[Math.floor(next() * alphabet.length)]
    out.push(s)
  }
  return out
}

const RANDOM_REASONS = randomReasons(60)
const ALL_REASONS = [...REASON_INPUTS, ...RANDOM_REASONS]

const TAB_KEYS = AGENTS.map((a) => a._tabKey)

// 把一个原因串铺成 reasonByTabKey：第一个 agent 拿该值，第二个拿另一份值，第三个缺键。
// 用于验证「逐 agent 取各自那一项」而不是「所有 conclusion 同值」
function spreadReasons(reason) {
  return { [TAB_KEYS[0]]: reason, [TAB_KEYS[1]]: '第二个 agent 自己的原因' }
}

// 「任意 modifyReasonMap state 取值」：含空、纯空白、与本次提交无关的旧值
const STATES = [
  {},
  { [TAB_KEYS[0]]: '上一次填的旧原因' },
  { [TAB_KEYS[0]]: '   ', [TAB_KEYS[1]]: FULL_WIDTH_SPACE },
  { [TAB_KEYS[0]]: LONG, [TAB_KEYS[1]]: LONG, [TAB_KEYS[2]]: LONG },
  null,
  undefined,
]
const CHANGED = [true, false]

/* ------------------------------------------------------------------ *
 * 守卫自检：源码截取没有退化
 * ------------------------------------------------------------------ */

describe('源码截取守卫（断言不得建立在空壳上）', () => {
  it('两个函数都取到了完整源文本', () => {
    expect(BUILD_PAYLOAD_SRC.startsWith('(')).toBe(true)
    expect(BUILD_PAYLOAD_SRC.endsWith('}')).toBe(true)
    // 取值行与返回体都在截取范围内
    expect(BUILD_PAYLOAD_SRC).toContain('modifyReason:')
    expect(BUILD_PAYLOAD_SRC).toContain('normalizeModifyReason(')
    // 取值行不得再经「是否有人工改动」闸门：曾用 validateModifyReason(modifyChanged, reasonValue)
    // 取值，后端判定比前端宽时（IP_18）会把用户补填的原因清成 ''，导致再次提交依旧为空
    expect(BUILD_PAYLOAD_SRC).not.toContain('validateModifyReason(')
    expect(BUILD_PAYLOAD_SRC).not.toContain('hasAgentManualChange(')
    // 取值必须按 _tabKey 索引，且 _tabKey 的剥离（不出站到后端）仍在
    expect(BUILD_PAYLOAD_SRC).toContain('reasonByTabKey[_tabKey]')
    expect(BUILD_PAYLOAD_SRC).toContain('const { _tabKey, ...rest } = a')
    // 暂存显式传第二参：原因要随草稿一起落库，不能让它走缺省分支
    expect(DRAFT_PATCH_SRC).toContain('buildReviewPayload(undefined, modifyReasonMap)')
    expect(DRAFT_PATCH_SRC).toContain('solutionDataExtraFields')
    // 配平正确时体量应在合理区间，截断/贪婪都会偏离
    expect(BUILD_PAYLOAD_SRC.length).toBeGreaterThan(1500)
    expect(DRAFT_PATCH_SRC.length).toBeLessThan(800)
  })

  it('实例化后是同步函数，payload 顶层键集合与后端契约一致', () => {
    const payload = buildPayload(makeScope(), AGENTS, spreadReasons('原因'))
    expect(typeof instantiate(BUILD_PAYLOAD_SRC, makeScope())).toBe('function')
    // modifyReason 不在顶层：api.json 的 CampaignV2ReviewSaveRequest 只有 jobCode / agents / riskParams，
    // 该字段属于 ReviewConclusionRequest（见属性 15 第一条）。
    // solutionDataExtraFields 同样不在顶层契约里，属 AgentReviewRequest——保留现状待后端确认（IP_19）
    expect(Object.keys(payload).sort()).toEqual(
      ['agents', 'jobCode', 'riskParams', 'solutionDataExtraFields'].sort()
    )
    expect(payload.agents).toHaveLength(AGENTS.length)
  })
})

/* ------------------------------------------------------------------ *
 * Property 15：每个 conclusion 的修改原因恒等于 reasonByTabKey 里该 agent 自己的那一项
 * **Validates: Requirements 12.3, 12.6, 12.7, 12.8, 12.19**
 * ------------------------------------------------------------------ */

// 修改原因是 per-conclusion 字段（api.json 的 ReviewConclusionRequest.modifyReason）。
// 用 Symbol 把「键缺失」与「键存在但值为空串」区分开——两者对后端语义不同：
// 缺键表示沿用后端原值，空串表示把原值清掉。实现选的是前者
const NO_KEY = Symbol('conclusion 上没有 modifyReason 键')

function conclusionReasons(payload) {
  return payload.agents.map((a) => {
    const c = a.conclusion || {}
    return Object.prototype.hasOwnProperty.call(c, 'modifyReason') ? c.modifyReason : NO_KEY
  })
}

// 期望形态：该 agent 的那一项 trim 后非空 → conclusion 带该值；为空或缺键 → 不带该键
function expectedReason(reasonByTabKey, tabKey) {
  const raw =
    reasonByTabKey && typeof reasonByTabKey === 'object' ? reasonByTabKey[tabKey] : undefined
  const trimmed = String(raw === null || raw === undefined ? '' : raw).trim()
  return trimmed || NO_KEY
}

// 整份 payload 的期望取值（按 agent 保序）
function expectedReasons(reasonByTabKey) {
  return TAB_KEYS.map((k) => expectedReason(reasonByTabKey, k))
}

describe('Property 15 payload 层：conclusion.modifyReason 恒等于 normalizeModifyReason(第二入参)', () => {
  it('顶层恒不出现 modifyReason —— 顶层契约只有 jobCode / agents / riskParams', () => {
    // 这条钉住一个实际发生过的缺陷：原实现把 modifyReason 放在提交体顶层，
    // 而 CampaignV2ReviewSaveRequest 没有该键，后端直接忽略、必填校验恒不通过
    ALL_REASONS.forEach((reason) => {
      CHANGED.forEach((changed) => {
        const payload = buildPayload(makeScope({ changed }), AGENTS, spreadReasons(reason))
        expect(Object.prototype.hasOwnProperty.call(payload, 'modifyReason')).toBe(false)
      })
    })
    // 源文本层面也钉一次：取值不得再出现在顶层返回体的尾部键列表里
    expect(BUILD_PAYLOAD_SRC).toContain('modifyReason: reasonText')
  })

  it('任意原因串 × 任意 state 下，各 conclusion 取值恒等于该 agent 自己那一项的 trim 结果', () => {
    const mismatches = []
    ALL_REASONS.forEach((reason, idx) => {
      const reasonByTabKey = spreadReasons(reason)
      CHANGED.forEach((changed) => {
        STATES.forEach((state) => {
          const payload = buildPayload(makeScope({ changed, state }), AGENTS, reasonByTabKey)
          const expected = expectedReasons(reasonByTabKey)
          conclusionReasons(payload).forEach((got, i) => {
            if (got !== expected[i]) {
              mismatches.push(
                `#${idx} agent[${i}] changed=${changed} state=${JSON.stringify(state)} ` +
                  `reason=${JSON.stringify(reason)} → ${String(got)}，应为 ${String(expected[i])}`
              )
            }
          })
        })
      })
    })
    expect(mismatches).toEqual([])
  })

  it('按 agent 分别下发：各 conclusion 互不串值，缺键的 agent 恒不写该键', () => {
    // 这是本次迭代的核心契约变化：原先面板级只问一次、所有 conclusion 同值，
    // 现在原因由各 agent Tab 内的内联输入框各自收集，只能写进自己的 conclusion
    const payload = buildPayload(makeScope({ changed: true }), AGENTS, {
      [TAB_KEYS[0]]: '  第一个 agent 改了接入CP点  ',
      [TAB_KEYS[1]]: '第二个 agent 改了子契约',
      // 第三个 agent 没有人工修改，键缺失
    })
    expect(conclusionReasons(payload)).toEqual([
      '第一个 agent 改了接入CP点',
      '第二个 agent 改了子契约',
      NO_KEY,
    ])
  })

  it('不按 agentCode 索引：同码 / 空码 agent 各取自己 _tabKey 下的原因', () => {
    // 后端 agentCode 非必填且可能重复，拿它索引会让两个同码 agent 互相覆盖
    const sameCode = [
      { ...AGENT_CP, _tabKey: 'DUP#0', agentCode: 'DUP' },
      { ...AGENT_GATEWAY, _tabKey: 'DUP#1', agentCode: 'DUP' },
    ]
    const payload = buildPayload(makeScope({ agents: sameCode }), sameCode, {
      'DUP#0': '第一个',
      'DUP#1': '第二个',
    })
    expect(conclusionReasons(payload)).toEqual(['第一个', '第二个'])
  })

  it('原因为空时恒不写该键（沿用后端原值，不清库）；非空时恒为 trim 结果', () => {
    ALL_REASONS.forEach((reason) => {
      const trimmed = String(reason === null || reason === undefined ? '' : reason).trim()
      CHANGED.forEach((changed) => {
        const value = conclusionReasons(
          buildPayload(makeScope({ changed }), AGENTS, { [TAB_KEYS[0]]: reason })
        )[0]
        if (!trimmed) {
          expect(value).toBe(NO_KEY)
        } else {
          expect(value).toBe(trimmed)
          // 两端空白、换行与全角空白都不该残留
          expect(value).toBe(value.trim())
        }
      })
    })
  })

  it('accessRiskControl 为假、conclusion 为空对象的 agent 同样能带上自己的原因', () => {
    // 先改接入方式、再把「是否接入风控」切成否的情形：改动判定仍成立，原因必须能下发
    const payload = buildPayload(makeScope({ changed: true }), AGENTS, {
      [TAB_KEYS[2]]: '  改完又改成不接入  ',
    })
    expect(conclusionReasons(payload)).toEqual([NO_KEY, NO_KEY, '改完又改成不接入'])
  })

  it('不经「是否有人工改动」闸门：第二入参非空时原因恒被原样下发', () => {
    // 取值路径上不得保留与「调用方意图」正交的否决条件：
    // 过闸门会把用户在后端拒绝后补填的内容清成空串，使再次提交依旧不带原因
    const dropped = []
    ALL_REASONS.filter((r) => typeof r === 'string' && r.trim()).forEach((reason) => {
      STATES.forEach((state) => {
        const scope = makeScope({ changed: false, state })
        const value = conclusionReasons(buildPayload(scope, AGENTS, { [TAB_KEYS[0]]: reason }))[0]
        if (value !== reason.trim()) {
          dropped.push(`state=${JSON.stringify(state)} reason=${JSON.stringify(reason)}`)
        }
      })
    })
    expect(dropped).toEqual([])
  })

  it('固定第二入参、对 modifyReasonMap state 施加任意变换时取值恒不变', () => {
    ALL_REASONS.forEach((reason) => {
      const reasonByTabKey = spreadReasons(reason)
      CHANGED.forEach((changed) => {
        const results = STATES.map((state) =>
          conclusionReasons(buildPayload(makeScope({ changed, state }), AGENTS, reasonByTabKey))
        )
        // state 只是干扰项：所有取值必须收敛到同一个结果
        results.forEach((got) => expect(got).toEqual(results[0]))
      })
    })
  })

  it('不依赖 state 回流：输入框刚改完、state 仍是旧值时，取值恒为显式实参', () => {
    // 内联输入框的 onChange 触发 setModifyReasonMap 后紧接着提交时，state 可能还停在旧值上。
    // 取值走显式实参（prepareSubmit 从 modifyStateRef 取出后一路透传），无需 flush React 更新
    const stale = { [TAB_KEYS[0]]: '上一次填的旧原因' }
    ALL_REASONS.filter((r) => typeof r === 'string' && r.trim()).forEach((fresh) => {
      const scope = makeScope({ changed: true, state: stale })
      const value = conclusionReasons(buildPayload(scope, AGENTS, { [TAB_KEYS[0]]: fresh }))[0]
      expect(value).toBe(fresh.trim())
      expect(value).not.toBe(stale[TAB_KEYS[0]])
      // 取值过程不写 state
      expect(scope.setModifyReasonMap).not.toHaveBeenCalled()
    })
  })

  it('第二入参缺省时各 conclusion 恒不带该键 —— 缺省不回读 modifyReasonMap state', () => {
    // 作用域里 modifyReasonMap state 与 modifyStateRef.current.reasonByTabKey 都是非空干扰值：
    // 一旦缺省被改成回读 state（design 21.1 警告的改法），这里立即失败
    const offenders = []
    CHANGED.forEach((changed) => {
      STATES.forEach((state) => {
        const noArg = buildPayload(makeScope({ changed, state }), AGENTS)
        const explicitUndefined = buildPayload(makeScope({ changed, state }), AGENTS, undefined)
        // agentsList 也缺省（暂存的真实调用形态 buildReviewPayload()）
        const bothDefault = buildPayload(makeScope({ changed, state }))
        ;[
          ['buildReviewPayload(agents)', noArg],
          ['buildReviewPayload(agents, undefined)', explicitUndefined],
          ['buildReviewPayload()', bothDefault],
        ].forEach(([label, payload]) => {
          conclusionReasons(payload).forEach((got, i) => {
            if (got !== NO_KEY) {
              offenders.push(
                `${label} agent[${i}] changed=${changed} state=${JSON.stringify(state)} → ` +
                  `${JSON.stringify(got)}，应无该键`
              )
            }
          })
        })
      })
    })
    expect(offenders).toEqual([])
  })

  // PRD 2.7：口径从「是否接入风控 & 接入点 & 子契约」扩到含接入方式、子契约配置、客诉处理。
  // 子契约入参的值只活在 SubContractCheckTable 内部 state、不回写 agents，基线比不出来，
  // 故由 fieldsDirtyTabKeys 这一维补上；显隐判定与必填校验必须同口径，
  // 否则会出现「界面上没有输入框、提交却被卡住」
  it('入参字段被编辑过时，即便基线一致也判为有人工修改', () => {
    const agent = { ...AGENT_CP }
    const baseline = { [agent._tabKey]: snapshotAgentBaseline(agent) }

    // 基线一致 + 未编辑字段 → 不算修改，不要原因
    expect(hasAgentManualChange(baseline, agent)).toBe(false)
    expect(validateAgentModifyReasons(baseline, [agent], {})).toEqual([])

    // 同一基线下，入参字段被编辑过 → 算修改，且原因为空时必须被拦下
    const dirty = new Set([agent._tabKey])
    expect(hasAgentManualChange(baseline, agent, dirty)).toBe(true)
    expect(validateAgentModifyReasons(baseline, [agent], {}, dirty)).toHaveLength(1)
    // 填了原因即放行
    expect(
      validateAgentModifyReasons(baseline, [agent], { [agent._tabKey]: '改了字段类型' }, dirty)
    ).toEqual([])
  })

  // 回归：入参字段「新增一行又删掉」后应回到未改动态。
  // 曾经 ReviewPanel 存的是只增不减的标记，加了又删会永久留痕、修改原因的输入框撤不掉；
  // 现在表格与初值做真实比较、按子契约上报 changed 布尔值，这里校验两端的衔接口径
  it('入参字段改回原样后，不再要求填写修改原因', () => {
    const agent = { ...AGENT_CP }
    const baseline = { [agent._tabKey]: snapshotAgentBaseline(agent) }

    // 表格上报「有改动」→ 要原因
    const dirty = new Set([agent._tabKey])
    expect(hasAgentManualChange(baseline, agent, dirty)).toBe(true)

    // 改回原样后该 agent 不再在集合里（ReviewPanel 由 fieldsDirtyMap 派生，
    // changed 为 false 的子契约不会进 set）→ 不要原因
    const clean = new Set()
    expect(hasAgentManualChange(baseline, agent, clean)).toBe(false)
    expect(validateAgentModifyReasons(baseline, [agent], {}, clean)).toEqual([])
  })

  it('客诉处理与是否接入风控进入基线：改动任一项都要填原因', () => {
    const agent = { ...AGENT_CP, accessRiskControl: true, complaintReceiver: 'RISK' }
    const baseline = { [agent._tabKey]: snapshotAgentBaseline(agent) }
    expect(hasAgentManualChange(baseline, agent)).toBe(false)

    // 承接方改了
    expect(
      hasAgentManualChange(baseline, { ...agent, complaintReceiver: 'BUSINESS' })
    ).toBe(true)
    // 是否接入风控改了
    expect(hasAgentManualChange(baseline, { ...agent, accessRiskControl: false })).toBe(true)
    // 逐接入点的客诉调整标记改了
    expect(
      hasAgentManualChange(baseline, {
        ...agent,
        complaintHandling: [{ eventPoint: 'CP1', needAdjust: true }],
      })
    ).toBe(true)
  })

  it('必填校验与 payload 取值共用 normalizeModifyReason：不存在第二套判空规则', () => {
    // validateAgentModifyReasons 内部复用 validateModifyReason（它又调用 normalizeModifyReason），
    // payload 直接用 normalizeModifyReason 下发。两者判空口径必须一致：
    // 校验放行的串，conclusion 恒拿到非空值；校验拦下的串，conclusion 恒不写该键
    const agent = { ...AGENT_CP }
    ALL_REASONS.forEach((reason) => {
      const reasonByTabKey = { [agent._tabKey]: reason }
      // 基线里没有该 _tabKey → 判定为有人工修改，必走判空
      const missing = validateAgentModifyReasons({}, [agent], reasonByTabKey)
      const value = conclusionReasons(buildPayload(makeScope(), [agent], reasonByTabKey))[0]
      if (missing.length === 0) {
        expect(value).toBe(normalizeModifyReason(reason))
      } else {
        expect(value).toBe(NO_KEY)
      }
    })
  })
})

/* ------------------------------------------------------------------ *
 * Property 17：暂存补丁恒不含修改原因
 * **Validates: Requirements 12.14**
 * ------------------------------------------------------------------ */

// 深度扫描：返回所有出现过 key 的路径
function findKeyPaths(node, key, prefix = '$', acc = []) {
  if (!node || typeof node !== 'object') return acc
  if (Array.isArray(node)) {
    node.forEach((item, i) => findKeyPaths(item, key, `${prefix}[${i}]`, acc))
    return acc
  }
  Object.keys(node).forEach((k) => {
    if (k === key) acc.push(`${prefix}.${k}`)
    findKeyPaths(node[k], key, `${prefix}.${k}`, acc)
  })
  return acc
}

// 暂存补丁的组合空间：detail / agents / 配置快照 / 已填原因
const DRAFT_CASES = [
  { name: '完整详情 + 三个 agent', detail: makeDetail(), agents: AGENTS },
  { name: 'detail.review 缺失', detail: makeDetail({ review: undefined }), agents: AGENTS },
  { name: 'detail.review 为 null', detail: makeDetail({ review: null }), agents: AGENTS },
  { name: 'agents 为空', detail: makeDetail(), agents: [] },
  {
    name: 'solutionDataExtraFields 为 null',
    detail: makeDetail({ solutionDataExtraFields: null }),
    agents: AGENTS,
  },
  {
    name: 'detail.review 带后端未知键',
    detail: makeDetail({
      review: { agents: AGENTS, riskParams: [], status: 'REVIEWING', remark: 'x' },
    }),
    agents: AGENTS,
  },
]

function makeDraftPatchFn(scope) {
  const payloadFn = instantiate(BUILD_PAYLOAD_SRC, scope)
  return instantiate(DRAFT_PATCH_SRC, Object.assign({}, scope, { buildReviewPayload: payloadFn }))
}

// 遍历 detail/agents 夹具 × changed × 已填原因（state）的全组合，回调带可定位的用例标签
function eachDraftCombo(visit) {
  DRAFT_CASES.forEach(({ name, detail, agents }) => {
    CHANGED.forEach((changed) => {
      STATES.forEach((state) => {
        const scope = makeScope({ changed, state, detail, agents })
        visit({
          label: `${name} / changed=${changed} / state=${JSON.stringify(state)}`,
          patch: makeDraftPatchFn(scope)(),
          scope,
        })
      })
    })
  })
}

describe('Property 17 暂存出口层：draftPatchFnRef.current() 的键集合与同步形态', () => {
  it('自身键集合恒等于 { review, solutionDataExtraFields }', () => {
    const offenders = []
    eachDraftCombo(({ label, patch }) => {
      const keys = Object.keys(patch).sort()
      if (keys.join('|') !== 'review|solutionDataExtraFields') {
        offenders.push(`${label} → 键集合 ${JSON.stringify(keys)}`)
      }
      // solutionDataExtraFields 恒为数组（后端按 Map 收集，null 会直接报错）
      if (!Array.isArray(patch.solutionDataExtraFields)) {
        offenders.push(`${label} → solutionDataExtraFields 不是数组`)
      }
    })
    expect(offenders).toEqual([])
  })

  it('review 子对象只补 agents / riskParams，不新增修改原因相关键', () => {
    const offenders = []
    DRAFT_CASES.forEach(({ name, detail, agents }) => {
      const patch = makeDraftPatchFn(
        makeScope({ changed: true, state: { [TAB_KEYS[0]]: '已填原因' }, detail, agents })
      )()
      const backendKeys = Object.keys((detail && detail.review) || {})
      // review 的键 = 后端原值的键 ∪ { agents, riskParams }，不多不少
      const expected = [...new Set([...backendKeys, 'agents', 'riskParams'])].sort()
      const actual = Object.keys(patch.review).sort()
      if (actual.join('|') !== expected.join('|')) {
        offenders.push(`${name} → ${JSON.stringify(actual)}，应为 ${JSON.stringify(expected)}`)
      }
    })
    expect(offenders).toEqual([])
  })

  it('已填原因的 agent 把原因写进自己的 conclusion，没填的 agent 不冒出该键', () => {
    // 这是本次行为变更的正面断言：暂存要把用户填的原因带上（否则刷新即丢）。
    // 「按 _tabKey 各归各位」由 Property 15 在 buildReviewPayload 层穷举，这里只钉暂存出口
    // 确实把原因透过 payload.agents 传了出来、且没有串到别的 agent 上。
    // 夹具的 detail 刻意不含 modifyReason，使断言只反映构造代码而非数据侧透传
    const offenders = []
    DRAFT_CASES.forEach(({ name, detail }) => {
      const seeded = findKeyPaths(detail, 'modifyReason')
      if (seeded.length > 0) offenders.push(`夹具 ${name} 的 detail 里已带该键：${seeded}`)
    })
    const localReason = '本次本地填写的原因'
    DRAFT_CASES.forEach(({ name, detail, agents }) => {
      const patch = makeDraftPatchFn(
        makeScope({ changed: true, state: { [TAB_KEYS[0]]: localReason }, detail, agents })
      )()
      const list = Array.isArray(patch.review.agents) ? patch.review.agents : []
      list.forEach((a, i) => {
        const reason = a && a.conclusion && a.conclusion.modifyReason
        // 夹具里 state 只给了第一个 tabKey，故恰好第一个 agent 带原因、其余不带该键
        const expected = i === 0 ? localReason : undefined
        if (reason !== expected) {
          offenders.push(`${name} / agents[${i}] → ${JSON.stringify(reason)}，应为 ${expected}`)
        }
      })
    })
    expect(offenders).toEqual([])
  })

  it('原因为空白的 agent 不写该键（不把后端历史原因清成空串）', () => {
    // normalizeModifyReason 把纯空白收敛为 ''，而 '' 不写键 —— 于是 ...conclusion 展开进来的
    // 后端原值得以保留。这条保证「用户没动原因就暂存」不会擦掉历史记录
    const offenders = []
    DRAFT_CASES.forEach(({ name, detail, agents }) => {
      // STATES 里含 null / undefined（state 还没初始化的情形），它们同属「全空」
      const blanks = STATES.filter(
        (s) => !s || Object.values(s).every((v) => !normalizeModifyReason(v))
      )
      blanks.forEach((state) => {
        const patch = makeDraftPatchFn(makeScope({ changed: true, state, detail, agents }))()
        const paths = findKeyPaths(patch.review.agents, 'modifyReason')
        if (paths.length > 0) {
          offenders.push(`${name} / ${JSON.stringify(state)} → 出现在 ${paths.join(' / ')}`)
        }
      })
    })
    expect(offenders).toEqual([])
  })

  it('后端在 review 顶层下发 modifyReason 时按原值透传，不被本地原因污染', () => {
    // `review: { ...(detail.review || {}) }` 会把后端下发的顶层 modifyReason 一起带上。
    // 顶层那个键不是前端构造的（修改原因是 per-conclusion 字段，见 IP_18），
    // 前端对它的唯一正确行为是原样透传 —— 本地填写的原因只应落到 conclusion 层
    const backendReason = '后端下发的历史原因'
    const detail = makeDetail({
      review: { agents: AGENTS, riskParams: [], modifyReason: backendReason },
    })
    const localReason = '本次本地填写的原因'
    const patch = makeDraftPatchFn(
      makeScope({ changed: true, state: { [TAB_KEYS[0]]: localReason }, detail })
    )()

    expect(patch.review.modifyReason).toBe(backendReason)
    expect(patch.review.modifyReason).not.toBe(localReason)
    // 本地原因落在第一个 agent 的 conclusion 上，不污染顶层，也不外溢到另两处
    expect(patch.review.agents[0].conclusion.modifyReason).toBe(localReason)
    expect(findKeyPaths(patch.review.riskParams, 'modifyReason')).toEqual([])
    expect(findKeyPaths(patch.solutionDataExtraFields, 'modifyReason')).toEqual([])
  })

  it('返回值恒不是 Promise（保持同步形态）', () => {
    DRAFT_CASES.forEach(({ detail, agents }) => {
      const fn = makeDraftPatchFn(
        makeScope({ changed: true, state: { [TAB_KEYS[0]]: '原因' }, detail, agents })
      )
      const patch = fn()
      expect(patch).not.toBeInstanceOf(Promise)
      expect(typeof patch.then).toBe('undefined')
      expect(fn.constructor.name).toBe('Function') // 不是 AsyncFunction
    })
  })

  it('恒不触发修改原因校验、恒不触发子契约配置校验', () => {
    // 运行时计数 + 源文本双保险：作用域里放了配置校验函数，真实源码不该引用它；
    // 源文本断言让「将来有人把这两步加进暂存」在运行时和结构上都被抓住
    const scope = makeScope({ changed: true, state: { [TAB_KEYS[0]]: '原因' } })
    makeDraftPatchFn(scope)()
    expect(scope.collectSubContractConfigs).not.toHaveBeenCalled()

    expect(DRAFT_PATCH_SRC).not.toContain('validateAgentModifyReasons')
    expect(DRAFT_PATCH_SRC).not.toContain('collectSubContractConfigs')
    expect(DRAFT_PATCH_SRC).not.toContain('prepareSubmit')
    expect(DRAFT_PATCH_SRC).not.toContain('await')
    expect(DRAFT_PATCH_SRC).not.toContain('async')
  })
})
