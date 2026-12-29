import React, { useState, useEffect, useRef, useMemo } from 'react'
import { Card, Form, Input, Select, Checkbox, Button, Tag, message, Alert, Row, Col, Table, Space, DatePicker, InputNumber, Modal } from 'antd'
import { ClockCircleOutlined, DeleteOutlined, LinkOutlined, PlusOutlined } from '@ant-design/icons'
import { flattenFields } from './SubContractCheckTable'
import SubContractTabs from '@/views/demand-review/components/SubContractTabs'
import {
  validateReview,
  mapPrdGenerateStatus,
  mapReviewGenerateTag,
  summarizeReviewGenerate,
  shouldShowComplaintHandling,
  snapshotReviewBaseline,
  hasAgentManualChange,
  validateAgentModifyReasons,
  normalizeModifyReason,
  buildSubContractKey,
  collectSelectedSubContracts,
} from '@/views/demand-review/helpers'
import { saveReview, saveAndGeneratePrd, publishContract, generateReview } from '@/services/demand-review-flow'
import { getEventPoints, getAllScene, getSceneDetail, queryValidatorList } from '@/services/nse-contract'
import { getTenant, getCpList, getServiceCodeEnum } from '@/services/eventConfig'
import { agentSaveAndRetry } from '@/services/demand-create-v2'
import { serviceEnumList } from '@/config/eventConfigEnum'
import {
  ROLE,
  SUB_CONTRACT_FIELD,
  OUTGOING_FIELDS_FIELD,
  MODULE_KEY,
  SUB_TAB_KEY,
  REASON_MAX_LEN,
} from '@/views/demand-review/constants'
import { t } from '@/views/demand-review/locale'
import { isEnUS } from '@/util'
import dayjs from 'dayjs'
import {
  mapInteractionType,
  getFieldLabel,
  getFieldOptions,
  collectExtraFields,
  shouldRenderSupplements,
  getSupplementList,
  isSupplementVisible,
  getSupplementFormName,
  getSupplementLabel,
  getSupplementOptions,
  getSupplementRules,
  buildSupplementInitValues,
  collectSupplementValues,
  buildCouponInfosPayload,
} from '@/views/demand-create-v2/helpers'
import './index.scss'
import './index.ctc.css'


const { TextArea } = Input

const getAccessMethodOptions = () => [
  { label: t('demandReview.accessMethod.cpPoint'), value: 'CP_POINT' },
  { label: t('demandReview.accessMethod.unifiedGateway'), value: 'UNIFIED_GATEWAY' },
  { label: t('demandReview.accessMethod.identityVerify'), value: 'IDENTITY_VERIFY' },
  { label: t('demandReview.accessMethod.deviceFingerprint'), value: 'DEVICE_FINGERPRINT' },
]

const getComplaintReceiverOptions = () => [
  { value: 'RISK', label: t('demandReview.complaintReceiver.risk') },
  { value: 'BUSINESS', label: t('demandReview.complaintReceiver.business') },
  { value: 'CUSTOMER_SERVICE', label: t('demandReview.complaintReceiver.customerService') },
]

// 网关对接下游服务枚举：serviceName 与 riskin/eventConfig 一致
// 接入服务：前端定义的 code（与 riskInCard 一致），后端接 string
const GATEWAY_SERVICE = {
  RISK_ENGINE: 'tenant_risk', // 风控引擎平台
  RISK_LABEL: 'risk_label', // 实时画像标签平台
  HOTEL: 'hotel', // 酒店风控
  INFOSEC: 'infosec', // 信安
  SHENNONG: 'userprofile', // 神农
}

// 接入服务下拉直接复用 eventConfigEnum 里的 serviceEnumList（[{label,value}] 结构，不含反欺诈平台）
const getGatewayServiceOptions = () => serviceEnumList

// 每种下游服务需要填写的字段集合
const GATEWAY_SERVICE_FIELDS = {
  [GATEWAY_SERVICE.RISK_ENGINE]: ['tenantCode', 'accessPoint'],
  [GATEWAY_SERVICE.RISK_LABEL]: ['requestNo'],
  [GATEWAY_SERVICE.HOTEL]: ['accessPoint'],
  [GATEWAY_SERVICE.INFOSEC]: ['businessName'],
  [GATEWAY_SERVICE.SHENNONG]: ['businessName'],
}



// 后端 agentCode 非必填且可能重复/为空，Tab 身份只能用前端生成的唯一键（agentCode + 下标）
function buildTabKey(agent, index) {
  return `${(agent && agent.agentCode) || 'AGENT'}#${index}`
}

const DEFAULT_AGENT = {
  agentCode: 'DEFAULT',
  agentName: '',
  accessRiskControl: false,
  noAccessReason: '',
  complaintReceiver: undefined,
  conclusion: {},
  complaintHandling: [],
}

// 归一化 conclusion：CP 点接入统一用多组 accessConfigs（[{ eventPoint, suggestedSubContracts }]）
// 兼容旧结构（单个 eventPoint + suggestedSubContracts）：无 accessConfigs 时迁移为一组
function normalizeConclusion(conclusion) {
  const c = { ...(conclusion || {}) }
  if (!Array.isArray(c.accessConfigs)) {
    c.accessConfigs = c.eventPoint
      ? [
          {
            eventPoint: c.eventPoint,
            suggestedSubContracts: Array.isArray(c.suggestedSubContracts)
              ? c.suggestedSubContracts
              : [],
          },
        ]
      : []
  }
  return c
}

function parseFieldValue(val) {
  if (val === null || val === undefined) return '-'
  const str = String(val).trim()
  if (str === '') return '-'
  if (str.startsWith('[')) {
    try {
      const arr = JSON.parse(str)
      if (Array.isArray(arr)) {
        if (arr.length > 0 && typeof arr[0] === 'string') return arr.join('、')
        if (arr.length > 0 && typeof arr[0] === 'object')
          return arr.map((it) => it.value || it.type || JSON.stringify(it)).join('、')
      }
    } catch {
      // ignore
    }
  }
  return str
}

function formatExtraValue(field, isEn) {
  let v = isEn ? field.fieldValueEn : field.fieldValue
  if (v === null || v === undefined || v === '') v = field.fieldValue
  if (v === null || v === undefined || v === '') return '-'
  if (Array.isArray(v)) {
    if (v.length === 0) return '-'
    if (typeof v[0] === 'object') {
      return v.map((it) => (it && (it.value || it.type)) || JSON.stringify(it)).join('、')
    }
    return v.join('、')
  }
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

function cloneFields(fields) {
  if (!Array.isArray(fields)) return []
  return fields.map((f) => ({
    ...f,
    children: Array.isArray(f.children) ? cloneFields(f.children) : f.children,
  }))
}

// 按字段路径把「已编辑过的接入备注」回填到当前字段树：仅当该字段自身备注为空时才带入
function applySharedRemarks(fields, remarkByPath) {
  if (!Array.isArray(fields) || !remarkByPath) return fields
  return fields.map((f) => {
    const cur = typeof f.accessRemark === 'string' ? f.accessRemark : ''
    const shared = f.path ? remarkByPath[f.path] : ''
    return {
      ...f,
      accessRemark: cur.trim() === '' && shared ? shared : f.accessRemark,
      children: Array.isArray(f.children)
        ? applySharedRemarks(f.children, remarkByPath)
        : f.children,
    }
  })
}

function updateTreeNode(nodes, path, updater) {
  return nodes.map((n) => {
    if (n.path === path) return updater(n)
    if (Array.isArray(n.children) && n.children.length) {
      return { ...n, children: updateTreeNode(n.children, path, updater) }
    }
    return n
  })
}

function removeTreeNode(nodes, path) {
  return nodes
    .filter((n) => n.path !== path)
    .map((n) =>
      Array.isArray(n.children) && n.children.length
        ? { ...n, children: removeTreeNode(n.children, path) }
        : n
    )
}

function buildFieldIndex(fields, parentPath, acc) {
  const map = acc || {}
  if (!Array.isArray(fields)) return map
  fields.forEach((f) => {
    map[f.path] = { node: f, parentPath: parentPath || null }
    if (Array.isArray(f.children) && f.children.length) buildFieldIndex(f.children, f.path, map)
  })
  return map
}

function collectPaths(nodes, set) {
  const s = set || new Set()
  const arr = Array.isArray(nodes) ? nodes : []
  arr.forEach((n) => {
    s.add(n.path)
    if (Array.isArray(n.children) && n.children.length) collectPaths(n.children, s)
  })
  return s
}

function insertUnder(nodes, parentPath, node) {
  if (!parentPath) return [...nodes, node]
  return nodes.map((n) => {
    if (n.path === parentPath) {
      const children = Array.isArray(n.children) ? [...n.children, node] : [node]
      return { ...n, children }
    }
    if (Array.isArray(n.children) && n.children.length) {
      return { ...n, children: insertUnder(n.children, parentPath, node) }
    }
    return n
  })
}

function collectSceneOptions(body, acc) {
  const out = acc || []
  if (!Array.isArray(body)) return out
  body.forEach((n) => {
    const value = n.key || n.value || n.configNo || n.subContractCode || n.path
    const label = n.title || n.label || n.name || value
    const hasChildren = Array.isArray(n.children) && n.children.length > 0
    if (value && !hasChildren) out.push({ value, label })
    if (hasChildren) collectSceneOptions(n.children, out)
  })
  return out
}

const getOpTypeOptions = () => [
  { value: 'UPDATE', label: t('demandReview.opType.update') },
  { value: 'ADD', label: t('demandReview.opType.add') },
]

const getRequestTimingOptions = () => [
  { value: 'BEFORE_SHOW', label: t('demandReview.requestTiming.beforeShow') },
  { value: 'BEFORE_JOIN', label: t('demandReview.requestTiming.beforeJoin') },
  { value: 'BEFORE_AWARD', label: t('demandReview.requestTiming.beforeAward') },
]

function RiskParamTable({
  param,
  agentName,
  editable,
  onTimingChange,
  onFieldsChange,
  fullFields,
  sharedRemarks,
  carryRemark,
}) {
  // 新增子契约时（carryRemark）：挂载即按路径带入其他子契约已编辑过的接入备注
  const [rows, setRows] = useState(() =>
    carryRemark ? applySharedRemarks(cloneFields(param.fields), sharedRemarks) : cloneFields(param.fields)
  )
  const [timing, setTiming] = useState(param.requestTiming || undefined)
  const baseFields = Array.isArray(fullFields) && fullFields.length ? fullFields : param.fields
  const originalIndex = useMemo(() => buildFieldIndex(baseFields), [baseFields])

  useEffect(() => {
    if (onFieldsChange) onFieldsChange(param.subContractCode, rows)
  }, [rows])

  const updateRow = (path, key, val) => {
    setRows((prev) => updateTreeNode(prev, path, (n) => ({ ...n, [key]: val })))
  }

  const removeRow = (path) => {
    setRows((prev) => removeTreeNode(prev, path))
  }

  const addField = (path) => {
    const info = originalIndex[path]
    if (!info) return
    const clone = cloneFields([info.node])[0]
    setRows((prev) => {
      const paths = collectPaths(prev)
      const parentPath = info.parentPath && paths.has(info.parentPath) ? info.parentPath : null
      return insertUnder(prev, parentPath, clone)
    })
  }

  const currentPaths = collectPaths(rows)
  const addOptions = Object.keys(originalIndex)
    .filter((p) => !currentPaths.has(p))
    .map((p) => {
      const n = originalIndex[p].node
      return { value: p, label: `${n.name || p}  ${n.type || ''}`.trim() }
    })

  const columns = [
    { title: t('demandReview.column.name'), dataIndex: 'name', width: 250 },
    { title: t('demandReview.column.type'), dataIndex: 'type', width: 90 },
    {
      title: t('demandReview.column.required'),
      dataIndex: 'required',
      width: 100,
      render: (v, r) =>
        editable ? (
          <Select
            size="small"
            value={v === true}
            style={{ width: 70 }}
            options={[
              { value: true, label: t('demandReview.label.yes') },
              { value: false, label: t('demandReview.label.no') },
            ]}
            onChange={(val) => updateRow(r.path, 'required', val)}
          />
        ) : (
          <span>{v === true ? t('demandReview.label.yes') : t('demandReview.label.no')}</span>
        ),
    },
    { title: t('demandReview.column.desc'), dataIndex: 'desc', width: 160, render: (v) => v || '-' },
    {
      title: t('demandReview.column.accessRemark'),
      dataIndex: 'accessRemark',
      render: (v, r) =>
        editable ? (
          <Input
            size="small"
            value={v || ''}
            placeholder={t('demandReview.placeholder.accessRemark')}
            onChange={(e) => updateRow(r.path, 'accessRemark', e.target.value)}
          />
        ) : (
          <span>{v || '-'}</span>
        ),
    },
    {
      title: t('demandReview.column.operation'),
      width: 80,
      render: (_, r) =>
        editable ? (
          <Button
            size="small"
            type="text"
            icon={<DeleteOutlined />}
            onClick={() => removeRow(r.path)}
          />
        ) : null,
    },
  ]

  return (
    <div className="inner-card mb16">
      <div className="df aic jcsb mb8">
        <div className="df aic">
          <span className="fw500 mr8">{t('demandReview.label.contractParamTable')}</span>
          <Tag color="blue">{param.subContractCode}</Tag>
          {param.eventPoint && (
            <span className="mr8" style={{ color: '#666' }}>
              CP {param.eventPoint}
            </span>
          )}
        
        </div>
        <Select
          size="small"
          style={{ width: 200 }}
          placeholder={
            addOptions.length
              ? t('demandReview.placeholder.addFieldFromSubContract')
              : t('demandReview.placeholder.noFieldToAdd')
          }
          disabled={!editable || addOptions.length === 0}
          value={null}
          options={addOptions}
          onChange={(p) => addField(p)}
        />
      </div>
      <div className="risk-param-timing">
        <div className="df aic">
          <ClockCircleOutlined style={{ color: '#1677ff', marginRight: 6 }} />
          <span className="fw500 mr8">{t('demandReview.label.requestTiming')}</span>
          <span className="field-hint">{t('demandReview.hint.requestTiming')}</span>
        </div>
        <Input
          size="small"
          style={{ width: 220 }}
          placeholder={t('demandReview.placeholder.requestTiming')}
          value={timing}
          disabled={!editable}
          onChange={(e) => {
            setTiming(e.target.value)
            onTimingChange && onTimingChange(param.subContractCode, e.target.value)
          }}
        />
      </div>
      <Table
        size="small"
        rowKey="path"
        pagination={false}
        dataSource={rows}
        columns={columns}
        scroll={{ x: 'max-content' }}
        expandable={{ defaultExpandAllRows: true }}
      />
    </div>
  )
}

// 编辑态展示文本：对象转 JSON 字符串，空值转空串
function toExtraEditText(v) {
  if (v === null || v === undefined) return ''
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

// textarea 多值字段：fieldValue 为数组时保持数组结构，逐项归一为字符串
function normalizeOtherConfirmationFields(fields) {
  if (!Array.isArray(fields)) return fields
  return fields.map((f) => {
    if (mapInteractionType(f) !== 'textarea' || !Array.isArray(f.fieldValue)) return f
    return {
      ...f,
      fieldValue: f.fieldValue.map((v) => (v === null || v === undefined ? '' : String(v))),
    }
  })
}

// 配置模块 → 提示里的 tab 名称 TransKey + focusSubTab 的入参。
// 提示文案与 tab 定位共用这一份映射，免得「提示说越权、界面切到一致率」
const MODULE_TAB_META = {
  [MODULE_KEY.UNAUTHORIZED]: {
    transKey: 'demandReview.subTab.unauthorized',
    subTabKey: SUB_TAB_KEY.UNAUTHORIZED,
  },
  [MODULE_KEY.CONSISTENCY]: {
    transKey: 'demandReview.subTab.consistency',
    subTabKey: SUB_TAB_KEY.CONSISTENCY,
  },
}

// 两个配置模块的遍历顺序，与 tab 顺序一致（越权在前），提示串的先后因此是稳定的
const CONFIG_MODULE_KEYS = [MODULE_KEY.UNAUTHORIZED, MODULE_KEY.CONSISTENCY]

// ConfigError.rowIndex 是 0-based 行下标；取不到可信下标时回落 0，提示里再 +1 成「第 1 条」
function normalizeRowIndex(rowIndex) {
  const idx = Number(rowIndex)
  return Number.isInteger(idx) && idx >= 0 ? idx : 0
}

/**
 * 把单个子契约的快照摊平成扁平的错误项数组，每项自带定位要素。
 *
 * 对快照来源不敏感：既可以喂 api.validateAndCollect() 的返回值，也可以喂快照仓里的存量快照
 * （非激活 agent 的子契约没有活实例，只有快照）。调用方只对 dirty 的键调它。
 *
 * 两类错误：
 * 1. `valid === false` → 校验失败，逐条带出 0-based `rowIndex`；
 * 2. `mounted === true && valid === undefined` → 有人工值但没跑过校验（跨 agent 编辑后没切回就提交），
 *    这类没有行号，`rowIndex` 恒为 null、`unverified` 为 true。
 *    `mounted === false` 刻意不算：该模块没有人工值，提交下发的是子契约存量原值
 *    （见 pickModuleValue），把它判成未校验会让「只点开过越权 tab」的子契约永久无法提交
 *
 * @param {string} subContractKey buildSubContractKey(_tabKey, subContractCode)，供 focusSubTab 取实例
 * @param {object} snapshot SubContractConfigSnapshot
 * @returns {Array<{subContractKey, moduleKey, agentName, subContractCode, rowIndex, message, unverified}>}
 */
export function flattenSubContractConfigErrors(subContractKey, snapshot) {
  if (!subContractKey || !snapshot) return []
  const items = []
  CONFIG_MODULE_KEYS.forEach((moduleKey) => {
    const mod = snapshot[moduleKey]
    if (!mod) return
    const base = {
      subContractKey,
      moduleKey,
      agentName: snapshot.agentName || '',
      subContractCode: snapshot.subContractCode || '',
    }
    if (mod.valid === false) {
      const list = Array.isArray(mod.errors) ? mod.errors : []
      if (list.length === 0) {
        // 两个 tab 都保证 valid === false 时 errors 非空；真空了也要留一条，
        // 否则这次失败不进汇总，等于把没通过校验的配置静默下发
        items.push({
          ...base,
          rowIndex: 0,
          message: t('demandReview.validate.conditionCheckFailed'),
          unverified: false,
        })
        return
      }
      list.forEach((e) => {
        items.push({
          ...base,
          rowIndex: normalizeRowIndex(e && e.rowIndex),
          message: (e && e.message) || t('demandReview.validate.conditionCheckFailed'),
          unverified: false,
        })
      })
      return
    }
    if (mod.mounted === true && mod.valid === undefined) {
      items.push({ ...base, rowIndex: null, message: '', unverified: true })
    }
  })
  return items
}

/**
 * 错误项数组 → 单条可定位的提示串（R6.6）。
 *
 * 校验失败走 `「{0}」{1} · {2} 第 {3} 条：{4}`（agent 名称 / 子契约编码 / tab 名称 / 1-based 行号 / 错误文案）；
 * 未校验项没有行号，走 unverified 文案的三要素，不硬凑一个「第 1 条」。多项以 `；` 连接。
 *
 * @param {Array} errors flattenSubContractConfigErrors 的产物（可跨 agent、跨子契约汇总）
 * @returns {string}
 */
export function formatSubContractConfigErrors(errors) {
  const list = Array.isArray(errors) ? errors : []
  return list
    .map((e) => {
      if (!e) return ''
      const meta = MODULE_TAB_META[e.moduleKey]
      const args = [e.agentName || '', e.subContractCode || '', meta ? t(meta.transKey) : '']
      if (e.unverified === true || !Number.isInteger(e.rowIndex)) {
        return t('demandReview.validate.subContractConfigUnverified', args)
      }
      return t('demandReview.validate.subContractConfigFailed', [
        ...args,
        e.rowIndex + 1,
        e.message || '',
      ])
    })
    .filter(Boolean)
    .join('；')
}

function ReviewPanel({
  detail,
  roles,
  jobCode,
  editable,
  onSaved,
  registerForwardSave,
  registerDraftPatch,
  registerReviewSnapshot,
}) {
  const [agents, setAgents] = useState([])
  const [activeTab, setActiveTab] = useState('')
  const [saving, setSaving] = useState(false)
  const [regenerating, setRegenerating] = useState(false)
  const [prdLoading, setPrdLoading] = useState({})
  const [prdModal, setPrdModal] = useState({ open: false, tabKey: '', url: '' })
  const [eventPointOptions, setEventPointOptions] = useState([])
  const [subContractMap, setSubContractMap] = useState({})
  const [riskParamMap, setRiskParamMap] = useState({})
  const [riskParamTiming, setRiskParamTiming] = useState({})
  const [riskParamFields, setRiskParamFields] = useState({})
  // 子契约级 dirty：键为 buildSubContractKey(_tabKey, subContractCode)，由配置 tab 的访问上抛。
  // 只增不减（没有「撤销 dirty」的入口），跨 tab / 跨 agent 切换都留在这里，刷新即清空、不做持久化
  const [subContractDirtyKeys, setSubContractDirtyKeys] = useState(() => new Set())
  // 入参字段相对进页面时是否有实质改动，按**子契约**记：键为 subContractKey，值为 boolean。
  // 子契约入参的值只活在 SubContractCheckTable 内部 state、不回写 agents，
  // 基线深比较看不到，故靠它补上「子契约配置有修改」这一维（口径见 PRD 2.7）。
  //
  // 按子契约而不是按 agent 记：一个 agent 下可能有多个子契约，若只记 agent 维度，
  // 「B 未改动」的上报会把「A 已改动」覆盖掉。
  // 值由表格与初值真实比较后给出（新增一行再删掉会回到 false），不是只增不减的标记——
  // 那样「加了又删」会让修改原因的输入框永远撤不掉。
  // 也刻意不复用 subContractDirtyKeys：那个集合对越权 / 一致率是「点开即 dirty」，
  // 拿它判修改原因会变成「只点开看一眼就要求填原因」
  const [fieldsDirtyMap, setFieldsDirtyMap] = useState({})
  // agent 维度：该 agent 下任一子契约的入参字段有改动即为 true
  const fieldsDirtyTabKeys = useMemo(() => {
    const set = new Set()
    Object.keys(fieldsDirtyMap).forEach((key) => {
      const entry = fieldsDirtyMap[key]
      if (entry && entry.changed && entry.tabKey) set.add(entry.tabKey)
    })
    return set
  }, [fieldsDirtyMap])
  // 修改原因按 agent 维度存：键是 _tabKey（后端 agentCode 可选且不保证唯一，不能用它索引）
  const [modifyReasonMap, setModifyReasonMap] = useState({})
  // 提交时判空未通过的 agent，由 renderModifyReason 渲染内联错误；用户输入即清除
  const [reasonErrorKeys, setReasonErrorKeys] = useState(() => new Set())
  // 评审基线：只在 detail 首次灌入 agents 时记录，后续 detail 刷新不覆盖，
  // 否则人工改动保存后会被当成新基线，输入框跟着消失。重新评审成功后置 null 以重新采集
  const baselineRef = useRef(null)
  // 子契约配置的值快照仓 Map<subContractKey, SubContractConfigSnapshot>：
  // SubContractTabs 卸载前写入、挂载时经 initialSnapshot 回填，保值不依赖组件存活
  const subContractConfigRef = useRef(new Map())
  // 活实例的 api 仓 Map<subContractKey, { snapshot, validateAndCollect, focusSubTab }>，
  // 只含当前已挂载的子契约（agent 级 tab 只渲染 activeAgent），卸载时注销
  const subContractTabsRef = useRef(new Map())

  // 按 agent 收集的修改原因，每渲染回写（见下方 modifyStateRef.current 赋值），供异步提交流程读取
  const modifyStateRef = useRef({ reasonByTabKey: {} })
  const [solutionForm] = Form.useForm()
  const [validatorList, setValidatorList] = useState([])
  const [tenantOptions, setTenantOptions] = useState([])
  // 风控引擎平台：按租户缓存 CP 点选项 { [tenant]: options[] }
  const [cpListMap, setCpListMap] = useState({})
  // 酒店风控/信安/神农：按 serviceName 缓存接入点/业务名称选项 { [serviceName]: options[] }
  const [serviceCodeMap, setServiceCodeMap] = useState({})
  const fetchedCpTenantsRef = useRef(new Set())
  const fetchedServiceCodesRef = useRef(new Set())
  const fetchedEpsRef = useRef(new Set())
  const fetchedScRef = useRef(new Set())

  // 风控引擎平台：按租户拉取 CP 点选项（对齐 riskInCard 里 getCpList 的用法）
  const ensureCpList = (tenant) => {
    if (!tenant || fetchedCpTenantsRef.current.has(tenant)) return
    fetchedCpTenantsRef.current.add(tenant)
    getCpList({ tenant })
      .then((res) => {
        const body = res && res.code == '0' ? (Array.isArray(res.body) ? res.body : []) : []
        setCpListMap((prev) => ({ ...prev, [tenant]: body }))
      })
      .catch(() => {
        setCpListMap((prev) => ({ ...prev, [tenant]: [] }))
      })
  }

  // 酒店/信安/神农：按 serviceName 拉取接入点或业务名称选项（对齐 riskInCard 里 getServiceCodeEnum 的用法）
  const ensureServiceCode = (serviceName) => {
    if (!serviceName || fetchedServiceCodesRef.current.has(serviceName)) return
    fetchedServiceCodesRef.current.add(serviceName)
    getServiceCodeEnum({ serviceName })
      .then((res) => {
        const body = res && res.code == '0' ? (Array.isArray(res.body) ? res.body : []) : []
        setServiceCodeMap((prev) => ({ ...prev, [serviceName]: body }))
      })
      .catch(() => {
        setServiceCodeMap((prev) => ({ ...prev, [serviceName]: [] }))
      })
  }

  const ensureSubContracts = (ep) => {
    if (!ep || fetchedEpsRef.current.has(ep)) return
    fetchedEpsRef.current.add(ep)
    getAllScene(ep)
      .then((res) => {
        const opts = res && res.code == '0' ? collectSceneOptions(res.body) : []
        setSubContractMap((prev) => ({ ...prev, [ep]: opts }))
      })
      .catch(() => {
        setSubContractMap((prev) => ({ ...prev, [ep]: [] }))
      })
  }

  const ensureRiskParam = async (code, eventPoint, force = false) => {
    if (!code || (!force && fetchedScRef.current.has(code))) return false
    fetchedScRef.current.add(code)
    try {
      const res = await getSceneDetail(code)
      if (!res || res.code != '0' || !res.body) {
        if (!force) {
          setRiskParamMap((prev) => ({
            ...prev,
            [code]: { subContractCode: code, eventPoint: eventPoint || '', fields: [] },
          }))
        }
        return false
      }
      const body = res.body
      const fields = Array.isArray(body.requestFieldList)
        ? body.requestFieldList
        : Array.isArray(body.fields)
        ? body.fields
        : []
      setRiskParamMap((prev) => ({
        ...prev,
        [code]: {
          subContractCode: code,
          eventPoint: eventPoint || body.epNo || '',
          requestTiming: body.requestTiming,
          fields,
        },
      }))
      return true
    } catch {
      if (!force) {
        setRiskParamMap((prev) => ({
          ...prev,
          [code]: { subContractCode: code, eventPoint: eventPoint || '', fields: [] },
        }))
      }
      return false
    }
  }

  useEffect(() => {
    let active = true
    getEventPoints()
      .then((res) => {
        if (active && res && res.code == '0' && Array.isArray(res.body)) {
          setEventPointOptions(res.body)
        }
      })
      .catch(() => {
        if (active) setEventPointOptions([])
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    // 复用事件配置的租户列表接口，仅返回生产已启用租户
    getTenant()
      .then((res) => {
        if (!active) return
        const { code, body, message: msg } = res || {}
        if (code == '0' && Array.isArray(body)) {
          setTenantOptions(body)
        } else if (msg) {
          message.info(msg)
        }
      })
      .catch(() => {
        if (active) setTenantOptions([])
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    queryValidatorList()
      .then((res) => {
        if (!active || !res || res.code != '0') return
        const body = Array.isArray(res.body)
          ? res.body
          : res.body && Array.isArray(res.body.data)
          ? res.body.data
          : []
        setValidatorList(body)
      })
      .catch(() => {
        if (active) setValidatorList([])
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const agentList =
      detail && detail.review && Array.isArray(detail.review.agents) ? detail.review.agents : []
    if (agentList.length > 0) {
      const normalized = agentList.map((a, i) => ({
          ...a,
          _tabKey: buildTabKey(a, i),
          conclusion: normalizeConclusion(a.conclusion || a.conclusions),
        }))
      setAgents(normalized)
      // 仅首次记录基线，后续 detail 刷新不覆盖
      if (baselineRef.current === null) {
        baselineRef.current = snapshotReviewBaseline(normalized)
        // 存量原因回显，与基线同一时机只种一次：后续 detail 刷新回灌会覆盖用户正在输入的内容
        const seeded = {}
        normalized.forEach((a) => {
          const saved = normalizeModifyReason(a.conclusion && a.conclusion.modifyReason)
          if (saved) seeded[a._tabKey] = saved
        })
        setModifyReasonMap(seeded)
      }
   
      // 刷新详情后尽量停在当前 Tab；若原 key 已失效则回落到第一个
      const keys = agentList.map((a, i) => buildTabKey(a, i))
      setActiveTab((prev) => (prev && keys.includes(prev) ? prev : keys[0]))
      agentList.forEach((a) => {
        const c = normalizeConclusion(a.conclusion || a.conclusions)
        // 回显：CP 点多组接入配置，逐组预取子契约选项与风控参数
        const configs = Array.isArray(c.accessConfigs) ? c.accessConfigs : []
        configs.forEach((cfg) => {
          if (cfg.eventPoint) ensureSubContracts(cfg.eventPoint)
          const scs = Array.isArray(cfg.suggestedSubContracts) ? cfg.suggestedSubContracts : []
          scs.forEach((code) => ensureRiskParam(code, cfg.eventPoint))
        })
        // 回显：预取网关下游行需要的下拉源
        const gws = Array.isArray(c.downstreams) ? c.downstreams : []
        gws.forEach((gw) => {
          if (gw.service === GATEWAY_SERVICE.RISK_ENGINE && gw.tenantCode) ensureCpList(gw.tenantCode)
          else if (gw.service === GATEWAY_SERVICE.HOTEL) ensureServiceCode(GATEWAY_SERVICE.HOTEL)
          else if (gw.service === GATEWAY_SERVICE.INFOSEC) ensureServiceCode(GATEWAY_SERVICE.INFOSEC)
          else if (gw.service === GATEWAY_SERVICE.SHENNONG)
            ensureServiceCode(GATEWAY_SERVICE.SHENNONG)
          else if (gw.service === GATEWAY_SERVICE.RISK_LABEL)
            ensureServiceCode(GATEWAY_SERVICE.RISK_LABEL)
          if (gw.accessPoint) ensureSubContracts(gw.accessPoint)
        })
      })
    } else if (detail && detail.jobType === 'OTHER') {
      setAgents([
        {
          ...DEFAULT_AGENT,
          _tabKey: buildTabKey(DEFAULT_AGENT, 0),
          agentName: detail.name || t('demandReview.agent.defaultName'),
        },
      ])
      setActiveTab(buildTabKey(DEFAULT_AGENT, 0))
    } else {
      setAgents([])
    }
  }, [detail])

  useEffect(() => {
    const fields = Array.isArray(detail && detail.solutionDataExtraFields)
      ? detail.solutionDataExtraFields
      : []
    const vals = {}
    fields.forEach((f) => {
      const t = mapInteractionType(f)
      let v = f.fieldValue
      if ((t === 'date' || t === 'dateTime') && v) {
        const d = dayjs(v)
        v = d.isValid() ? d : undefined
      } else if (t === 'textarea' && Array.isArray(v)) {
        // textarea 多值：保持数组结构，逐项对应一个输入框
        v = v.map((item) => toExtraEditText(item))
      } else if ((t === 'text' || t === 'textarea') && v && typeof v === 'object') {
        v = JSON.stringify(v)
      }
      vals[`sol_${f.fieldName}`] = v
      // 合并补充字段回显值（用 supplementFields[].fieldValue 初始化）
      if (shouldRenderSupplements(f)) {
        Object.assign(vals, buildSupplementInitValues('sol', f))
      }
    })
    solutionForm.setFieldsValue(vals)
  }, [detail])

  const isBusinessUser = Array.isArray(roles) && roles.includes(ROLE.BUSINESS_USER)
  const isReadOnly = !editable

  const updateAgent = (tabKey, field, value) => {
    setAgents((prev) => prev.map((a) => (a._tabKey === tabKey ? { ...a, [field]: value } : a)))
  }

  const updateConclusion = (tabKey, field, value) => {
    setAgents((prev) =>
      prev.map((a) => {
        if (a._tabKey !== tabKey) return a
        return { ...a, conclusion: { ...(a.conclusion || {}), [field]: value } }
      })
    )
  }

  // 其它需要确认的字段：写回 agent.otherConfirmationFields，同时同步 solutionForm（solutionDataExtraFields 保存链路）
  const updateExtraFieldValue = (tabKey, fieldName, value) => {
    solutionForm.setFieldValue(`sol_${fieldName}`, value)
    setAgents((prev) =>
      prev.map((a) => {
        if (a._tabKey !== tabKey) return a
        const fields = Array.isArray(a.otherConfirmationFields) ? a.otherConfirmationFields : []
        return {
          ...a,
          otherConfirmationFields: fields.map((f) => {
            if (f.fieldName !== fieldName) return f
            const next = { ...f, fieldValue: value }
            // 父字段值变化后，同步清空该父字段下不可见补充字段的 fieldValue（Requirement 6.1）
            if (shouldRenderSupplements(next)) {
              next.supplementFields = getSupplementList(next).map((sup) =>
                isSupplementVisible(value, sup) ? sup : { ...sup, fieldValue: '' }
              )
            }
            return next
          }),
        }
      })
    )
  }

  // 补充字段：写回对应 agent 下父字段 supplementFields[].fieldValue（仿 updateExtraFieldValue）
  const updateSupplementValue = (tabKey, parentFieldName, supplementFieldName, value) => {
    setAgents((prev) =>
      prev.map((a) => {
        if (a._tabKey !== tabKey) return a
        const fields = Array.isArray(a.otherConfirmationFields) ? a.otherConfirmationFields : []
        return {
          ...a,
          otherConfirmationFields: fields.map((f) => {
            if (f.fieldName !== parentFieldName) return f
            const list = getSupplementList(f)
            return {
              ...f,
              supplementFields: list.map((sup) =>
                sup.fieldName === supplementFieldName ? { ...sup, fieldValue: value } : sup
              ),
            }
          }),
        }
      })
    )
  }

  // 网关对接下游服务：更新第 index 行的某个字段
  const updateGatewayDownstream = (tabKey, index, field, value) => {
    setAgents((prev) =>
      prev.map((a) => {
        if (a._tabKey !== tabKey) return a
        const current = a.conclusion || {}
        const list = Array.isArray(current.downstreams) ? [...current.downstreams] : []
        const item = { ...(list[index] || {}) }
        item[field] = value
        // 切换接入服务时，清空非当前服务需要的字段，避免脏数据
        if (field === 'service') {
          const need = GATEWAY_SERVICE_FIELDS[value] || []
          ;['tenantCode', 'accessPoint', 'businessName', 'requestNo'].forEach((k) => {
            if (!need.includes(k)) delete item[k]
          })
          // 「建议适配子契约」只在需要 accessPoint 的服务下有意义
          if (!need.includes('accessPoint')) delete item.suggestedSubContracts
        }
        list[index] = item
        return { ...a, conclusion: { ...current, downstreams: list } }
      })
    )
  }

  const addGatewayDownstream = (tabKey) => {
    setAgents((prev) =>
      prev.map((a) => {
        if (a._tabKey !== tabKey) return a
        const current = a.conclusion || {}
        const list = Array.isArray(current.downstreams) ? current.downstreams : []
        return { ...a, conclusion: { ...current, downstreams: [...list, { service: undefined }] } }
      })
    )
  }

  const removeGatewayDownstream = (tabKey, index) => {
    setAgents((prev) =>
      prev.map((a) => {
        if (a._tabKey !== tabKey) return a
        const current = a.conclusion || {}
        const list = Array.isArray(current.downstreams) ? current.downstreams : []
        return {
          ...a,
          conclusion: { ...current, downstreams: list.filter((_, i) => i !== index) },
        }
      })
    )
  }

  // CP 点接入：更新第 index 组接入配置的某个字段
  const updateAccessConfig = (tabKey, index, field, value) => {
    setAgents((prev) =>
      prev.map((a) => {
        if (a._tabKey !== tabKey) return a
        const current = a.conclusion || {}
        const list = Array.isArray(current.accessConfigs) ? [...current.accessConfigs] : []
        const item = { ...(list[index] || {}) }
        item[field] = value
        // 切换接入点时清空该组已选子契约，避免脏数据
        if (field === 'eventPoint') item.suggestedSubContracts = []
        list[index] = item
        return { ...a, conclusion: { ...current, accessConfigs: list } }
      })
    )
  }

  const addAccessConfig = (tabKey) => {
    setAgents((prev) =>
      prev.map((a) => {
        if (a._tabKey !== tabKey) return a
        const current = a.conclusion || {}
        const list = Array.isArray(current.accessConfigs) ? current.accessConfigs : []
        return {
          ...a,
          conclusion: {
            ...current,
            accessConfigs: [...list, { eventPoint: undefined, suggestedSubContracts: [] }],
          },
        }
      })
    )
  }

  const removeAccessConfig = (tabKey, index) => {
    setAgents((prev) =>
      prev.map((a) => {
        if (a._tabKey !== tabKey) return a
        const current = a.conclusion || {}
        const list = Array.isArray(current.accessConfigs) ? current.accessConfigs : []
        return {
          ...a,
          conclusion: { ...current, accessConfigs: list.filter((_, i) => i !== index) },
        }
      })
    )
  }

  const updateAccessDetail = (tabKey, field, value) => {
    setAgents((prev) =>
      prev.map((a) => {
        if (a._tabKey !== tabKey) return a
        const current = a.conclusion || {}
        const ad = current.accessDetail || {}
        return { ...a, conclusion: { ...current, accessDetail: { ...ad, [field]: value } } }
      })
    )
  }

  const handleRiskParamTimingChange = (code, val) => {
    setRiskParamTiming((prev) => ({ ...prev, [code]: val }))
  }

  // riskParamFields / riskParamTiming 仍按子契约 code 存（需求级，与后端 riskParams 的需求级设计
  // 一致，属既有设计不动）。风控参数的编辑不计入修改原因（见 prepareSubmit 第③步的注释）
  const handleRiskParamFieldsChange = (tabKey, code, fields) => {
    setRiskParamFields((prev) => ({ ...prev, [code]: fields }))
  }

  // 子契约级 dirty：同一个 key 重复上抛时复用原 Set，避免无谓的重渲染
  const markSubContractDirty = (key) => {
    if (!key) return
    setSubContractDirtyKeys((prev) => (prev.has(key) ? prev : new Set(prev).add(key)))
  }

  const markFieldsDirty = (tabKey, subContractCode, changed) => {
    if (!tabKey) return
    const key = buildSubContractKey(tabKey, subContractCode)
    setFieldsDirtyMap((prev) => {
      const cur = prev[key]
      if (cur && cur.changed === !!changed) return prev
      return { ...prev, [key]: { tabKey, changed: !!changed } }
    })
  }

  // 写值快照仓：ref 写入不触发渲染，调用方可在提交流程里同步连写
  const writeSnapshot = (key, snapshot) => {
    if (!key || !snapshot) return
    subContractConfigRef.current.set(key, snapshot)
  }

  // SubContractTabs 的 api 注册 / 注销（api 传 null 即注销，对齐 registerForwardSave 的写法）
  const registerSubContractTabsApi = (key, api) => {
    if (!key) return
    if (api) subContractTabsRef.current.set(key, api)
    else subContractTabsRef.current.delete(key)
  }

  // 把当前仍挂载的子契约配置现值同步刷进快照仓。
  // 仓原本只在两处被写：SubContractTabs 卸载（切 agent）与提交前的配置收集；
  // 暂存既不卸载也不收集，不刷这一刀就会读到 miss，把人工配好的规则下发成 []
  // （线上表现为「暂存丢越权配置 / 一致率配置」）。
  // 刻意用 snapshot() 而不是带校验的取值：草稿允许不完整，半填的行也要留住（design 889 / R5.9）
  const flushLiveSubContractSnapshots = () => {
    subContractTabsRef.current.forEach((api, key) => {
      if (api && typeof api.snapshot === 'function') writeSnapshot(key, api.snapshot())
    })
  }

  // 子契约配置校验未通过时的统一提示 + 定位（R6.6）。
  // 提示与定位绑在一个函数里：拆成两个调用，迟早会有入口只提示不定位、提示与界面对不上。
  // 定位只认第一个错误项；实例仓只含当前已挂载的子契约（agent 级 tab 只渲染 activeAgent），
  // 跨 agent 的错误项取不到实例，此时静默跳过定位、只出提示
  const reportSubContractConfigErrors = (errors) => {
    const text = formatSubContractConfigErrors(errors)
    if (!text) return text
    message.error(text)
    const first = Array.isArray(errors) ? errors[0] : null
    const meta = first && MODULE_TAB_META[first.moduleKey]
    if (!meta) return text
    const api = subContractTabsRef.current.get(first.subContractKey)
    // 程序定位，不置 dirty（容器的 focusSubTab 刻意不走 handleSubTabChange）
    if (api && typeof api.focusSubTab === 'function') api.focusSubTab(meta.subTabKey)
    return text
  }

  // 修改原因只由基线比对决定：接入方式 / 接入 CP 点 / 建议适配子契约（见 snapshotAgentBaseline）。
  // 以下改动均不计入，即使用户改了也不触发修改原因：
  //   - 子契约校验字段表、风控参数表
  //   - 越权配置、决策一致率配置（subContractDirtyKeys 仍用于提交与配置校验，但不参与此处）

  // 每渲染回写，写法与下方 forwardSaveFnRef.current / draftPatchFnRef.current 同款。
  // 供 prepareSubmit 第三步的逐 agent 校验读取最新输入值（异步流程里读不到 state 的当次值）
  modifyStateRef.current = { reasonByTabKey: modifyReasonMap }

  // 输入即更新该 agent 的原因，并清掉它的内联错误
  const handleModifyReasonChange = (tabKey, value) => {
    setModifyReasonMap((prev) => ({ ...prev, [tabKey]: value }))
    setReasonErrorKeys((prev) => {
      if (!prev.has(tabKey)) return prev
      const next = new Set(prev)
      next.delete(tabKey)
      return next
    })
  }

  // 修改原因未填的统一提示 + 定位，仿照上方 reportSubContractConfigErrors：
  // 提示与定位绑在一个函数里，避免入口之间漂移。定位只认第一个，切到该 agent 的 Tab
  const reportModifyReasonErrors = (missing) => {
    const names = missing.map((m) => m.agentName).join('、')
    message.error(t('demandReview.validate.agentModifyReasonRequired', [names]))
    setReasonErrorKeys(new Set(missing.map((m) => m.tabKey)))
    setActiveTab(missing[0].tabKey)
  }

  // 人工编辑过（mounted）取人工值；没挂载过（Antd Tabs 懒挂载，没点开过的配置 tab 其子 api 为 null）
  // 取元素上的存量原值；两者都没有才取空数组。不能对未挂载的模块下发 []，否则「只点开了越权 tab」
  // 这种情形会把同一子契约的一致率配置清空
  const pickModuleValue = (snap, moduleKey, fallback) => {
    const mod = snap && snap[moduleKey]
    if (mod && mod.mounted === true) return mod.value
    if (fallback !== undefined && fallback !== null) return fallback
    return []
  }

  // 子契约提交体：以 conclusion.subContracts 既有元素为基础，按 dirty 注入两项配置字段。
  // 依赖 dirty 集合与快照仓，故留在 ReviewPanel 内而不放 helpers；保持同步，不做收集与校验
  const buildSubContractsPayload = (agent, conclusion) => {
    const UN = SUB_CONTRACT_FIELD.UNAUTHORIZED_CONDITION
    const DC = SUB_CONTRACT_FIELD.DECISION_CONSISTENCY_CONFIGS
    const OUT = OUTGOING_FIELDS_FIELD
    const existing = Array.isArray(conclusion.subContracts) ? conclusion.subContracts : []
    const picks = collectSelectedSubContracts(conclusion)

    // 补上「已勾选但 subContracts 里还没有元素」的子契约：它需要一个元素来承载配置。
    // 新建元素只给 subContractCode / eventPoint，不带 fields 键——按 PATCH 语义缺 key 表示不更新，
    // 而 fields: [] 可能被后端理解为清空字段校验；published 仍只由 handlePublishContract 写入
    const byCode = new Map(existing.map((s) => [s && s.subContractCode, s]))
    picks.forEach((p) => {
      if (!byCode.has(p.code)) {
        byCode.set(p.code, { subContractCode: p.code, eventPoint: p.eventPoint })
      }
    })

    // byCode 含 existing（后端下发的存量元素），而 dirty 集合只增不减，
    // 两者叠加会把配置下发到一个已取消勾选、不再接入的子契约上。
    // existing 元素本身仍要保留（不误删后端数据），只是不为它下发配置字段——
    // 未 dirty 的分支会把两个字段赋 undefined、由 JSON.stringify 自然丢键
    const selectedCodes = new Set(picks.map((p) => p.code))

    return Array.from(byCode.values()).map((el) => {
      const key = buildSubContractKey(agent._tabKey, el.subContractCode)
      const dirty = selectedCodes.has(el.subContractCode) && subContractDirtyKeys.has(key)
      const snap = subContractConfigRef.current.get(key)
      // 入参字段：优先用表格的现值。它只活在 SubContractCheckTable 内部 state、
      // 不回写 agents，不在这里取就只能靠「批量确认并发布」那条路进后端，
      // 暂存与提交都会把新增 / 修改的字段丢掉。
      // 取不到现值时保持原样：el 上有就由下面的 ...el 沿用，没有就不下发该键
      // （PATCH 语义，fields: [] 可能被后端理解为清空字段校验）
      const checkSnap = snap && snap[MODULE_KEY.CHECK]
      const liveFields = checkSnap && checkSnap.mounted === true ? checkSnap.value : undefined
      return {
        // 既有字段（含后端下发的未知键）原样保留
        ...el,
        ...(liveFields ? { fields: liveFields } : {}),
        // 未 dirty 一律置 undefined，由 JSON.stringify 自然丢键（与下方 accessService: undefined 同款写法）
        [UN]: dirty ? pickModuleValue(snap, MODULE_KEY.UNAUTHORIZED, el[UN]) : undefined,
        [DC]: dirty ? pickModuleValue(snap, MODULE_KEY.CONSISTENCY, el[DC]) : undefined,
        // 出参与另两项同口径：未 dirty 不下发该键（PATCH 语义，空则不改线上配置）
        [OUT]: dirty ? pickModuleValue(snap, MODULE_KEY.OUTGOING, el[OUT]) : undefined,
      }
    })
  }

  /**
   * @param {Array}  [agentsList]     不传时回落到 agents state（既有行为）
   * @param {object} [reasonByTabKey] 本次提交/暂存的修改原因，按 _tabKey 索引，
   *   唯一取值来源是调用方显式传入的实参。缺省恒为 {}，不回读 modifyReasonMap state——
   *   回读会让「漏传第二参就读到旧值」这类缺陷重新成立。
   *   五处调用点现在都显式传入，缺省只是防御性兜底，不再是任何入口的常规路径。
   *   某个 agent 的原因为空时 conclusion 上不写 modifyReason 键，
   *   沿用 ...conclusion 展开进来的后端原值，不会把历史原因清空
   */
  const buildReviewPayload = (agentsList, reasonByTabKey = {}) => {
    const solFields = Array.isArray(detail.solutionDataExtraFields)
      ? detail.solutionDataExtraFields
      : []
    const solValues = solutionForm.getFieldsValue(true)
    const solutionDataExtraFields = collectExtraFields(
      solFields,
      Object.fromEntries(solFields.map((f) => [f.fieldName, solValues[`sol_${f.fieldName}`]]))
    ).map((f) =>
      // 回收补充字段值：仍嵌在父字段 supplementFields[].fieldValue，隐藏项置空
      shouldRenderSupplements(f)
        ? collectSupplementValues('sol', f, solValues, solValues[`sol_${f.fieldName}`])
        : f
    )

    // 后端结构设计的有问题，不愿意改，让前端自己来
    const existingRiskParams =
      detail.review && Array.isArray(detail.review.riskParams) ? detail.review.riskParams : []
    const riskParamCodes = new Set()
    ;(agentsList || agents).forEach((a) => {
      if (a.accessRiskControl !== true) return
      collectSelectedSubContracts(a.conclusion).forEach((p) => riskParamCodes.add(p.code))
    })
    const riskParams = Array.from(riskParamCodes).map((code) => {
      const base =
        existingRiskParams.find((rp) => rp.subContractCode === code) ||
        riskParamMap[code] || { subContractCode: code, fields: [] }
      return {
        ...base,
        subContractCode: code,
        fields: Object.prototype.hasOwnProperty.call(riskParamFields, code)
          ? riskParamFields[code]
          : base.fields,
        requestTiming: Object.prototype.hasOwnProperty.call(riskParamTiming, code)
          ? riskParamTiming[code]
          : base.requestTiming,
      }
    })
    return {
      jobCode,
      agents: (agentsList || agents).map((a) => {
        // 剥离前端内部标识 _tabKey，提交体与后端契约保持一致
        const { _tabKey, ...rest } = a
        // 该 agent 自己的原因（仅 trim），刻意不经「是否有人工改动」闸门：
        // 「该不该问原因」归 prepareSubmit 第三步判定，「下发什么」归本处，两个职责不互相覆盖。
        // 过闸门会在判定为未改动时把用户补填的内容清成 ''，使请求依旧为空
        const reasonText = normalizeModifyReason(reasonByTabKey && reasonByTabKey[_tabKey])
        const conclusion = a.conclusion || {}
        const methods = Array.isArray(conclusion.accessMethods) ? conclusion.accessMethods : []
        const isGateway = methods.includes('UNIFIED_GATEWAY')
        // 规范化后的下游列表，仅带该行 service 需要的字段，落到 conclusion.downstreams
        const rawList = Array.isArray(conclusion.downstreams) ? conclusion.downstreams : []
        const downstreams = isGateway
          ? rawList.map((row) => {
              const need = GATEWAY_SERVICE_FIELDS[row.service] || []
              const out = { service: row.service }
              need.forEach((k) => {
                if (row[k] !== undefined) out[k] = row[k]
              })
              if (need.includes('accessPoint') && Array.isArray(row.suggestedSubContracts)) {
                out.suggestedSubContracts = row.suggestedSubContracts
              }
              return out
            })
          : []
        // 后端 conclusion 上还有单值的 accessService / tenant（网关必填 / 风控引擎必填）——取第一行作为主项
        const primary = downstreams[0] || {}
        // CP 点：多组接入配置，仅保留有 eventPoint 的组，规范化为 { eventPoint, suggestedSubContracts }
        const rawConfigs = Array.isArray(conclusion.accessConfigs) ? conclusion.accessConfigs : []
        const accessConfigs = !isGateway
          ? rawConfigs
              .filter((cfg) => cfg && cfg.eventPoint)
              .map((cfg) => ({
                eventPoint: cfg.eventPoint,
                suggestedSubContracts: Array.isArray(cfg.suggestedSubContracts)
                  ? cfg.suggestedSubContracts
                  : [],
              }))
          : []
        const primaryConfig = accessConfigs[0] || {}
        return {
          ...rest,
          otherConfirmationFields: normalizeOtherConfirmationFields(a.otherConfirmationFields),
          conclusion: {
            ...conclusion,
            // 两项配置字段恒注入在 subContracts 元素层，conclusion 上不出现同名字段
            subContracts: buildSubContractsPayload(a, conclusion),
            downstreams,
            accessConfigs,
            // 后端 conclusion 仍保留单值 eventPoint，取第一组接入点作为主项（网关模式沿用原值）
            eventPoint: isGateway ? conclusion.eventPoint : primaryConfig.eventPoint,
            accessService: isGateway ? primary.service : undefined,
            tenant: isGateway ? primary.tenantCode : undefined,
            // 修改原因是 per-conclusion 字段（api.json 的 ReviewConclusionRequest.modifyReason，
            // 描述为「review 状态下人工修改该结论的接入方式、接入CP点或子契约字段时必填,写入评审结论」）。
            // 顶层 CampaignV2ReviewSaveRequest 只有 jobCode / agents / riskParams 三个键，
            // 曾把它放在顶层，后端直接忽略、必填校验恒不通过（IP_18 记的「后端口径更宽」实为此因）。
            // 原因现按 agent 分别下发（各 Tab 内的内联输入框自己收集），不再对所有结论下发同一份值。
            // 空值不写该键，沿用 ...conclusion 展开进来的后端原值，避免把历史原因清空
            ...(reasonText ? { modifyReason: reasonText } : {}),
          },
        }
      }),
      riskParams,
      solutionDataExtraFields,
    }
  }

  // 单个 agent 评审失败后的重新评审：只重跑该 agent（整体「重新评审」仍重跑全部，保持不变）。
  // 逻辑对齐创建页的 agentSaveAndRetry：需求基础信息 + 当前评审内容一并交给后端落库，
  // 再指定 agentCode 与 taskType=REVIEW 让后端重试该 agent
  const [agentRetrying, setAgentRetrying] = useState({})
  const handleRetryAgentReview = async (agent) => {
    const base = detail || {}
    const missing = ['name', 'jobType', 'brand', 'larkDocUrl', 'launchDate'].filter((k) => !base[k])
    if (missing.length > 0) {
      message.warning(t('demandReview.validate.retryAgentBaseMissing'))
      return
    }
    const payload = buildReviewPayload()
    const body = {
      ...detail,
      jobCode,
      name: base.name,
      remark: base.remark,
      launchDate: base.launchDate,
      larkDocUrl: base.larkDocUrl,
      ccRecipients: base.ccRecipients,
      jobType: base.jobType,
      brand: base.brand,
      foreignCardRelated: base.foreignCardRelated,
      newPaymentChannelRelated: base.newPaymentChannelRelated,
      source: base.source,
      huaguo3MarketId: base.huaguo3MarketId,
      couponInfos: buildCouponInfosPayload(base.jobType, base.couponInfos),
      review: { agents: payload.agents, riskParams: payload.riskParams },
      solutionDataExtraFields: payload.solutionDataExtraFields,
      agentCode: agent.agentCode,
      taskType: 'REVIEW',
    }
    setAgentRetrying((prev) => ({ ...prev, [agent._tabKey]: true }))
    try {
      const res = await agentSaveAndRetry(body)
      // 失败提示由 request 的 showMsg 统一弹出，这里只处理成功态
      if (res && res.code == '0') {
        // 评审异步执行，结果通过飞书通知；本地先把该 agent 置为生成中，避免重复点击
        updateAgent(agent._tabKey, 'reviewGenerateStatus', 'GENERATING')
        message.success(
          t('demandReview.msg.agentRetrySubmitted', [agent.agentName || agent.agentCode])
        )
      }
    } catch {
      message.error(t('demandReview.msg.agentRetryFailed'))
    } finally {
      setAgentRetrying((prev) => ({ ...prev, [agent._tabKey]: false }))
    }
  }

  const handleRegenerate = async () => {
    setRegenerating(true)
    try {
      const res = await generateReview(jobCode)
      if (res && res.code == '0') {
        // 后端会重算 agents，旧基线与各类 dirty / 已填原因随之失效：
        // 置空基线使下一次 detail 灌入时重新快照，否则新结论会被当成人工改动
        baselineRef.current = null
        setSubContractDirtyKeys(new Set())
        setModifyReasonMap({})
        setReasonErrorKeys(new Set())
        message.success(t('demandReview.msg.regenerateSubmitted'))
        onSaved && onSaved()
      } else {
        message.error(res?.message || t('demandReview.msg.regenerateFailed'))
      }
    } catch {
      message.error(t('demandReview.msg.regenerateFailed'))
    } finally {
      setRegenerating(false)
    }
  }

  // 提交前异步收集子契约配置，返回扁平错误项数组。它是 prepareSubmit 的第一步，
  // 四个提交入口不直接调它——三步顺序必须收敛在一处，否则入口之间迟早漂移出两套前置逻辑。
  // 两段来源：① 活实例逐个 await validateAndCollect() 并写回快照仓；
  // ② dirty 但当前没有活实例的键（非激活 agent 的子契约，agent 级 tab 只渲染 activeAgent），
  // 其值只存在于快照仓里，读存量快照参与阻断
  // 当前仍被勾选的子契约实例键。遍历全部 agent 而不只 activeAgent：
  // 非激活 agent 的选中子契约，其配置同样要参与校验与下发。
  //
  // 为何要有这么一道过滤：dirty 集合是只增不减的（它的语义是「本次会话内被人工
  // 触碰过」，用户可能取消勾选后又勾回来，那时配置仍应按 dirty 处理，所以不能在
  // 写入侧删 key）。但子契约是可以被取消勾选的——改「建议适配子契约」就会让旧子契约
  // 从 collectSelectedSubContracts 的结果里消失、其 SubContractTabs 不再渲染。此时它在快照仓里
  // 的快照是卸载前 snapshot() 的产物（mounted: true、valid: undefined），若仍参与阻断，
  // flattenSubContractConfigErrors 会把它当成「未校验」——而提示说的「请切回该 Agent 确认」
  // 根本做不到（tab 已不存在），valid 永远不会变成 true，提交被永久阻断、只能刷新页面。
  // 因此过滤必须做在消费侧（本函数与 buildSubContractsPayload）
  const collectLiveSubContractKeys = () => {
    const live = new Set()
    agents.forEach((a) => {
      collectSelectedSubContracts(a.conclusion).forEach((p) => {
        live.add(buildSubContractKey(a._tabKey, p.code))
      })
    })
    return live
  }

  const collectSubContractConfigs = async () => {
    const errors = []
    const visited = new Set()
    const liveKeys = collectLiveSubContractKeys()
    for (const [key, api] of subContractTabsRef.current.entries()) {
      if (!api || typeof api.validateAndCollect !== 'function') continue
      visited.add(key)
      const snap = await api.validateAndCollect()
      // 快照照写，与是否 dirty 无关：保值走的是同一个仓
      writeSnapshot(key, snap)
      // 未 dirty 的子契约不下发两项配置，校验结果也就不参与阻断
      if (!subContractDirtyKeys.has(key)) continue
      errors.push(...flattenSubContractConfigErrors(key, snap))
    }
    subContractDirtyKeys.forEach((key) => {
      if (visited.has(key)) return
      // 已取消勾选的子契约不再参与阻断（理由见 collectLiveSubContractKeys 的注释）
      if (!liveKeys.has(key)) return
      errors.push(...flattenSubContractConfigErrors(key, subContractConfigRef.current.get(key)))
    })
    return errors
  }

  // 四个提交入口唯一的前置流程，按固定三步顺序执行：
  // ① 子契约配置校验 → ② 评审必填项校验 → ③ 修改原因（逐 agent 必填）。
  // 返回 { ok: false } 时调用方必须直接 return false，且本次操作不得向后端发任何请求
  const prepareSubmit = async () => {
    // ① 子契约配置校验
    const configErrors = await collectSubContractConfigs()
    if (configErrors.length > 0) {
      // 提示 + 定位到第一个出错的 tab
      reportSubContractConfigErrors(configErrors)
      return { ok: false, reasonByTabKey: {} }
    }
    // ② 评审必填项校验（原先四个入口各自散写的那段，收敛到此处）
    const errors = validateReview(agents)
    if (errors.length > 0) {
      const msgs = errors.map((e) =>
        t('demandReview.validate.missingFields', [e.agentCode, e.missingFields.join(', ')])
      )
      message.error(t('demandReview.validate.reviewFailed', [msgs.join('; ')]))
      return { ok: false, reasonByTabKey: {} }
    }

    // ③ 修改原因（逐 agent）。存在人工修改的 agent 必须填，没有人工修改的 agent 不校验。
    // 值由各 agent Tab 内的内联输入框收集（renderModifyReason），不再弹框索要
    const reasonByTabKey = modifyStateRef.current.reasonByTabKey
    const missing = validateAgentModifyReasons(
      baselineRef.current,
      agents,
      reasonByTabKey,
      fieldsDirtyTabKeys
    )
    if (missing.length > 0) {
      // 提示 + 定位到第一个缺原因的 agent Tab
      reportModifyReasonErrors(missing)
      return { ok: false, reasonByTabKey: {} }
    }
    return { ok: true, reasonByTabKey }
  }

  // 统一的提交出口。关掉 request 层的自动提示，失败提示由本函数统一给出。
  // @param {Function} buildPayload (reasonByTabKey) => payload，每次重建——按 _tabKey 的映射是
  //                                显式入参，不走 state 回流
  // @param {Function} send         (payload, showMsg) => Promise<res>
  const submitReview = async (buildPayload, send, reasonByTabKey) => {
    const res = await send(buildPayload(reasonByTabKey), false)
    if (!res || res.code != '0') {
      message.error((res && res.message) || t('demandReview.msg.saveFailed'))
    }
    return res
  }

  const forwardSaveFnRef = useRef(null)
  forwardSaveFnRef.current = async () => {
    const prep = await prepareSubmit()
    if (!prep.ok) return false
    try {
      const res = await submitReview(
        (reasonByTabKey) => buildReviewPayload(undefined, reasonByTabKey),
        saveReview,
        prep.reasonByTabKey
      )
      if (res && res.code == '0') return true
      return false
    } catch {
      message.error(t('demandReview.msg.saveFailed'))
      return false
    }
  }

  useEffect(() => {
    if (registerForwardSave) {
      registerForwardSave(editable ? () => forwardSaveFnRef.current() : null)
    }
    return () => {
      if (registerForwardSave) registerForwardSave(null)
    }
  }, [editable])

  // 暂存：不做 validateReview 校验，仅贡献评审内容补丁，由页面合并后统一提交。
  // 这是五处 buildReviewPayload 调用点里唯一不接 prepareSubmit 的一处，两条原因：
  // ① 它必须保持同步（页面侧按同步函数合并补丁），而 prepareSubmit 是异步的；
  // ② 草稿允许不完整，不该被提交态的校验挡住；
  // ③ 它先把活实例的配置现值同步刷进快照仓再读仓，因此暂存会带上未校验的配置值——
  //    草稿本就允许不完整，这对草稿是正确行为。
  //
  // 修改原因**要带**：它和子契约配置一样是用户在本页填的内容，暂存不带就会在刷新后丢失，
  // 用户填了原因再暂存等于白填（现象是 saveDraft 的 conclusion.modifyReason 恒为后端原值 null）。
  // 这里显式把 modifyReasonMap 作为第二个实参传入，而**不是**去改 buildReviewPayload 的缺省值：
  // 缺省仍为 {}，保持「原因的唯一取值来源是调用方显式传入的实参」这条约束，
  // 否则将来某个入口漏传第二参时会静默回读 state，退回「读到旧值」那类缺陷。
  // 同步链路上读 state 是安全的：draftPatchFnRef.current 每渲染回写，
  // 用户点「暂存」时读到的就是当次渲染（含最新输入）的 modifyReasonMap。
  // 原因为空的 agent 仍不写该键，沿用 ...conclusion 的后端原值，不会把历史原因清空。
  const draftPatchFnRef = useRef(null)
  draftPatchFnRef.current = () => {
    // 先刷仓再组装，否则没卸载过的子契约配置会丢（理由见上方刷仓函数的注释）
    flushLiveSubContractSnapshots()
    const payload = buildReviewPayload(undefined, modifyReasonMap)
    return {
      review: {
        ...(detail.review || {}),
        agents: payload.agents,
        riskParams: payload.riskParams,
      },
      // 后端按 Map 收集动态字段，null 会直接报错，这里统一兜底空数组
      solutionDataExtraFields: Array.isArray(payload.solutionDataExtraFields)
        ? payload.solutionDataExtraFields
        : [],
    }
  }

  useEffect(() => {
    if (registerDraftPatch) {
      registerDraftPatch(editable ? () => draftPatchFnRef.current() : null)
    }
    return () => {
      if (registerDraftPatch) registerDraftPatch(null)
    }
  }, [editable])

  // 让父组件在「下一步」校验时拿到 agents 的即时快照，避免依赖尚未刷新的 detail
  const reviewSnapshotFnRef = useRef(null)
  reviewSnapshotFnRef.current = () => ({ agents })
  useEffect(() => {
    if (registerReviewSnapshot) {
      registerReviewSnapshot(() => reviewSnapshotFnRef.current())
    }
    return () => {
      if (registerReviewSnapshot) registerReviewSnapshot(null)
    }
  }, [])

  // const handleSave = async () => {
  //   const errors = validateReview(agents)
  //   if (errors.length > 0) {
  //     const msgs = errors.map((e) => `${e.agentCode}: 缺少 ${e.missingFields.join(', ')}`)
  //     message.error(`校验未通过: ${msgs.join('; ')}`)
  //     return
  //   }
  //   setSaving(true)
  //   try {
  //     const res = await saveReview(buildReviewPayload())
  //     if (res && res.code == '0') {
  //       message.success('保存成功')
  //       onSaved && onSaved()
  //     } else {
  //       message.error(res?.message || '保存失败')
  //     }
  //   } catch {
  //     message.error('保存失败')
  //   } finally {
  //     setSaving(false)
  //   }
  // }

  /**
   * 发布子契约：校验字段 + 越权配置 + 决策一致率配置一起发
   *
   * @param {object} [configSnapshot] SubContractTabs 的 collectSnapshot() 产物，
   *   由「批量确认并发布」在 tab 容器层收集。两项配置的取值复用 pickModuleValue：
   *   没点开过的配置 tab（mounted 为 false）回落到子契约元素上的存量原值，
   *   取不到则为 undefined、由 JSON.stringify 丢键——后端对这两项「空则不修改线上配置」，
   *   所以丢键恰好是「本次不动线上配置」，比下发 [] 把配置清空安全
   */
  const handlePublishContract = async (
    tabKey,
    subContractCode,
    eventPoint,
    fields,
    configSnapshot
  ) => {
    // 前置流程必须插在 publishContract 之前：本入口是四个里唯一发两次后端请求的（先发布、再落库），
    // 校验放到发布之后，未通过时请求已经发出去了，还会留下「后端已发布、前端未保存 published: true」
    // 的不一致态。修改原因现由内联输入框收集，校验未通过只提示 + 定位 Tab，本次零请求。
    // 该入口改造前无任何校验，现在会新获得评审必填项与子契约配置校验的阻断，属产品可见变化
    const prep = await prepareSubmit()
    if (!prep.ok) return false
    // 发布成功后：将当次发布的子契约在本地标记为 published=true，再一起保存。
    // nextAgents 的构造推后到前置流程通过之后，所依赖的 agents 仍是同一渲染的闭包值，
    // 与 buildReviewPayload 内部的回落来源一致
    const nextAgents = agents.map((a) => {
      if (a._tabKey !== tabKey) return a
      const conclusion = a.conclusion || {}
      const prevSubs = Array.isArray(conclusion.subContracts) ? conclusion.subContracts : []
      const exists = prevSubs.some((s) => s.subContractCode === subContractCode)
      const nextSubs = exists
        ? prevSubs.map((s) =>
            s.subContractCode === subContractCode
              ? { ...s, subContractCode, eventPoint, fields, published: true }
              : s
          )
        : [...prevSubs, { subContractCode, eventPoint, fields, published: true }]
      return { ...a, conclusion: { ...conclusion, subContracts: nextSubs } }
    })
    // 发布体里的两项配置：先取本次快照（人工编辑过的现值），
    // 快照里该模块未挂载时回落到 conclusion.subContracts 上的存量原值
    const UN = SUB_CONTRACT_FIELD.UNAUTHORIZED_CONDITION
    const DC = SUB_CONTRACT_FIELD.DECISION_CONSISTENCY_CONFIGS
    const OUT = OUTGOING_FIELDS_FIELD
    const targetAgent = agents.find((a) => a._tabKey === tabKey)
    const stockSub = (
      (targetAgent && targetAgent.conclusion && targetAgent.conclusion.subContracts) ||
      []
    ).find((s) => s && s.subContractCode === subContractCode)
    const pickForPublish = (moduleKey, field) => {
      const value = pickModuleValue(configSnapshot, moduleKey, stockSub && stockSub[field])
      // 空数组不下发：后端按「空则不修改线上配置」处理，少一个键比发 [] 更安全
      return Array.isArray(value) && value.length > 0 ? value : undefined
    }
    try {
      const res = await publishContract({
        jobCode,
        subContracts: [
          {
            subContractCode,
            eventPoint,
            fields,
            [UN]: pickForPublish(MODULE_KEY.UNAUTHORIZED, UN),
            [DC]: pickForPublish(MODULE_KEY.CONSISTENCY, DC),
            [OUT]: pickForPublish(MODULE_KEY.OUTGOING, OUT),
          },
        ],
      })
      if (!res || res.code != '0') return false
      setAgents(nextAgents)

    
      // 不看返回值：发布已成功，落库失败不应让用户以为发布也失败了（既有行为）；
      // 失败提示由 submitReview 内部给出
      await submitReview(
        (reasonByTabKey) => buildReviewPayload(nextAgents, reasonByTabKey),
        saveReview,
        prep.reasonByTabKey
      )
      const refreshed = await ensureRiskParam(subContractCode, eventPoint, true)

      if (refreshed) {
        message.success(t('demandReview.msg.operateSuccess'))
      } else {
        message.warning(t('demandReview.msg.publishRefreshFailed'))
      }
      return true
    } catch {
      return false
    }
  }

  // 保存页面最新的评审数据（PRD 依赖库里的数据，生成前必须先落库）
  const saveLatestReview = async () => {
    const prep = await prepareSubmit()
    if (!prep.ok) return false
    // 失败提示由 submitReview 统一给出，这里不再重复弹
    const res = await submitReview(
      (reasonByTabKey) => buildReviewPayload(undefined, reasonByTabKey),
      saveReview,
      prep.reasonByTabKey
    )
    return !!(res && res.code == '0')
  }

  const handleSaveReview = async () => {
    setSaving(true)
    try {
      const ok = await saveLatestReview()
      if (ok) {
        message.success(t('demandReview.msg.saveSuccess'))
        onSaved && onSaved()
      }
    } catch {
      message.error(t('demandReview.msg.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  const handleGeneratePrd = async (tabKey) => {
    // 校验通过后把页面最新数据一并提交，由后端先保存再生成 PRD
    const prep = await prepareSubmit()
    if (!prep.ok) return false
    // 本地用 _tabKey 定位，发后端仍送真实 agentCode（后端 required 字段，必须是后端原值）
    const target = agents.find((a) => a._tabKey === tabKey)
    setPrdLoading((prev) => ({ ...prev, [tabKey]: true }))
    try {
      const res = await submitReview(
        (reasonByTabKey) => ({
          ...buildReviewPayload(undefined, reasonByTabKey),
          agentCode: target && target.agentCode,
        }),
        saveAndGeneratePrd,
        prep.reasonByTabKey
      )
      if (res && res.code == '0') {
        message.success(t('demandReview.msg.prdSubmitted'))
        if (onSaved) {
          onSaved()
        } else {
          updateAgent(tabKey, 'prdGenerateStatus', 'GENERATING')
        }
      } else {
        message.error(t('demandReview.msg.prdGenerateFailed'))
      }
    } catch {
      message.error(t('demandReview.msg.prdGenerateFailed'))
    } finally {
      setPrdLoading((prev) => ({ ...prev, [tabKey]: false }))
    }
  }

  // 网关对接下游服务：每种服务需要的字段渲染
  const renderGatewayServiceFields = (tabKey, index, item) => {
    const need = GATEWAY_SERVICE_FIELDS[item.service] || []
    const nodes = []

    // 租户编码：仅 tenant_risk 需要
    if (need.includes('tenantCode')) {
      const tenantOpts =
        item.tenantCode && !tenantOptions.some((o) => o.value === item.tenantCode)
          ? [...tenantOptions, { value: item.tenantCode, label: item.tenantCode }]
          : tenantOptions
      nodes.push(
        <Form.Item
          key="tenantCode"
          label={t('demandReview.field.gatewayTenantCode')}
          required
          style={{ marginBottom: 0 }}
        >
          <Select
            value={item.tenantCode || undefined}
            options={tenantOpts}
            disabled={!editable}
            showSearch
            optionFilterProp="label"
            allowClear
            placeholder={t('demandReview.placeholder.gatewayTenantCode')}
            style={{ width: '100%' }}
            onChange={(val) => {
              updateGatewayDownstream(tabKey, index, 'tenantCode', val)
              // 切换租户后当前行的接入点/子契约需要重新选
              updateGatewayDownstream(tabKey, index, 'accessPoint', undefined)
              updateGatewayDownstream(tabKey, index, 'suggestedSubContracts', [])
              if (val) ensureCpList(val)
            }}
          />
        </Form.Item>
      )
    }

    // 接入点：tenant_risk 走 getCpList({tenant})，hotel 走 getServiceCodeEnum({serviceName})
    if (need.includes('accessPoint')) {
      let baseOpts = []
      let disabled = !editable
      let placeholder = t('demandReview.placeholder.gatewayAccessPoint')
      if (item.service === GATEWAY_SERVICE.RISK_ENGINE) {
        baseOpts = item.tenantCode ? cpListMap[item.tenantCode] || [] : []
        if (!item.tenantCode) {
          disabled = true
          placeholder = t('demandReview.placeholder.gatewayTenantCode')
        }
      } else if (item.service === GATEWAY_SERVICE.HOTEL) {
        baseOpts = serviceCodeMap[GATEWAY_SERVICE.HOTEL] || []
      }
      const opts =
        item.accessPoint && !baseOpts.some((o) => o.value === item.accessPoint)
          ? [...baseOpts, { value: item.accessPoint, label: item.accessPoint }]
          : baseOpts
      nodes.push(
        <Form.Item
          key="accessPoint"
          label={t('demandReview.field.gatewayAccessPoint')}
          required
          style={{ marginBottom: 0 }}
        >
          <Select
            value={item.accessPoint || undefined}
            options={opts}
            disabled={disabled}
            showSearch
            optionFilterProp="label"
            allowClear
            placeholder={placeholder}
            style={{ width: '100%' }}
            onChange={(val) => {
              updateGatewayDownstream(tabKey, index, 'accessPoint', val)
              // 切换接入点时清空当前行的建议适配子契约，避免脏数据
              updateGatewayDownstream(tabKey, index, 'suggestedSubContracts', [])
              if (val) ensureSubContracts(val)
            }}
          />
        </Form.Item>
      )
    }

    // 风控引擎平台 + 租户为金融 时，追加「建议适配子契约」多选
    if (
      item.service === GATEWAY_SERVICE.RISK_ENGINE &&
      item.tenantCode === 'finance'
    ) {
      const scBaseOpts = subContractMap[item.accessPoint] || []
      const selectedSc = Array.isArray(item.suggestedSubContracts)
        ? item.suggestedSubContracts
        : []
      const scOpts = [
        ...scBaseOpts,
        ...selectedSc
          .filter((v) => !scBaseOpts.some((o) => o.value === v))
          .map((v) => ({ value: v, label: v })),
      ]
      nodes.push(
        <Form.Item
          key="suggestedSubContracts"
          label={t('demandReview.field.suggestedSubContracts')}
          style={{ marginBottom: 0 }}
        >
          <Select
            mode="multiple"
            value={selectedSc}
            options={scOpts}
            disabled={!editable || !item.accessPoint}
            showSearch
            optionFilterProp="label"
            placeholder={
              item.accessPoint
                ? t('demandReview.placeholder.selectSubContract')
                : t('demandReview.placeholder.gatewayAccessPoint')
            }
            style={{ width: '100%' }}
            onChange={(val) => {
              updateGatewayDownstream(tabKey, index, 'suggestedSubContracts', val)
              val.forEach((code) => ensureRiskParam(code, item.accessPoint))
            }}
          />
        </Form.Item>
      )
    }

    // 业务名称：infosec / userprofile
    if (need.includes('businessName')) {
      const baseOpts = serviceCodeMap[item.service] || []
      const opts =
        item.businessName && !baseOpts.some((o) => o.value === item.businessName)
          ? [...baseOpts, { value: item.businessName, label: item.businessName }]
          : baseOpts
      nodes.push(
        <Form.Item
          key="businessName"
          label={t('demandReview.field.gatewayBusinessName')}
          required
          style={{ marginBottom: 0 }}
        >
          <Select
            value={item.businessName || undefined}
            options={opts}
            disabled={!editable}
            showSearch
            optionFilterProp="label"
            allowClear
            placeholder={t('demandReview.placeholder.gatewayBusinessName')}
            style={{ width: '100%' }}
            onChange={(val) => updateGatewayDownstream(tabKey, index, 'businessName', val)}
          />
        </Form.Item>
      )
    }

    // 请求编号：risk_label（实时画像标签平台），选项复用 getServiceCodeEnum({serviceName: 'risk_label'})
    if (need.includes('requestNo')) {
      const baseOpts = serviceCodeMap[GATEWAY_SERVICE.RISK_LABEL] || []
      const opts =
        item.requestNo && !baseOpts.some((o) => o.value === item.requestNo)
          ? [...baseOpts, { value: item.requestNo, label: item.requestNo }]
          : baseOpts
      nodes.push(
        <Form.Item
          key="requestNo"
          label={t('demandReview.field.gatewayRequestNo')}
          required
          style={{ marginBottom: 0 }}
        >
          <Select
            value={item.requestNo || undefined}
            options={opts}
            disabled={!editable}
            showSearch
            optionFilterProp="label"
            allowClear
            placeholder={t('demandReview.placeholder.gatewayRequestNo')}
            style={{ width: '100%' }}
            onChange={(val) => updateGatewayDownstream(tabKey, index, 'requestNo', val)}
          />
        </Form.Item>
      )
    }

    return nodes
  }

  const renderGatewayDownstream = (agent, gatewayList) => (
    <div className="sub-section">
      <div className="sub-section-title">
        {t('demandReview.section.gatewayDownstream')}
        <span className="sub-section-desc">{t('demandReview.hint.gatewayDownstream')}</span>
      </div>
      {gatewayList.length === 0 ? (
        <div className="hint-box mb12">{t('demandReview.empty.gatewayDownstream')}</div>
      ) : (
        gatewayList.map((item, idx) => {
          // 接入服务允许多行重复选择，不做去重禁用
          const svcOptions = getGatewayServiceOptions()
          return (
            <div className="gateway-row" key={idx}>
              <Form layout="vertical" className="gateway-row-form">
                <div className="field-row">
                  <Form.Item
                    label={t('demandReview.field.gatewayService')}
                    required
                    style={{ marginBottom: 0 }}
                  >
                    <Select
                      value={item.service || undefined}
                      options={svcOptions}
                      disabled={!editable}
                      placeholder={t('demandReview.placeholder.gatewayService')}
                      style={{ width: '100%' }}
                      onChange={(val) => {
                        updateGatewayDownstream(agent._tabKey, idx, 'service', val)
                        // 选定 service 后预取对应下拉数据源
                        if (val === GATEWAY_SERVICE.HOTEL) ensureServiceCode(GATEWAY_SERVICE.HOTEL)
                        else if (val === GATEWAY_SERVICE.INFOSEC) ensureServiceCode(GATEWAY_SERVICE.INFOSEC)
                        else if (val === GATEWAY_SERVICE.SHENNONG)
                          ensureServiceCode(GATEWAY_SERVICE.SHENNONG)
                        else if (val === GATEWAY_SERVICE.RISK_LABEL)
                          ensureServiceCode(GATEWAY_SERVICE.RISK_LABEL)
                      }}
                    />
                  </Form.Item>
                  {renderGatewayServiceFields(agent._tabKey, idx, item)}
                </div>
              </Form>
              {editable && (
                <Button
                  type="text"
                  danger
                  size="small"
                  icon={<DeleteOutlined />}
                  className="gateway-row-remove"
                  onClick={() => removeGatewayDownstream(agent._tabKey, idx)}
                />
              )}
            </div>
          )
        })
      )}
      {editable && (
        <Button
          type="dashed"
          block
          icon={<PlusOutlined />}
          onClick={() => addGatewayDownstream(agent._tabKey)}
        >
          {t('demandReview.action.addGatewayDownstream')}
        </Button>
      )}
    </div>
  )

  // CP 点接入：多组接入配置渲染（对齐统一网关下游的多组交互，可增删行）
  // 每组 = 接入 CP 点(eventPoint) + 建议适配子契约(suggestedSubContracts)
  const renderAccessConfigs = (agent, accessConfigList) => {
    const baseCpOptions = Array.isArray(eventPointOptions) ? eventPointOptions : []
    return (
      <div className="sub-section">
        <div className="sub-section-title">
          {t('demandReview.section.accessConfigs')}
          <span className="sub-section-desc">{t('demandReview.hint.accessConfigs')}</span>
        </div>
        {accessConfigList.length === 0 ? (
          <div className="hint-box mb12">{t('demandReview.empty.accessConfigs')}</div>
        ) : (
          accessConfigList.map((item, idx) => {
            // 多组之间允许重复选择同一 CP 点，不做去重禁用
            const cpOpts =
              item.eventPoint && !baseCpOptions.some((o) => o.value === item.eventPoint)
                ? [...baseCpOptions, { value: item.eventPoint, label: item.eventPoint }]
                : baseCpOptions
            const selectedSc = Array.isArray(item.suggestedSubContracts)
              ? item.suggestedSubContracts
              : []
            const scBaseOpts = subContractMap[item.eventPoint] || []
            const scOpts = [
              ...scBaseOpts,
              ...selectedSc
                .filter((v) => !scBaseOpts.some((o) => o.value === v))
                .map((v) => ({ value: v, label: v })),
            ]
            return (
              <div className="gateway-row" key={idx}>
                <Form layout="vertical" className="gateway-row-form">
                  <div className="field-row">
                    <Form.Item
                      label={t('demandReview.field.eventPoint')}
                      required
                      style={{ marginBottom: 0 }}
                    >
                      <Select
                        value={item.eventPoint || undefined}
                        options={cpOpts}
                        disabled={!editable}
                        showSearch
                        optionFilterProp="label"
                        placeholder={t('demandReview.placeholder.select')}
                        style={{ width: '100%' }}
                        onChange={(val) => {
                          updateAccessConfig(agent._tabKey, idx, 'eventPoint', val)
                          if (val) ensureSubContracts(val)
                        }}
                      />
                    </Form.Item>
                    <Form.Item
                      label={t('demandReview.field.suggestedSubContracts')}
                      extra={t('demandReview.extra.suggestedSubContracts')}
                      style={{ marginBottom: 0 }}
                    >
                      <Select
                        mode="multiple"
                        value={selectedSc}
                        options={scOpts}
                        disabled={!editable || !item.eventPoint}
                        showSearch
                        optionFilterProp="label"
                        placeholder={
                          item.eventPoint
                            ? t('demandReview.placeholder.selectSubContract')
                            : t('demandReview.placeholder.select')
                        }
                        style={{ width: '100%' }}
                        onChange={(val) => {
                          updateAccessConfig(agent._tabKey, idx, 'suggestedSubContracts', val)
                          val.forEach((code) => ensureRiskParam(code, item.eventPoint))
                        }}
                      />
                    </Form.Item>
                  </div>
                </Form>
                {editable && (
                  <Button
                    type="text"
                    danger
                    size="small"
                    icon={<DeleteOutlined />}
                    className="gateway-row-remove"
                    onClick={() => removeAccessConfig(agent._tabKey, idx)}
                  />
                )}
              </div>
            )
          })
        )}
        {editable && (
          <Button
            type="dashed"
            block
            icon={<PlusOutlined />}
            onClick={() => addAccessConfig(agent._tabKey)}
          >
            {t('demandReview.action.addAccessConfig')}
          </Button>
        )}
      </div>
    )
  }

  const renderConclusionCard = (agent, conclusion) => {
    const ad = conclusion.accessDetail || {}
    const accessConfigList = Array.isArray(conclusion.accessConfigs)
      ? conclusion.accessConfigs
      : []
    const bizTypeOptions = ad.businessType ? [{ value: ad.businessType, label: ad.businessType }] : []
    const brandOptions = ad.brand ? [{ value: ad.brand, label: ad.brand }] : []
    const hasUnifiedGateway = (conclusion.accessMethods || []).includes('UNIFIED_GATEWAY')
    const hasCpPoint = (conclusion.accessMethods || []).includes('CP_POINT')
    const gatewayList = Array.isArray(conclusion.downstreams)
      ? conclusion.downstreams
      : []
    return (
      <div className="conclusion-card">
        <div className="conclusion-card-header">
          <div className="df aic">
            <Tag color="blue">{t('demandReview.label.reviewConclusion')}</Tag>
            {!hasUnifiedGateway && (
              <span style={{ color: '#1677ff', marginLeft: 4 }}>
                {accessConfigList
                  .map((cfg) => cfg.eventPoint)
                  .filter(Boolean)
                  .join(', ')}
              </span>
            )}
          </div>
        </div>

        <div className="sub-section">
          <div className="sub-section-title">{t('demandReview.section.accessDownstream')}</div>
          <Form layout="vertical">
            <div className="field-row">
              <Form.Item
                label={t('demandReview.field.accessMethodsLabel')}
                required
                style={{ marginBottom: 0 }}
              >
                <Checkbox.Group
                  options={getAccessMethodOptions().map((opt) => {
                    const sel = conclusion.accessMethods || []
                    if (opt.value === 'CP_POINT')
                      return { ...opt, disabled: sel.includes('UNIFIED_GATEWAY') }
                    if (opt.value === 'UNIFIED_GATEWAY')
                      return { ...opt, disabled: sel.includes('CP_POINT') }
                    return opt
                  })}
                  value={conclusion.accessMethods || []}
                  disabled={!editable}
                  onChange={(val) => {
                    const prev = conclusion.accessMethods || []
                    const added = val.find((v) => !prev.includes(v))
                    let next = val
                    if (added === 'CP_POINT') next = val.filter((v) => v !== 'UNIFIED_GATEWAY')
                    else if (added === 'UNIFIED_GATEWAY') next = val.filter((v) => v !== 'CP_POINT')
                    updateConclusion(agent._tabKey, 'accessMethods', next)
                    // 取消统一网关时清空网关下游服务配置
                    if (!next.includes('UNIFIED_GATEWAY')) {
                      updateConclusion(agent._tabKey, 'downstreams', [])
                    }
                  }}
                />
              </Form.Item>
            </div>
          </Form>
        </div>

        {hasCpPoint && renderAccessConfigs(agent, accessConfigList)}

        {hasUnifiedGateway && renderGatewayDownstream(agent, gatewayList)}

{/* 第一版不需要展示 */}
        {/* <div className="sub-section">
          <div className="sub-section-title">
            接入详情
            <span className="sub-section-desc">(大模型 PRD 文本解析，产品可修改)</span>
          </div>
          <Form layout="vertical">
            <div className="field-row">
              <Form.Item label="业务类型" required style={{ marginBottom: 0 }}>
                <Select
                  value={ad.businessType || undefined}
                  options={bizTypeOptions}
                  disabled={!editable}
                  placeholder="请选择"
                  style={{ width: '100%' }}
                  onChange={(val) => updateAccessDetail(agent.agentCode, idx, 'businessType', val)}
                />
              </Form.Item>
              <Form.Item label="品牌" required style={{ marginBottom: 0 }}>
                <Select
                  value={ad.brand || undefined}
                  options={brandOptions}
                  disabled={!editable}
                  placeholder="请选择"
                  style={{ width: '100%' }}
                  onChange={(val) => updateAccessDetail(agent.agentCode, idx, 'brand', val)}
                />
              </Form.Item>
              <Form.Item
                label="业务流程"
                required
                extra="可下拉选择，或直接输入自定义值"
                style={{ marginBottom: 0 }}
              >
                <Input
                  value={ad.businessFlow || ''}
                  disabled={!editable}
                  placeholder="请输入"
                  onChange={(e) =>
                    updateAccessDetail(agent.agentCode, idx, 'businessFlow', e.target.value)
                  }
                />
              </Form.Item>
            </div>
          </Form>
        </div> */}
      </div>
    )
  }

  // 修改原因：仅在该 agent 存在人工修改时出现（当前值 ≠ 基线快照，或子组件上抛过 dirty）。
  // 位置在接入点配置 / 网关下游区块下方、仍在当前 agent 的 Tab 内，使原因天然归属该 agent。
  // 刻意挂在 .agent-block 这一层而不是塞进 renderConclusionCard 内部：卡片只在
  // 「是否接入风控 = 是」时渲染，先改接入方式再把它切成「否」会让输入框连同卡片一起消失，
  // 而必填校验仍成立 → 提交被永久阻断，只能刷新页面
  const renderModifyReason = (agent) => {
    // agentCode 为空的 agent 不展示修改原因，校验也跳过（与 validateAgentModifyReasons 同口径）
    if (!agent || !agent.agentCode) return null
    const conclusion =
      agent.conclusion && typeof agent.conclusion === 'object' ? agent.conclusion : {}
    // 只读态不提供输入，仅在后端已存原因时回显一行
    if (!editable) {
      const saved = normalizeModifyReason(conclusion.modifyReason)
      if (!saved) return null
      return <div className="mt16">{t('demandReview.label.modifyReason', [saved])}</div>
    }
    const changed = hasAgentManualChange(baselineRef.current, agent, fieldsDirtyTabKeys)
    if (!changed) return null
    return (
      <div className="sub-section mt16">
        <div className="sub-section-title">
          <span style={{ color: '#ff4d4f', marginRight: 4 }}>*</span>
          {t('demandReview.field.modifyReason')}
          <span className="sub-section-desc">{t('demandReview.hint.modifyReason')}</span>
        </div>
        <TextArea
          rows={3}
          maxLength={REASON_MAX_LEN}
          showCount
          value={modifyReasonMap[agent._tabKey] || ''}
          placeholder={t('demandReview.placeholder.modifyReason', [REASON_MAX_LEN])}
          onChange={(e) => handleModifyReasonChange(agent._tabKey, e.target.value)}
        />
        {/* 错误色与间距沿用本文件既有的内联写法，不新造原子类（.ctc.css 为自动生成文件） */}
        {reasonErrorKeys.has(agent._tabKey) && (
          <div style={{ color: '#ff4d4f', marginTop: 8 }}>
            {t('demandReview.validate.modifyReasonRequired')}
          </div>
        )}
      </div>
    )
  }

  const renderAccessPlan = (agent) => {
    if (!agent) return null
    const accessed = agent.accessRiskControl === true
    const conclusion =
      agent.conclusion && typeof agent.conclusion === 'object' ? agent.conclusion : {}
    const count = accessed ? 1 : 0
    return (
      <div>
        <div className="conclusion-section-header">
          <div>
            <div className="section-title">{t('demandReview.section.accessPlan')}</div>
            <div className="section-desc">{t('demandReview.desc.accessPlan', [count])}</div>
          </div>
        </div>

        <div className="agent-block">
          <div className="agent-block-header">
            <div className="df aic">
              <span>🤖</span>
              <span className="agent-name ml4">{agent.agentName || agent.agentCode}</span>
              {accessed && (
                <span className="conclusion-count">
                  {t('demandReview.label.conclusionCount', [count])}
                </span>
              )}
            </div>
            <div className="df aic">
              <span className="mr8">{t('demandReview.field.accessRiskControl')}</span>
              {editable ? (
                <Select
                  value={agent.accessRiskControl}
                  onChange={(val) => updateAgent(agent._tabKey, 'accessRiskControl', val)}
                  style={{ width: 80 }}
                  options={[
                    { value: true, label: t('demandReview.label.yes') },
                    { value: false, label: t('demandReview.label.no') },
                  ]}
                />
              ) : (
                <Tag color={accessed ? 'blue' : 'default'}>
                  {accessed ? t('demandReview.label.yes') : t('demandReview.label.no')}
                </Tag>
              )}
            </div>
          </div>

          {accessed ? (
            renderConclusionCard(agent, conclusion)
          ) : (
            <Form.Item label={t('demandReview.field.noAccessReason')} style={{ marginBottom: 0 }}>
              {editable ? (
                <TextArea
                  rows={3}
                  value={agent.noAccessReason || ''}
                  onChange={(e) => updateAgent(agent._tabKey, 'noAccessReason', e.target.value)}
                  placeholder={t('demandReview.placeholder.noAccessReason')}
                />
              ) : (
                <div style={{ padding: '8px 12px', background: '#fafafa', borderRadius: 4 }}>
                  {agent.noAccessReason || '-'}
                </div>
              )}
            </Form.Item>
          )}

          {renderModifyReason(agent)}
        </div>
      </div>
    )
  }

  // 根据接入方式聚合当前 Agent 选中的子契约 + 对应接入点：
  // 统一网关：来自 conclusion.downstreams[i]（accessPoint × suggestedSubContracts）
  // CP 点：来自 conclusion.accessConfigs[i]（eventPoint × suggestedSubContracts）
  // 实现已提取为 helpers 的纯函数，本文件直接 import 同名函数使用

  const renderSubContractComplaint = (agent) => {
    const c = agent.conclusion || {}
    const methods = Array.isArray(c.accessMethods) ? c.accessMethods : []
    const isGateway = methods.includes('UNIFIED_GATEWAY')
    // 头部 CP 显示：网关模式下把所有下游接入点去重展示；CP 模式下沿用外层 eventPoint
    const cpText = isGateway
      ? Array.from(
          new Set(
            (Array.isArray(c.downstreams) ? c.downstreams : [])
              .map((d) => d.accessPoint)
              .filter(Boolean)
          )
        ).join(', ')
      : Array.from(
          new Set(
            (Array.isArray(c.accessConfigs) ? c.accessConfigs : [])
              .map((cfg) => cfg.eventPoint)
              .filter(Boolean)
          )
        ).join(', ')
    const details = Array.isArray(c.subContracts) ? c.subContracts : []
    const blocks = collectSelectedSubContracts(c).map((p) => ({
      ...p,
      detail: details.find((s) => s.subContractCode === p.code),
    }))
    const complaints = Array.isArray(agent.complaintHandling) ? agent.complaintHandling : []
    // 按当前选中的接入点逐个展示客诉处理：能匹配到后端 complaintHandling 就用其数据，否则补占位
    const complaintByEp = new Map()
    complaints.forEach((it) => {
      if (it && it.eventPoint && !complaintByEp.has(it.eventPoint)) complaintByEp.set(it.eventPoint, it)
    })
    const complaintEventPoints = Array.from(
      new Set(
        (isGateway
          ? (Array.isArray(c.downstreams) ? c.downstreams : []).map((d) => d.accessPoint)
          : (Array.isArray(c.accessConfigs) ? c.accessConfigs : []).map((cfg) => cfg.eventPoint)
        ).filter(Boolean)
      )
    )
    const complaintRows = complaintEventPoints.map(
      (ep) => complaintByEp.get(ep) || { eventPoint: ep, needAdjust: false }
    )
    // 统一网关模式下：仅在下游存在 finance 租户时展示「客诉处理」与「客诉接收人」
    const showComplaint = shouldShowComplaintHandling(agent)
    return (
      <div className="agent-block">
        <div className="df aic mb16">
          <span>🤖</span>
          <span className="agent-name ml4">{agent.agentName || agent.agentCode}</span>
          {cpText && <span className="conclusion-count">CP: {cpText}</span>}
        </div>

        {blocks.length === 0 ? (
          <div className="hint-box mb16">{t('demandReview.hint.selectSubContractFirst')}</div>
        ) : (
          // key 带上 agent 维度：表格行数据是 useState 初始值、挂载后不随 props 同步，
          // 否则两个 agent 勾中同一子契约 code 时切 Tab 会复用上一个 agent 的实例
          blocks.map((blk) => {
            // dirty 集合 / 快照仓 / api 仓的键用 `::` 分隔，与上面 `-` 分隔的渲染 key 刻意分开
            const subContractKey = buildSubContractKey(agent._tabKey, blk.code)
            return (
              <SubContractTabs
                key={`${agent._tabKey}-${blk.code}`}
                tabKey={agent._tabKey}
                subContractCode={blk.code}
                eventPoint={blk.eventPoint}
                fields={blk.detail && Array.isArray(blk.detail.fields) ? blk.detail.fields : []}
                editable={editable}
                validatorList={validatorList}
                onPublish={handlePublishContract}
                agentName={agent.agentName || agent.agentCode}
                subContract={blk.detail}
                // 跨 agent 切回时的人工值：实例已卸载，值由卸载前的 onSnapshot 存在快照仓里
                initialSnapshot={subContractConfigRef.current.get(subContractKey)}
                onConfigDirty={markSubContractDirty}
                onFieldsDirty={(changed) => markFieldsDirty(agent._tabKey, blk.code, changed)}
                onSnapshot={writeSnapshot}
                registerApi={registerSubContractTabsApi}
              />
            )
          })
        )}

        {showComplaint && (
          <>
            <div className="inner-card mb16">
              <div className="fw500 mb12">{t('demandReview.section.complaintHandling')}</div>
              {complaintRows.length > 0 ? (
                complaintRows.map((item, idx) => (
                  <div className="complaint-row" key={item.eventPoint || idx}>
                    <Tag color="blue">{item.eventPoint || '-'}</Tag>
                    <div>
                      <div className="complaint-field-label">
                        <span style={{ color: '#ff4d4f', marginRight: 4 }}>*</span>
                        {t('demandReview.field.needAdjustScript')}
                      </div>
                      <Select
                        value={item.needAdjust === true}
                        disabled
                        style={{ width: 200 }}
                        options={[
                          { value: true, label: t('demandReview.label.yes') },
                          { value: false, label: t('demandReview.label.no') },
                        ]}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <div style={{ color: '#999' }}>{t('demandReview.empty.complaintHandling')}</div>
              )}
            </div>

            <div className="inner-card">
              <div className="complaint-field-label">
                <span style={{ color: '#ff4d4f', marginRight: 4 }}>*</span>
                {t('demandReview.field.complaintReceiver')}
              </div>
              <Select
                value={agent.complaintReceiver || undefined}
                disabled={!editable}
                placeholder={t('demandReview.placeholder.choose')}
                style={{ width: 200 }}
                options={getComplaintReceiverOptions()}
                onChange={(val) => updateAgent(agent._tabKey, 'complaintReceiver', val)}
              />
              <div className="field-hint" style={{ marginTop: 8 }}>
                {t('demandReview.hint.complaintReceiver')}
              </div>
            </div>
          </>
        )}
      </div>
    )
  }

  // 解决方案字段的控件分发（父字段与补充字段共用同一套控件）
  const buildSolutionControl = (type, options, disabled) => {
    switch (type) {
      case 'select':
        return (
          <Select
            options={options}
            placeholder={t('demandReview.placeholder.select')}
            allowClear
            disabled={disabled}
          />
        )
      case 'multiSelect':
        return (
          <Select
            mode="multiple"
            options={options}
            placeholder={t('demandReview.placeholder.select')}
            allowClear
            disabled={disabled}
          />
        )
      case 'date':
        return <DatePicker style={{ width: '100%' }} disabled={disabled} />
      case 'dateTime':
        return <DatePicker showTime style={{ width: '100%' }} disabled={disabled} />
      case 'number':
        return <InputNumber style={{ width: '100%' }} disabled={disabled} />
      case 'textarea':
        return (
          <Input.TextArea
            rows={3}
            placeholder={t('demandReview.placeholder.input')}
            disabled={disabled}
          />
        )
      default:
        return <Input placeholder={t('demandReview.placeholder.input')} disabled={disabled} />
    }
  }

  // 联动补充区（Form.Item 受控）：随父字段值实时重算显隐，仅渲染一层
  const renderSupplements = (parentField, prefix, disabled) => {
    if (!shouldRenderSupplements(parentField)) return null
    const parentName = `${prefix}_${parentField.fieldName}`
    return (
      <Form.Item noStyle shouldUpdate={(prev, cur) => prev[parentName] !== cur[parentName]}>
        {({ getFieldValue }) => {
          const parentValue = getFieldValue(parentName)
          return getSupplementList(parentField).map((sup) => {
            const visible = isSupplementVisible(parentValue, sup)
            // 隐藏项不渲染 Form.Item（不参与校验），preserve=false 使其表单值随卸载清空
            if (!visible) return null
            const name = getSupplementFormName(prefix, parentField.fieldName, sup.fieldName)
            const type = mapInteractionType(sup)
            const label = getSupplementLabel(sup, isEnUS)
            const options = getSupplementOptions(sup, isEnUS)
            const rules = getSupplementRules(sup, visible, t('demandReview.validate.required', [label]))
            return (
              <Form.Item
                key={name}
                name={name}
                label={label}
                rules={rules}
                preserve={false}
                style={{ marginBottom: 12 }}>
                {buildSolutionControl(type, options, disabled)}
              </Form.Item>
            )
          })
        }}
      </Form.Item>
    )
  }

  const renderSolutionField = (field) => {
    const type = mapInteractionType(field)
    const label = getFieldLabel(field, isEnUS)
    const name = `sol_${field.fieldName}`
    const options = getFieldOptions(field, isEnUS)
    const disabled = !editable
    return (
      <>
        <Form.Item name={name} label={label} style={{ marginBottom: 12 }}>
          {buildSolutionControl(type, options, disabled)}
        </Form.Item>
        {renderSupplements(field, 'sol', disabled)}
      </>
    )
  }

  // 其它需要确认的字段：受控渲染，值直接来自 agent.otherConfirmationFields
  const renderExtraFieldControl = (agent, field) => {
    const type = mapInteractionType(field)
    const options = getFieldOptions(field, isEnUS)
    const disabled = !editable
    const value = field.fieldValue
    const onChange = (v) => updateExtraFieldValue(agent._tabKey, field.fieldName, v)
    switch (type) {
      case 'select':
        return (
          <Select
            value={value === '' || value === null || value === undefined ? undefined : value}
            options={options}
            placeholder={t('demandReview.placeholder.select')}
            allowClear
            disabled={disabled}
            onChange={(v) => onChange(v)}
          />
        )
      case 'multiSelect':
        return (
          <Select
            mode="multiple"
            value={Array.isArray(value) ? value : value ? [value] : []}
            options={options}
            placeholder={t('demandReview.placeholder.select')}
            allowClear
            disabled={disabled}
            onChange={(v) => onChange(v)}
          />
        )
      case 'date':
      case 'dateTime': {
        const d = value ? dayjs(value) : null
        return (
          <DatePicker
            showTime={type === 'dateTime'}
            style={{ width: '100%' }}
            value={d && d.isValid() ? d : null}
            disabled={disabled}
            onChange={(v) => onChange(v ? v.format('YYYY-MM-DD HH:mm:ss') : undefined)}
          />
        )
      }
      case 'number':
        return (
          <InputNumber
            style={{ width: '100%' }}
            value={value === '' || value === null ? undefined : value}
            disabled={disabled}
            onChange={(v) => onChange(v)}
          />
        )
      case 'textarea': {
        // fieldValue 为数组时，数组每一项渲染一个 textarea
        if (Array.isArray(value)) {
          const list = value.length > 0 ? value : ['']
          return (
            <div className="extra-textarea-list">
              {list.map((item, i) => (
                <Input.TextArea
                  key={i}
                  rows={3}
                  value={toExtraEditText(item)}
                  placeholder={t('demandReview.placeholder.input')}
                  disabled={disabled}
                  onChange={(e) => {
                    const next = list.slice()
                    next[i] = e.target.value
                    onChange(next)
                  }}
                />
              ))}
            </div>
          )
        }
        return (
          <Input.TextArea
            rows={3}
            value={toExtraEditText(value)}
            placeholder={t('demandReview.placeholder.input')}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value)}
          />
        )
      }
      default:
        return (
          <Input
            value={toExtraEditText(value)}
            placeholder={t('demandReview.placeholder.input')}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value)}
          />
        )
    }
  }

  // 补充字段受控控件：按归一化类型分发，值/回写直接走 supplementFields[].fieldValue
  const renderSupplementControl = (type, options, value, disabled, onChange) => {
    switch (type) {
      case 'select':
        return (
          <Select
            value={value === '' || value === null || value === undefined ? undefined : value}
            options={options}
            placeholder={t('demandReview.placeholder.select')}
            allowClear
            disabled={disabled}
            onChange={(v) => onChange(v)}
          />
        )
      case 'multiSelect':
        return (
          <Select
            mode="multiple"
            value={Array.isArray(value) ? value : value ? [value] : []}
            options={options}
            placeholder={t('demandReview.placeholder.select')}
            allowClear
            disabled={disabled}
            onChange={(v) => onChange(v)}
          />
        )
      case 'date':
      case 'dateTime': {
        const d = value ? dayjs(value) : null
        return (
          <DatePicker
            showTime={type === 'dateTime'}
            style={{ width: '100%' }}
            value={d && d.isValid() ? d : null}
            disabled={disabled}
            onChange={(v) => onChange(v ? v.format('YYYY-MM-DD HH:mm:ss') : undefined)}
          />
        )
      }
      case 'number':
        return (
          <InputNumber
            style={{ width: '100%' }}
            value={value === '' || value === null ? undefined : value}
            disabled={disabled}
            onChange={(v) => onChange(v)}
          />
        )
      case 'textarea':
        return (
          <Input.TextArea
            rows={3}
            value={toExtraEditText(value)}
            placeholder={t('demandReview.placeholder.input')}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value)}
          />
        )
      default:
        return (
          <Input
            value={toExtraEditText(value)}
            placeholder={t('demandReview.placeholder.input')}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value)}
          />
        )
    }
  }

  // 手动受控入口的补充区：显隐读父字段当前 fieldValue，仅渲染可见项（隐藏项不参与提交阻塞）
  const renderSupplementsControlled = (agent, parentField) => {
    if (!shouldRenderSupplements(parentField)) return null
    const parentValue = parentField.fieldValue
    const disabled = !editable
    return getSupplementList(parentField)
      .filter((sup) => isSupplementVisible(parentValue, sup))
      .map((sup) => {
        const type = mapInteractionType(sup)
        const options = getSupplementOptions(sup, isEnUS)
        return (
          <Form.Item
            key={sup.fieldName}
            label={getSupplementLabel(sup, isEnUS)}
            style={{ marginBottom: 12 }}
          >
            {renderSupplementControl(type, options, sup.fieldValue, disabled, (v) =>
              updateSupplementValue(agent._tabKey, parentField.fieldName, sup.fieldName, v)
            )}
          </Form.Item>
        )
      })
  }

  const renderExtraFieldsCard = (agent) => {
    const fields = Array.isArray(agent.otherConfirmationFields)
      ? agent.otherConfirmationFields
      : []
    if (fields.length === 0) return null
    return (
      <Card title={t('demandReview.section.extraFields')} className="mt16">
        <div className="section-desc mb16">{t('demandReview.desc.extraFields')}</div>
        <Form layout="vertical">
          <Row gutter={16}>
            {fields.map((f, idx) => (
              <Col span={12} key={f.fieldName || idx}>
                <Form.Item label={getFieldLabel(f, isEnUS)} style={{ marginBottom: 12 }}>
                  {renderExtraFieldControl(agent, f)}
                </Form.Item>
                {renderSupplementsControlled(agent, f)}
              </Col>
            ))}
          </Row>
        </Form>
      </Card>
    )
  }

  // 汇总所有子契约「已编辑过的接入备注」，按字段路径归集（供新增子契约时同路径带入）
  // 优先级从低到高：接口拉取(riskParamMap) < 后端已存(riskParams) < 本地编辑(riskParamFields)
  const buildRemarkByPath = () => {
    const map = {}
    const apply = (fieldsArr) => {
      flattenFields(fieldsArr, []).forEach((f) => {
        if (f && f.path && typeof f.accessRemark === 'string' && f.accessRemark.trim() !== '') {
          map[f.path] = f.accessRemark
        }
      })
    }
    Object.values(riskParamMap).forEach((p) => p && apply(p.fields))
    const existingList =
      detail.review && Array.isArray(detail.review.riskParams) ? detail.review.riskParams : []
    existingList.forEach((p) => apply(p.fields))
    Object.values(riskParamFields).forEach((fields) => apply(fields))
    return map
  }

  const renderRiskParams = (agent) => {
    const c = (agent && agent.conclusion) || {}
    const picks = collectSelectedSubContracts(c)
    const remarkByPath = buildRemarkByPath()
    const originalCodes = new Set(
      detail.review && Array.isArray(detail.review.riskParams)
        ? detail.review.riskParams.map((rp) => rp.subContractCode)
        : []
    )
    return (
      <div>
        <div className="section-desc mb16">{t('demandReview.desc.riskParams')}</div>
        {picks.length === 0 ? (
          <div style={{ color: '#999' }}>{t('demandReview.hint.selectSubContractForAccess')}</div>
        ) : (
          // key 带上 agent 维度：RiskParamTable 的 rows/timing 是 useState 初始值、挂载后不随 props 同步
          picks.map((pick) => {
            const existing =
              detail.review && Array.isArray(detail.review.riskParams)
                ? detail.review.riskParams.find((rp) => rp.subContractCode === pick.code)
                : null
            const data = existing || riskParamMap[pick.code]
            if (!data) {
              return (
                <div className="hint-box mb16" key={`${agent._tabKey}-${pick.code}`}>
                  {t('demandReview.label.paramTableLoading', [pick.code])}
                </div>
              )
            }
            return (
              <RiskParamTable
                key={`${agent._tabKey}-${pick.code}`}
                param={data}
                agentName={agent.agentName || agent.agentCode}
                editable={editable}
                onTimingChange={handleRiskParamTimingChange}
                // 包一层带上 agent 维度：字段值仍按子契约 code 存，dirty 归到当前 agent
                onFieldsChange={(code, fields) =>
                  handleRiskParamFieldsChange(agent._tabKey, code, fields)
                }
                fullFields={riskParamMap[pick.code] ? riskParamMap[pick.code].fields : undefined}
                sharedRemarks={remarkByPath}
                carryRemark={!originalCodes.has(pick.code)}
              />
            )
          })
        )}
      </div>
    )
  }

  const openPrdModal = (agent) => {
    setPrdModal({ open: true, tabKey: agent._tabKey, url: agent.prdLarkDocUrl || '' })
  }

  const handlePrdModalOk = () => {
    updateAgent(prdModal.tabKey, 'prdLarkDocUrl', prdModal.url)
    setPrdModal({ open: false, tabKey: '', url: '' })
  }

  const renderPrd = (agent) => {
    // 逐个 agent 判定：详情 review.agents[i].agentCode 非空则生成 PRD，为空则人工填写飞书文档链接。
    // 「其他」类型的 DEFAULT_AGENT 是前端占位，agentCode 恒为 'DEFAULT'，没有真实 agent，仍走填链接
    const needManualPrdUrl = (detail && detail.jobType === 'OTHER') || !agent.agentCode
    const prd = mapPrdGenerateStatus(agent.prdGenerateStatus)
    const generating = prd.status === 'generating'
    const internalPrdUrl = String(agent.internalPrdLarkDocUrl || '').trim()
    const btnText =
      prd.status === 'success' || prd.status === 'failed'
        ? t('demandReview.action.regeneratePrd')
        : t('demandReview.action.generatePrd')
    return (
      <div>
        <div className="section-desc mb16">{t('demandReview.desc.prdPerAgent')}</div>
        {generating && <Alert type="warning" showIcon className="mb16" message={prd.message} />}
        {prd.status === 'failed' && (
          <Alert type="error" showIcon className="mb16" message={prd.message} />
        )}
        <div className="inner-card">
          <div className="df aic jcsb">
            <div className="df aic">
              <span className="mr8">📄</span>
              <span className="fw500">{t('demandReview.label.prdLarkDoc')}</span>
            </div>
            {editable && (
              <Space>
                <Button loading={saving} onClick={handleSaveReview}>
                  {t('demandReview.action.save')}
                </Button>
                {needManualPrdUrl ? (
                  <Button type="primary" onClick={() => openPrdModal(agent)}>
                    {t('demandReview.action.fillPrdUrl')}
                  </Button>
                ) : (
                  <Button
                    type="primary"
                    loading={prdLoading[agent._tabKey] || generating}
                    disabled={generating}
                    onClick={() => handleGeneratePrd(agent._tabKey)}>
                    {generating ? t('demandReview.status.generating') : btnText}
                  </Button>
                )}
              </Space>
            )}
          </div>
          <div className="field-hint" style={{ marginTop: 8 }}>
            {t('demandReview.desc.prdGenerateCondition')}
          </div>
          <div style={{ marginTop: 8 }}>
            {agent.prdLarkDocUrl ? (
              <a href={agent.prdLarkDocUrl} target="_blank" rel="noopener noreferrer">
                <LinkOutlined /> {t('demandReview.action.openPrdDoc')}
              </a>
            ) : (
              <span style={{ color: '#999' }}>
                {prd.status === 'success'
                  ? t('demandReview.prd.generated')
                  : t('demandReview.prd.notGenerated')}
              </span>
            )}
          </div>
        </div>
        {/* 风控内部产品 PRD：Agent 额外输出的第二份方案，单独成块。
            只在后端下发了链接时出现（空则整块不渲染，不给「尚未生成」占位）——按需求口径，
            只有 Agent 返回两份产品方案才额外展示；人工填链接的场景不预留该入口，
            而那种场景下本字段恒为空，天然不渲染，无需再判 needManualPrdUrl。
            两份 PRD 共用一个 prdGenerateStatus，故不另给生成 / 填写按钮。
            本阶段面板只对审批员-产品渲染（见 demand-review/index.jsx），无需再判角色 */}
        {internalPrdUrl && (
          <div className="inner-card" style={{ marginTop: 16 }}>
            <div className="df aic">
              <span className="mr8">🔒</span>
              <span className="fw500">{t('demandReview.label.internalPrdLarkDoc')}</span>
              <Tag color="orange" style={{ marginLeft: 8 }}>
                {t('demandReview.label.internalPrdTag')}
              </Tag>
            </div>
            <div className="field-hint" style={{ marginTop: 8 }}>
              {t('demandReview.desc.internalPrd')}
            </div>
            <div style={{ marginTop: 8 }}>
              <a href={internalPrdUrl} target="_blank" rel="noopener noreferrer">
                <LinkOutlined /> {t('demandReview.action.openInternalPrdDoc')}
              </a>
            </div>
          </div>
        )}
      </div>
    )
  }

  const activeAgent = agents.find((a) => a._tabKey === activeTab)
  const accessed = activeAgent && activeAgent.accessRiskControl === true
  // 评审方案生成状态按 agent 各自的 reviewGenerateStatus 汇总：任一生成中即整体生成中
  const reviewSummary = summarizeReviewGenerate(agents)
  const reviewGenerating = reviewSummary.generating.length > 0

  return (
    <div className="review-panel">
      <Card
        title={t('demandReview.section.reviewPlan')}
        extra={
          <div className="df aic">
            <span style={{ fontSize: 12, color: '#999', marginRight: 12 }}>
              {t('demandReview.desc.reviewTabs')}
            </span>
            {editable && (
              <Button
                size="middle"
                loading={regenerating || reviewGenerating}
                disabled={reviewGenerating}
                onClick={handleRegenerate}>
                {reviewGenerating
                  ? t('demandReview.status.reviewing')
                  : t('demandReview.action.regenerateReview')}
              </Button>
            )}
          </div>
        }
      >
        {isReadOnly && isBusinessUser && (
          <Alert
            type="info"
            showIcon
            message={t('demandReview.alert.reviewInProgress')}
            className="mb16"
          />
        )}
        {reviewGenerating && (
          <Alert
            type="warning"
            showIcon
            message={t('demandReview.review.generatingTip', [reviewSummary.generating.join('、')])}
            className="mb16"
          />
        )}
        {/* 每个失败的 agent 单独一行，带该 agent 的「重新评审」；生成中时不允许再发起 */}

        {agents
          .filter((a) => {
            return a.reviewGenerateStatus === 'FAILED'
          })
          .map((agent) => (
            <Alert
              key={agent._tabKey}
              type="error"
              showIcon
              className="mb16"
              message={t('demandReview.review.failedTip', [agent.agentName || agent.agentCode])}
              action={
                editable && (
                  <Button
                    size="small"
                    loading={!!agentRetrying[agent._tabKey]}
                    disabled={reviewGenerating || !!agentRetrying[agent._tabKey]}
                    onClick={() => handleRetryAgentReview(agent)}>
                    {t('demandReview.action.regenerateReview')}
                  </Button>
                )
              }
            />
          ))}
        {reviewSummary.partial.length > 0 && (
          <Alert
            type="warning"
            showIcon
            message={t('demandReview.review.partialTip', [reviewSummary.partial.join('、')])}
            className="mb16"
          />
        )}

        <div className="agent-tabs">
          {agents.map((agent) => {
            const active = agent._tabKey === activeTab
            const acc = agent.accessRiskControl === true
            // 每个 agent 各自的评审生成状态；缺失时不展示
            const genTag = mapReviewGenerateTag(agent.reviewGenerateStatus)
            return (
              <div
                key={agent._tabKey}
                className={active ? 'agent-tab active' : 'agent-tab'}
                onClick={() => setActiveTab(agent._tabKey)}
              >
                <span>🤖</span>
                <span>{agent.agentName || agent.agentCode}</span>
                {genTag && <Tag color={genTag.color}>{genTag.label}</Tag>}
                <Tag color={acc ? 'blue' : 'default'} style={{ marginRight: 0 }}>
                  {acc ? t('demandReview.label.accessed') : t('demandReview.label.notAccessed')}
                </Tag>
              </div>
            )
          })}
        </div>

        {renderAccessPlan(activeAgent)}
      </Card>

      {activeAgent && accessed && (
        <>
          <Card title={t('demandReview.section.subContractComplaint')} className="mt16">
            {renderSubContractComplaint(activeAgent)}
          </Card>
          {renderExtraFieldsCard(activeAgent)}
          <Card title={t('demandReview.section.riskParams')} className="mt16">
            {renderRiskParams(activeAgent)}
          </Card>
          <Card title={t('demandReview.section.prdGenerate')} className="mt16">
            {renderPrd(activeAgent)}
          </Card>
        </>
      )}

      {/* {editable && (
        <div className="mt16 df jcfe">
          <Button type="primary" loading={saving} onClick={handleSave}>
            保存
          </Button>
        </div>
      )} */}

      <Modal
        title={t('demandReview.modal.prdUrlTitle')}
        open={prdModal.open}
        onOk={handlePrdModalOk}
        onCancel={() => setPrdModal({ open: false, tabKey: '', url: '' })}
        destroyOnClose>
        <Input
          placeholder={t('demandReview.placeholder.larkDocUrl')}
          value={prdModal.url}
          onChange={(e) => setPrdModal((prev) => ({ ...prev, url: e.target.value }))}
        />
      </Modal>
    </div>
  )
}

export default ReviewPanel
