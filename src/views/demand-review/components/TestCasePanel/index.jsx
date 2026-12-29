import {
  markTestCase,
  markVerifyCase,
  saveTestCases,
  publishTestCase,
  getTestCaseMonitorCounter,
  getTestCaseMonitorSample,
} from '@/services/demand-review-flow'
import { CASE_METRIC, CASE_METRIC_COUNT_FIELD, ROLE } from '@/views/demand-review/constants'
import {
  isAllMetricsPassed,
  isAutoPassed,
  isFinallyPassed,
  mapTestCaseGenerateStatus,
  resolveCaseGroupStatus,
  resolveTestCaseGroups,
} from '@/views/demand-review/helpers'
import { t } from '@/views/demand-review/locale'
import { convertStrToExpression, convertExpressionToStr } from '@/util/expression'
import DataProxyExpr from '@/components/DataProxyExpr'
import { InfoCircleOutlined, LinkOutlined } from '@ant-design/icons'
import ProForm, { ProFormList, ProFormText } from '@ant-design/pro-form'
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Col,
  DatePicker,
  Empty,
  message,
  Modal,
  Row,
  Select,
  Space,
  Spin,
  Table,
  Tabs,
  Tag,
  Tooltip,
} from 'antd'
import { useEffect, useMemo, useRef, useState } from 'react'
import dayjs from 'dayjs'
import './index.scss'

const { RangePicker } = DatePicker

// 事件详情跳转（NSE 事件查询）：接入测试走 FAT，生产验证走 PRO
const NSE_EVENT_QUERY_URL = {
  test: 'http://nse.fws.qa.nt.ctripcorp.com/event-query/detailsView',
  verify: 'http://nse.risk.ctripcorp.com/event-query/detailsView',
}

/**
 * 用例名称 / 用例描述的紧凑布局：label 与输入框同行
 *
 * 只给 Form.Item 挂一个类名，真正的横排由 index.scss 的 .case-field-inline 做。
 * 不走 Form.Item 级的 layout="horizontal" / labelCol / wrapperCol——外层 ProForm 是
 * layout="vertical"，antd 的 `.ant-form-vertical .ant-form-item-row` 选择器优先级
 * 压过 Form.Item 级的 layout，label 仍会独占一行，labelCol 还会多撑出一段间距
 */
const CASE_FIELD_ITEM_PROPS = {
  className: 'case-field-inline',
}

function formatCount(n) {
  const num = Number(n) || 0
  return num.toLocaleString('en-US')
}

// 生产验证阶段展示的三个指标（顺序即界面顺序）。
// 可选指标（属性校验 / 越权校验）未配置时显示「未配置」而不是 0%
const VERIFY_METRICS = [
  {
    key: CASE_METRIC.CONTRACT,
    labelKey: 'demandReview.label.contractPassRate',
    sampleLabelKey: 'demandReview.action.sampleContract',
  },
  {
    key: CASE_METRIC.ATTRIBUTE,
    labelKey: 'demandReview.label.attrPassRate',
    sampleLabelKey: 'demandReview.action.sampleAttr',
  },
  {
    key: CASE_METRIC.UNAUTHORIZED,
    labelKey: 'demandReview.label.authPassRate',
    sampleLabelKey: 'demandReview.action.sampleAuth',
  },
]

/**
 * 从一条计数里按指标取出展示所需的数据
 *
 * counter 为空（还没点过「查询」）时回落到用例自身的存量计数——存量里只有契约校验
 * 这一项，attr* / auth* 取不到即为 0。
 *
 * 三个指标的展示口径完全一致：有请求量就显示百分比 + 括号明细，没有就显示占位符。
 * 属性校验 / 越权校验刻意**不**区分「未配置」与「未查询」—— 两者在界面上都只是
 * 「这一项目前没有可展示的数据」，多出一个「未配置」字样反而让三格看起来不是一回事。
 * 「未配置则默认通过」只影响自动通过判定（helpers.isOptionalMetricPassed），与展示无关。
 *
 * @returns {{requestCount, passCount, rateText}}
 */
function readMetric(metricKey, counter, stat) {
  const field = CASE_METRIC_COUNT_FIELD[metricKey]
  const src = counter || stat || {}
  const requestCount = Number(src[field.request]) || 0
  const passCount = Number(src[field.pass]) || 0
  return {
    requestCount,
    passCount,
    rateText: requestCount > 0 ? `${((passCount / requestCount) * 100).toFixed(1)}%` : '—',
  }
}

function mapGroupsToForm(source) {
  if (!Array.isArray(source)) return []
  return source.map((g) => ({
    subContractCode: g.subContractCode,
    eventPoint: g.eventPoint,
    cases: Array.isArray(g.cases)
      ? g.cases.map((c) => {
          const expression = convertStrToExpression(c.condition)
          return {
            caseId: c.caseId,
            name: c.name,
            description: c.description,
            expr: expression.expr,
            conditions: expression.conditions,
          }
        })
      : [],
  }))
}

// 用例分组（子契约）的页签键：优先 subContractCode，缺省时按下标兜底
function groupKeyOf(group, index) {
  return (group && group.subContractCode) || `#${index}`
}

// 下发给后端的子契约编码。与 groupKeyOf 刻意分开：页签键缺 code 时会回落 `#下标`，
// 那是前端内部标识，不能当 subContractCode 传给后端
function subContractCodeOf(group) {
  return (group && group.subContractCode) || ''
}

// 一个分组可用于查询请求量的 caseMonitor；monitorId 为空或没有已保存的用例时返回 null
function toCaseMonitor(group) {
  const monitorId = group && group.monitorId
  const caseIds = Array.isArray(group && group.cases)
    ? group.cases.map((c) => c && c.caseId).filter(Boolean)
    : []
  if (typeof monitorId !== 'string' || monitorId === '' || caseIds.length === 0) return null
  return { monitorId, caseIds }
}

function TestCasePanel({ detail, roles, jobCode, mode, onChanged, registerDraftPatch }) {
  const [saving, setSaving] = useState(false)
  // 时间范围、查询、批量通过、批量发布都按子契约（用例分组）维度生效，状态按 groupKey 分别存
  const [publishingMap, setPublishingMap] = useState({})
  const [batchPassingMap, setBatchPassingMap] = useState({})
  const [markingMap, setMarkingMap] = useState({})
  const [counterMap, setCounterMap] = useState({})
  const [rangeMap, setRangeMap] = useState({})
  const [countingMap, setCountingMap] = useState({})
  const [activeGroupKey, setActiveGroupKey] = useState(undefined)
  // 抽样：每个 case 独立记录「抽样中」；共享一个 Modal 展示结果，成功/失败在弹框内切换
  const [samplingMap, setSamplingMap] = useState({})
  const [sampleModal, setSampleModal] = useState({
    open: false,
    loading: false,
    monitorId: '',
    caseId: '',
    subContractCode: '',
    eventPoint: '',
    resultType: 'success',
    // 当前抽样的指标（生产验证阶段三个入口之一）；接入测试阶段为空串
    metric: '',
    // 用例所属子契约的页签键，弹框内切换成功 / 失败时据此取同一组的时间范围
    groupKey: '',
    events: [],
  })
  // 接入测试阶段进入页面时自动查询一次请求量，避免用户手动点击
  const autoQueriedRef = useRef(false)

  const isTestMode = mode === 'test'
  const isQaApprover = Array.isArray(roles) && roles.includes(ROLE.REVIEWER_QA)
  const editable = isQaApprover
  const fieldsEditable = editable && isTestMode
  const readOnly = !fieldsEditable

  const formRef = useRef()

  // 接入测试阶段 testCaseGroups 可能为 null（未走 agent），兜底派生空分组；
  // 必须用 useMemo 保持引用稳定，source 是下方多个 useMemo / useEffect 的依赖项
  const source = useMemo(
    () => (isTestMode ? resolveTestCaseGroups(detail) : detail?.verifyCaseGroups),
    [detail, isTestMode]
  )

  const sourceCaseById = useMemo(() => {
    const map = {}
    if (Array.isArray(source)) {
      source.forEach((g) => {
        if (Array.isArray(g.cases)) {
          g.cases.forEach((c) => {
            if (c && c.caseId) map[c.caseId] = c
          })
        }
      })
    }
    return map
  }, [source])

  useEffect(() => {
    formRef.current && formRef.current.setFieldsValue({ groups: mapGroupsToForm(source) })
  }, [detail, mode])

  // 切换阶段（接入测试 ↔ 生产验证）时清空各子契约的时间范围，由下一个 effect 重新取默认值
  useEffect(() => {
    setRangeMap({})
  }, [mode])

  // 各子契约的默认时间范围：起点取该组自己的 collectStartTime，没有则回落需求 updateAt，终点取当前时间。
  // 只给还没有范围的组补默认值：批量通过 / 查询后详情会刷新，不能把用户已调整的范围冲掉
  useEffect(() => {
    const groups = Array.isArray(source) ? source : []
    setRangeMap((prev) => {
      const next = { ...prev }
      groups.forEach((g, gi) => {
        const key = groupKeyOf(g, gi)
        if (next[key]) return
        const start = (g && g.collectStartTime) || (detail && detail.updateAt)
        const end = (g && g.collectEndTime) || (detail && detail.updateAt)
        next[key] = [start ? dayjs(start) : null, end ? dayjs(Date.now()) : null]
      })
      return next
    })
  }, [detail, mode])

  // 当前页签：未选或已不存在（分组变化）时落到第一个子契约
  const groupKeys = (Array.isArray(source) ? source : []).map((g, gi) => groupKeyOf(g, gi))
  const currentGroupKey = groupKeys.includes(activeGroupKey) ? activeGroupKey : groupKeys[0]

  const rangeOf = (key) => rangeMap[key] || []
  const formatRange = (range) => ({
    startTime: range && range[0] ? range[0].format('YYYY-MM-DD HH:mm:ss') : '',
    endTime: range && range[1] ? range[1].format('YYYY-MM-DD HH:mm:ss') : '',
  })

  const title = isTestMode
    ? t('demandReview.section.testCase')
    : t('demandReview.section.verifyCase')

  // 接入测试阶段：用例由 agent 异步生成，按 agentReviewStatus 提示生成中/生成失败
  const caseGenerate = mapTestCaseGenerateStatus(detail && detail.agentReviewStatus)
  const caseGenerating = isTestMode && caseGenerate.status === 'generating'
  const caseGenerateFailed = isTestMode && caseGenerate.status === 'failed'

  const buildTestCaseGroups = (values, groupOverrides = {}) => {
    const formGroups = Array.isArray(values && values.groups) ? values.groups : []
    return (Array.isArray(source) ? source : []).map((g, gi) => ({
      ...g,
      ...groupOverrides,
      cases: (formGroups[gi] && Array.isArray(formGroups[gi].cases)
        ? formGroups[gi].cases
        : []
      ).map((c) => {
        const origin = c.caseId ? sourceCaseById[c.caseId] : null
        return {
          caseId: c.caseId || null,
          name: c.name,
          description: c.description,
          condition: convertExpressionToStr({ expr: c.expr, conditions: c.conditions }),
          requestCount: origin ? origin.requestCount : null,
          passCount: origin ? origin.passCount : null,
          passed: origin ? origin.passed : null,
        }
      }),
    }))
  }

  // 暂存：仅贡献用例补丁，由页面合并后统一提交，不做校验、不推进状态
  const draftPatchFnRef = useRef(null)
  draftPatchFnRef.current = () => {
    const values = formRef.current ? formRef.current.getFieldsValue(true) : { groups: [] }
    const groups = buildTestCaseGroups(values)
    return isTestMode ? { testCaseGroups: groups } : { verifyCaseGroups: groups }
  }

  useEffect(() => {
    if (registerDraftPatch) {
      registerDraftPatch(editable ? () => draftPatchFnRef.current() : null)
    }
    return () => {
      if (registerDraftPatch) registerDraftPatch(null)
    }
  }, [editable, mode])

  const handleFinish = async (values) => {
    if (!isTestMode || !editable) return
    const testCaseGroups = buildTestCaseGroups(values)
    setSaving(true)
    try {
      const res = await saveTestCases({ jobCode, testCaseGroups })
      if (res && res.code == '0') {
        message.success(t('demandReview.msg.saveSuccess'))
        onChanged && onChanged()
      } else {
        message.error(t('demandReview.msg.saveFailed'))
      }
    } catch {
      message.error(t('demandReview.msg.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  // 批量发布：只对当前子契约生效。只把该组发给 publishTestCase，并带上 subContractCode
  // （CampaignV2PublishTestCaseRequest 的口径是「subContractCode 与 testCaseGroups 至少传一项」）。
  // 返回的分组（带上后端分配的 caseId / monitorId）按 subContractCode 合并回全量列表后整体保存：
  // CampaignV2TestCaseSaveRequest 虽然也新增了 subContractCode，但标题未说明是否表示「仅更新该组」，
  // 故同时传全量列表与该字段——后端若按 code 做部分更新则忽略其余（其余本就未变），
  // 若仍是全量覆盖则列表完整、不会清掉其他子契约的用例。语义联调确认后可简化为只传单组
  const handlePublish = async (gi) => {
    if (!isTestMode || !editable) return
    const group = Array.isArray(source) ? source[gi] : null
    if (!group) return
    const key = groupKeyOf(group, gi)
    try {
      // recursive：只校验本组 ['groups', gi, 'cases'] 之下的字段，其他子契约未填完不阻断
      await formRef.current.validateFields([['groups', gi, 'cases']], { recursive: true })
    } catch {
      return
    }
    const values = formRef.current.getFieldsValue(true)
    const allGroups = buildTestCaseGroups(values)
    setPublishingMap((prev) => ({ ...prev, [key]: true }))
    try {
      const res = await publishTestCase(
        { jobCode, subContractCode: subContractCodeOf(group), testCaseGroups: [allGroups[gi]] },
        isTestMode
      )
      if (!res || res.code != '0') {
        message.error(t('demandReview.msg.publishFailed'))
        return
      }
      const returned = Array.isArray(res.body && res.body.testCaseGroups)
        ? res.body.testCaseGroups
        : []
      const published =
        returned.find((g) => g && g.subContractCode === allGroups[gi].subContractCode) ||
        returned[0] ||
        allGroups[gi]
      const merged = allGroups.map((g, i) => (i === gi ? published : g))
      await saveTestCases({
        jobCode,
        subContractCode: subContractCodeOf(group),
        testCaseGroups: merged,
      })
      message.success(t('demandReview.msg.publishSuccess'))
      onChanged && onChanged()
    } catch {
      message.error(t('demandReview.msg.publishFailed'))
    } finally {
      setPublishingMap((prev) => ({ ...prev, [key]: false }))
    }
  }

  // 批量通过：把当前子契约下所有已保存、尚未最终通过的用例标记为通过。
  // 用该组自己的时间范围起点作为 collectStartTime，与查询后的自动标记口径一致
  const handleBatchPass = async (gi) => {
    if (!editable) return
    const group = Array.isArray(source) ? source[gi] : null
    if (!group) return
    const key = groupKeyOf(group, gi)
    const caseIds = (Array.isArray(group.cases) ? group.cases : [])
      .filter((c) => c && c.caseId && !isFinallyPassed(c))
      .map((c) => c.caseId)
    if (caseIds.length === 0) {
      message.info(t('demandReview.msg.noCaseToBatchPass'))
      return
    }
    const { startTime } = formatRange(rangeOf(key))
    setBatchPassingMap((prev) => ({ ...prev, [key]: true }))
    try {
      const markFn = isTestMode ? markTestCase : markVerifyCase
      const res = await markFn({
        jobCode,
        subContractCode: subContractCodeOf(group),
        caseIds,
        passed: true,
        ...(startTime ? { collectStartTime: startTime } : {}),
      })
      if (res && res.code == '0') {
        message.success(t('demandReview.msg.batchPassSuccess', [caseIds.length]))
        onChanged && onChanged()
      } else {
        message.error((res && res.message) || t('demandReview.msg.operateFailed'))
      }
    } catch {
      message.error(t('demandReview.msg.operateFailed'))
    } finally {
      setBatchPassingMap((prev) => ({ ...prev, [key]: false }))
    }
  }

  // 切换需求（jobCode 变化）时重置自动查询标记，允许再次自动触发
  useEffect(() => {
    autoQueriedRef.current = false
  }, [jobCode, mode])

  // 接入测试 / 生产验证进入页面时都默认查询一次：各子契约按各自的时间范围分别查，
  // 静默执行（不逐组弹提示），自动标记全部完成后只刷新一次详情
  useEffect(() => {
    if (autoQueriedRef.current) return
    const groups = Array.isArray(source) ? source : []
    const targets = groups
      .map((g, gi) => ({ g, gi, key: groupKeyOf(g, gi) }))
      .filter(({ g }) => toCaseMonitor(g))
    if (targets.length === 0) return
    const ready = targets.every(({ key }) => {
      const r = rangeMap[key]
      return Array.isArray(r) && r[0] && r[1]
    })
    if (!ready) return
    autoQueriedRef.current = true
    ;(async () => {
      let marked = false
      for (const { gi } of targets) {
        // 逐组串行，避免同时打出 N 个请求
        // eslint-disable-next-line no-await-in-loop
        const res = await queryGroupCounter(gi, { silent: true })
        if (res) marked = true
      }
      if (marked) onChanged && onChanged()
    })()
  }, [isTestMode, rangeMap, source])

  /**
   * 查询单个子契约的请求量，结果按 caseId 合并进 counterMap（不覆盖其他子契约的计数），
   * 随后对该组做自动标记。
   * @param {number}  gi
   * @param {object}  [opts]
   * @param {boolean} [opts.silent] 自动查询用：不弹成功 / 前置校验提示，也不自行刷新详情
   * @returns {Promise<boolean>} 是否自动标记了用例（silent 模式下由调用方决定是否刷新）
   */
  const queryGroupCounter = async (gi, { silent = false } = {}) => {
    const group = Array.isArray(source) ? source[gi] : null
    if (!group) return false
    const key = groupKeyOf(group, gi)
    // 前置校验 1：时间范围任一为空即拦截，不发起调用
    const { startTime, endTime } = formatRange(rangeOf(key))
    if (!startTime || !endTime) {
      if (!silent) message.warning(t('demandReview.msg.rangeRequired'))
      return false
    }
    // 前置校验 2：monitorId 为空或没有已保存的用例时，无可查询数据，不发起调用
    const caseMonitor = toCaseMonitor(group)
    if (!caseMonitor) {
      if (!silent) message.warning(t('demandReview.msg.noMonitorData'))
      return false
    }
    setCountingMap((prev) => ({ ...prev, [key]: true }))
    try {
      const res = await getTestCaseMonitorCounter(
        {
          jobCode,
          subContractCode: subContractCodeOf(group),
          caseMonitors: [caseMonitor],
          startTime,
          endTime,
        },
        isTestMode
      )
      if (res && res.code == '0') {
        // res.body 为 Map<caseId, 计数>，合并进 counterMap。
        // 契约校验是 requestCount / passCount；属性校验与越权校验是后端为三指标新增的
        // attr* / auth* 四个字段，生产验证阶段的指标卡与自动通过判定都读它们
        const body = res.body || {}
        const map = {}
        Object.keys(body).forEach((caseId) => {
          const v = body[caseId] || {}
          map[caseId] = {
            requestCount: Number(v.requestCount) || 0,
            passCount: Number(v.passCount) || 0,
            attrRequestCount: Number(v.attrRequestCount) || 0,
            attrPassCount: Number(v.attrPassCount) || 0,
            authRequestCount: Number(v.authRequestCount) || 0,
            authPassCount: Number(v.authPassCount) || 0,
          }
        })
        setCounterMap((prev) => ({ ...prev, ...map }))
        if (!silent) message.success(t('demandReview.msg.querySuccess'))
        // 两个阶段都做自动标记，判定口径不同：
        // 接入测试只看契约校验；生产验证要求三项通过率都为 100%（未配置的项默认通过）
        const marked = await autoMarkGroup(group, map, startTime)
        if (marked && !silent) onChanged && onChanged()
        return marked
      }
      // 失败保留上一轮 counterMap 不清空
      if (!silent) message.error((res && res.message) || t('demandReview.msg.queryFailed'))
      return false
    } catch {
      // 超时/异常保留上一轮 counterMap 不清空
      if (!silent) message.error(t('demandReview.msg.queryFailed'))
      return false
    } finally {
      setCountingMap((prev) => ({ ...prev, [key]: false }))
    }
  }

  // 查询请求量后：把该子契约下满足自动通过条件的用例批量标记为通过，
  // collectStartTime 取本次查询的起点。是否刷新详情由调用方决定。
  //
  // 自动通过的口径按阶段分：
  // - 接入测试：契约校验通过率 100%（requestCount > 0 且 passCount === requestCount）
  // - 生产验证：契约校验 & 属性校验 & 越权校验三项都 100%，未配置的可选项默认通过
  const autoMarkGroup = async (group, counter, startTime) => {
    // 收集所有满足自动通过条件、且尚未被标记为通过的 caseId
    const autoPassCaseIds = []
    const cases = Array.isArray(group && group.cases) ? group.cases : []
    cases.forEach((c) => {
      if (!c || !c.caseId) return
      const cnt = counter[c.caseId]
      if (!cnt) return
      const autoPassed = isTestMode
        ? isAutoPassed(cnt.requestCount, cnt.passCount)
        : isAllMetricsPassed(cnt)
      if (!autoPassed) return
      // 已被人工标记通过的跳过，避免重复
      if (c.passed === true) return
      autoPassCaseIds.push(c.caseId)
    })
    if (autoPassCaseIds.length === 0) return false
    try {
      // 两个阶段的标记接口不同，与 handleMark 保持同一套选择逻辑
      const markFn = isTestMode ? markTestCase : markVerifyCase
      await markFn({
        jobCode,
        subContractCode: subContractCodeOf(group),
        caseIds: autoPassCaseIds,
        passed: true,
        collectStartTime: startTime,
        // collectEndTime: endTime,
      })
      return true
    } catch {
      // 自动流程失败不打断查询结果展示
      return false
    }
  }

  // 拉取指定 case + 指标 + resultType 的抽样数据；成功后覆盖弹框内容
  const fetchSample = async ({
    monitorId,
    caseId,
    subContractCode,
    eventPoint,
    resultType,
    metric,
    groupKey,
  }) => {
    // 抽样沿用该用例所属子契约的时间范围
    const { startTime, endTime } = formatRange(rangeOf(groupKey))
    if (!startTime || !endTime) {
      message.warning(t('demandReview.msg.rangeRequired'))
      return false
    }
    try {
      const res = await getTestCaseMonitorSample(
        {
          jobCode,
          subContractCode: subContractCode || '',
          caseMonitors: [{ monitorId, caseIds: [caseId] }],
          startTime,
          endTime,
          resultType,
          // 指标维度：三个指标各自抽样。metric 的值就是后端 type 的 code
          // （verify / attribute / authority），原样传不做转换。
          // 接入测试阶段只有一个抽样入口，不带该参数，行为与改造前一致
          ...(metric ? { type: metric } : {}),
        },
        isTestMode
      )
      if (res && res.code == '0') {
        const body = res.body || {}
        const raw = Array.isArray(body[caseId]) ? body[caseId] : []
        const events = raw.map((it) => (typeof it === 'string' ? { eventId: it } : it || {}))
        setSampleModal({
          open: true,
          loading: false,
          monitorId,
          caseId,
          subContractCode: subContractCode || '',
          eventPoint: eventPoint || '',
          resultType,
          metric: metric || '',
          groupKey,
          events,
        })
        return true
      }
      message.error((res && res.message) || t('demandReview.msg.sampleFailed'))
      return false
    } catch {
      message.error(t('demandReview.msg.sampleFailed'))
      return false
    }
  }

  // 点击抽样按钮：默认按 success 拉一次。
  // metric 为空表示接入测试阶段那个不分指标的抽样入口
  const handleSample = async (group, groupKey, stat, metric) => {
    const caseId = stat && stat.caseId
    if (!caseId) return
    const monitorId = group && group.monitorId
    if (!monitorId) {
      message.warning(t('demandReview.msg.noMonitorData'))
      return
    }
    // 三个指标各自独立 loading：键带上指标，免得点「属性校验抽样」把另两个按钮也转圈
    const loadingKey = metric ? `${caseId}::${metric}` : caseId
    setSamplingMap((prev) => ({ ...prev, [loadingKey]: true }))
    try {
      await fetchSample({
        monitorId,
        caseId,
        subContractCode: group.subContractCode,
        eventPoint: group.eventPoint,
        resultType: 'success',
        metric,
        groupKey,
      })
    } finally {
      setSamplingMap((prev) => ({ ...prev, [loadingKey]: false }))
    }
  }

  // 弹框内切换成功/失败：保留其他上下文（含指标），仅重新拉取
  const handleSampleResultTypeChange = async (resultType) => {
    if (!sampleModal.caseId || !sampleModal.monitorId) return
    setSampleModal((prev) => ({ ...prev, loading: true, resultType }))
    await fetchSample({
      monitorId: sampleModal.monitorId,
      caseId: sampleModal.caseId,
      subContractCode: sampleModal.subContractCode,
      eventPoint: sampleModal.eventPoint,
      resultType,
      metric: sampleModal.metric,
      groupKey: sampleModal.groupKey,
    })
    setSampleModal((prev) => ({ ...prev, loading: false }))
  }

  const handleMark = async (stat) => {
    const caseId = stat.caseId
    if (!caseId) return
    const newPassed = !stat.passed
    setMarkingMap((prev) => ({ ...prev, [caseId]: true }))
    try {
      const markFn = isTestMode ? markTestCase : markVerifyCase
      const res = await markFn({ jobCode, caseIds: [caseId], passed: newPassed })
      if (res && res.code == '0') {
        message.success(t('demandReview.msg.operateSuccess'))
        onChanged && onChanged()
      } else {
        message.error(t('demandReview.msg.operateFailed'))
      }
    } catch {
      message.error(t('demandReview.msg.operateSuccess'))
    } finally {
      setMarkingMap((prev) => ({ ...prev, [caseId]: false }))
    }
  }

  // 抽样弹框标题上的指标名；接入测试阶段不分指标，为空不渲染该 Tag
  const sampleMetricMeta = VERIFY_METRICS.find((m) => m.key === sampleModal.metric)
  const sampleMetricLabel = sampleMetricMeta ? t(sampleMetricMeta.labelKey) : ''

  // 各子契约的整体状态（全部通过 / 仍有未通过 / 暂无用例），驱动页签着色与徽标
  const groupStatusMap = {}
  ;(Array.isArray(source) ? source : []).forEach((g, gi) => {
    groupStatusMap[groupKeyOf(g, gi)] = resolveCaseGroupStatus(g)
  })

  // 页签：名称与「通过数/总用例数」徽标按状态着色，hover 说明状态
  const renderGroupTabLabel = (g, groupStatus) => (
    <Tooltip
      title={
        groupStatus.status === 'pass'
          ? t('demandReview.tip.caseGroupAllPassed')
          : groupStatus.status === 'fail'
          ? t('demandReview.tip.caseGroupHasFailed')
          : t('demandReview.tip.caseGroupEmpty')
      }
    >
      <span className={`case-group-tab case-group-tab-${groupStatus.status}`}>
        <span className="case-group-tab-name">{g.subContractCode || '-'}</span>
        <span className="case-group-tab-badge">
          {groupStatus.passed}/{groupStatus.total}
        </span>
      </span>
    </Tooltip>
  )

  // 页签内的子契约概要 + 子契约维度操作：时间范围、查询、批量通过、批量发布都只作用于本组
  // 不再重复子契约名与通过情况：页签上已有名称和「通过数/总数」徽标，
  // 状态也用页签的颜色表达，再写一遍只是占高度（故这里不需要 groupStatus）
  const renderGroupToolbar = (g, gi, groupKey) => {
    const pending = (Array.isArray(g.cases) ? g.cases : []).filter(
      (c) => c && c.caseId && !isFinallyPassed(c)
    ).length
    return (
      <div className="case-group-toolbar">
        <Space size={8} wrap>
          {g.eventPoint && <Tag>CP {g.eventPoint}</Tag>}
        </Space>
        <Space size={8} wrap>
          <span className="case-group-scope-label">{t('demandReview.label.caseGroupRange')}</span>
          <RangePicker
            size="small"
            showTime
            value={rangeOf(groupKey)}
            onChange={(v) => setRangeMap((prev) => ({ ...prev, [groupKey]: v || [] }))}
          />
          <Button
            size="small"
            loading={!!countingMap[groupKey]}
            onClick={() => queryGroupCounter(gi)}
          >
            {t('demandReview.action.query')}
          </Button>
          {editable && (
            <Button
              size="small"
              disabled={pending === 0}
              loading={!!batchPassingMap[groupKey]}
              onClick={() => handleBatchPass(gi)}
            >
              {pending > 0
                ? t('demandReview.action.batchPassWithCount', [pending])
                : t('demandReview.action.batchPass')}
            </Button>
          )}
          {isTestMode && editable && (
            <Button
              type="primary"
              size="small"
              loading={!!publishingMap[groupKey]}
              onClick={() => handlePublish(gi)}
            >
              {t('demandReview.action.batchPublish')}
            </Button>
          )}
        </Space>
      </div>
    )
  }

  // if (!Array.isArray(source) || source.length === 0) {
  //   return (
  //     <Card title={title}>
  //       <Empty description={t('demandReview.empty.testCase')} />
  //     </Card>
  //   )
  // }

  return (
    <div className="test-case-panel">
      {caseGenerating && (
        <Alert
          type="warning"
          showIcon
          message={caseGenerate.message}
          style={{ marginBottom: 16 }}
        />
      )}
      {caseGenerateFailed && (
        <Alert type="error" showIcon message={caseGenerate.message} style={{ marginBottom: 16 }} />
      )}
      <ProForm
        formRef={formRef}
        layout="horizontal"
        initialValues={{ groups: mapGroupsToForm(source) }}
        submitter={false}
        onFinish={handleFinish}
      >
        <Card
          title={
            <span>
              {title}
              <Tooltip title={t('demandReview.tip.testCase')}>
                <InfoCircleOutlined style={{ marginLeft: 8, color: '#8c8c8c' }} />
              </Tooltip>
            </span>
          }
          size="small"
        >
          <div className="case-scope-hint">{t('demandReview.hint.caseGroupScope')}</div>
          {!Array.isArray(source) || source.length === 0 ? (
            <Empty description={t('demandReview.empty.testCase')} />
          ) : (
            // 每个子契约一个页签。destroyInactiveTabPane={false}：ProFormList 按下标
            // ['groups', gi, 'cases'] 取值，非激活页签的表单必须保留，否则暂存 / 保存时
            // 未展示的子契约会被当成空用例提交
            <Tabs
              className={`case-group-tabs case-group-tabs-${
                groupStatusMap[currentGroupKey] ? groupStatusMap[currentGroupKey].status : 'empty'
              }`}
              activeKey={currentGroupKey}
              onChange={setActiveGroupKey}
              destroyInactiveTabPane={false}
              items={source.map((g, gi) => {
                const groupKey = groupKeyOf(g, gi)
                const groupStatus = groupStatusMap[groupKey] || {
                  status: 'empty',
                  passed: 0,
                  total: 0,
                }
                return {
                  key: groupKey,
                  label: renderGroupTabLabel(g, groupStatus),
                  children: (
                    <div>
                      {renderGroupToolbar(g, gi, groupKey)}
                      <ProFormList
                        name={['groups', gi, 'cases']}
                        copyIconProps={false}
                        deleteIconProps={
                          fieldsEditable ? { tooltipText: t('demandReview.action.delete') } : false
                        }
                        creatorButtonProps={
                          fieldsEditable
                            ? {
                                creatorButtonText: t('demandReview.action.addCase'),
                                type: 'dashed',
                                style: { width: 'unset' },
                              }
                            : false
                        }
                        itemRender={({ listDom, action }, meta) => {
                          const rec = (meta && meta.record) || {}
                          const stat = (rec.caseId && sourceCaseById[rec.caseId]) || {}
                          const counter = (rec.caseId && counterMap[rec.caseId]) || null
                          const requestCount =
                            Number(counter ? counter.requestCount : stat.requestCount) || 0
                          const passCount =
                            Number(counter ? counter.passCount : stat.passCount) || 0
                          const passed = isFinallyPassed(stat)
                          const rateText =
                            requestCount > 0
                              ? `${((passCount / requestCount) * 100).toFixed(1)}%`
                              : '—'
                          // 生产验证阶段的三指标。读 counter（查询请求量的结果），没查过就回落到
                          // 用例存量计数——存量里只有契约校验那一项，另两项自然为 0 即「未配置」
                          const metrics = isTestMode
                            ? null
                            : VERIFY_METRICS.map((m) => ({
                                ...m,
                                ...readMetric(m.key, counter, stat),
                              }))
                          // 自动通过的用例不允许人工取消勾选，口径与 autoMarkGroup 一致
                          const autoPassed = isTestMode
                            ? isAutoPassed(stat.requestCount, stat.passCount)
                            : !!counter && isAllMetricsPassed(counter)
                          return (
                            <Card
                              size="small"
                              bordered
                              className={passed ? 'case-card case-card-passed' : 'case-card'}
                              style={{ marginBottom: 16 }}
                              title={
                                <Space>
                                  <Checkbox
                                    checked={passed}
                                    disabled={
                                      !editable ||
                                      !stat.caseId ||
                                      autoPassed ||
                                      !!markingMap[stat.caseId]
                                    }
                                    onChange={() => handleMark(stat)}
                                  />
                                  <span className="fw500">
                                    {rec.caseId
                                      ? rec.caseId
                                      : t('demandReview.label.caseIndex', [meta.index + 1])}
                                  </span>
                                </Space>
                              }
                              extra={
                                <Space size={8}>
                                  {/* 接入测试阶段一个抽样入口；生产验证阶段按三个指标各一个入口。
                                未配置的可选指标没有可抽的样本，按钮禁用 */}
                                  {rec.caseId &&
                                    (isTestMode ? (
                                      <Button
                                        size="small"
                                        loading={!!samplingMap[rec.caseId]}
                                        onClick={() => handleSample(g, groupKey, stat)}
                                      >
                                        {t('demandReview.action.sample')}
                                      </Button>
                                    ) : (
                                      metrics.map((m) => (
                                        <Button
                                          key={m.key}
                                          size="small"
                                          loading={!!samplingMap[`${rec.caseId}::${m.key}`]}
                                          onClick={() => handleSample(g, groupKey, stat, m.key)}
                                        >
                                          {t(m.sampleLabelKey)}
                                        </Button>
                                      ))
                                    ))}
                                  {fieldsEditable ? action : null}
                                </Space>
                              }
                            >
                              {listDom}
                              {/* 接入测试：请求量 + 通过率两格。
                            生产验证：请求量 + 契约校验 / 属性校验 / 越权三个通过率，共四格 */}
                              <Row gutter={16} className="case-stat-row">
                                <Col span={isTestMode ? 12 : 6}>
                                  <div className="case-stat-box">
                                    <div className="case-stat-label">
                                      {t('demandReview.label.requestCount')}
                                    </div>
                                    <div className="case-stat-value">
                                      {formatCount(requestCount)}
                                    </div>
                                  </div>
                                </Col>
                                {isTestMode ? (
                                  <Col span={12}>
                                    <div className="case-stat-box">
                                      <div className="case-stat-label">
                                        {t('demandReview.label.contractPassRate')}
                                      </div>
                                      <div className="case-stat-value">
                                        {rateText}
                                        <span className="case-stat-rate-detail">
                                          ({formatCount(passCount)}/{formatCount(requestCount)})
                                        </span>
                                      </div>
                                    </div>
                                  </Col>
                                ) : (
                                  metrics.map((m) => (
                                    <Col span={6} key={m.key}>
                                      <div className="case-stat-box">
                                        <div className="case-stat-label">{t(m.labelKey)}</div>
                                        {/* 三个指标同一套展示：有请求量才给百分比与括号明细，
                                      否则只给占位符，与契约校验那一格完全一致 */}
                                        <div className="case-stat-value">
                                          {m.rateText}
                                          {m.requestCount > 0 && (
                                            <span className="case-stat-rate-detail">
                                              ({formatCount(m.passCount)}/
                                              {formatCount(m.requestCount)})
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    </Col>
                                  ))
                                )}
                              </Row>
                            </Card>
                          )
                        }}
                      >
                        <ProFormText name="caseId" hidden />
                        <Row gutter={16}>
                          <Col span={24}>
                            <ProFormText
                              label={t('demandReview.field.caseName')}
                              name="name"
                              rules={[
                                {
                                  required: true,
                                  message: t('demandReview.validate.caseNameRequired'),
                                },
                              ]}
                              formItemProps={CASE_FIELD_ITEM_PROPS}
                              fieldProps={{ disabled: readOnly }}
                            />
                          </Col>
                          <Col span={24}>
                            <ProFormText
                              label={t('demandReview.field.caseDesc')}
                              name="description"
                              formItemProps={CASE_FIELD_ITEM_PROPS}
                              fieldProps={{ disabled: readOnly }}
                            />
                          </Col>
                          <Col span={24}>
                            {/* 不传 title：DataProxyExpr 在 title 为空时会把标题与下方的
                                Divider 一起跳过，省掉「命中条件」那一整块的高度。
                                条件区本身有「条件」「运算」子标题，不传也不会看不懂 */}
                            <DataProxyExpr type={readOnly ? 'view' : 'edit'} />
                          </Col>
                        </Row>
                      </ProFormList>
                    </div>
                  ),
                }
              })}
            />
          )}
        </Card>

        {/* {isTestMode && editable && (
          <div className="mt16">
            <Button
              type="primary"
              loading={saving}
              onClick={() => formRef.current && formRef.current.submit()}>
              {t('demandReview.action.save')}
            </Button>
          </div>
        )} */}
      </ProForm>

      <Modal
        open={sampleModal.open}
        width={720}
        title={
          <Space size={8}>
            <span>{t('demandReview.modal.sampleTitle')}</span>
            {/* 生产验证阶段三个入口共用这一个弹框，标题里标出当前抽的是哪个指标 */}
            {sampleMetricLabel && <Tag color="orange">{sampleMetricLabel}</Tag>}
            {sampleModal.subContractCode && <Tag color="blue">{sampleModal.subContractCode}</Tag>}
            {sampleModal.eventPoint && <Tag>CP {sampleModal.eventPoint}</Tag>}
          </Space>
        }
        footer={null}
        onCancel={() => setSampleModal((prev) => ({ ...prev, open: false }))}
        destroyOnClose
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 12,
          }}
        >
          <span style={{ color: '#86909c' }}>
            {t('demandReview.modal.sampleSubTitle', [sampleModal.events.length])}
          </span>
          <Select
            size="small"
            value={sampleModal.resultType}
            style={{ width: 120 }}
            disabled={sampleModal.loading}
            onChange={handleSampleResultTypeChange}
            options={[
              { value: 'success', label: t('demandReview.sample.success') },
              { value: 'fail', label: t('demandReview.sample.fail') },
            ]}
          />
        </div>
        {sampleModal.loading ? (
          <div style={{ padding: '40px 0', textAlign: 'center' }}>
            <Spin />
          </div>
        ) : sampleModal.events.length === 0 ? (
          <Empty description={t('demandReview.modal.sampleEmpty')} />
        ) : (
          <Table
            size="small"
            rowKey={(r, i) => r.eventId || `${i}`}
            pagination={false}
            columns={[
              {
                title: t('demandReview.column.eventId'),
                dataIndex: 'eventId',
                render: (v) => {
                  if (!v) return '-'
                  const base = isTestMode ? NSE_EVENT_QUERY_URL.test : NSE_EVENT_QUERY_URL.verify
                  return (
                    <a
                      href={`${base}?eventId=${encodeURIComponent(v)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {v}
                      <LinkOutlined style={{ marginLeft: 4 }} />
                    </a>
                  )
                },
              },
            ]}
            dataSource={sampleModal.events}
            scroll={{ y: 400 }}
          />
        )}
      </Modal>
    </div>
  )
}

export default TestCasePanel
