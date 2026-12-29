import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Button, Skeleton, Tabs } from 'antd'
import {
  DIRTY_ON_VISIT_SUB_TABS,
  MODULE_KEY,
  OUTGOING_FIELDS_FIELD,
  SUB_CONTRACT_FIELD,
  SUB_TAB_KEY,
} from '@/views/demand-review/constants'
import { buildSubContractKey, isAgentGenerated } from '@/views/demand-review/helpers'
import { getSceneDetail } from '@/services/nse-contract'
import { t } from '@/views/demand-review/locale'
import SubContractCheckTable from '@/views/demand-review/components/ReviewPanel/SubContractCheckTable'
import SceneFieldTable from '@/views/demand-review/components/SceneFieldTable'
import ConsistencyConfigTab from './ConsistencyConfigTab'
import UnauthorizedConfigTab from './UnauthorizedConfigTab'
import './index.scss'

const UN_FIELD = SUB_CONTRACT_FIELD.UNAUTHORIZED_CONDITION
const DC_FIELD = SUB_CONTRACT_FIELD.DECISION_CONSISTENCY_CONFIGS
const OUT_FIELD = OUTGOING_FIELDS_FIELD

function hasRows(value) {
  return Array.isArray(value) && value.length > 0
}

/**
 * NSE 存量配置的进程内缓存：键为 configNo，值为**请求 Promise**（而非结果）
 *
 * 数据源是 `openApi/bizContract/detail/{configNo}`（services/nse-contract 的 getSceneDetail），
 * 与 ReviewPanel 的 ensureRiskParam 同一个接口 —— 那边取 requestFieldList 做子契约字段表，
 * 这里取 unauthorizedCondition / decisionConsistencyConfigs 做配置兜底，各取所需。
 *
 * 缓存 Promise 而不是结果，是为了让同一子契约在多处并发挂载时只打一次后端：
 * 切 agent 会卸载并重建 SubContractTabs，同一个 configNo 可能被反复挂载。
 * 这份兜底只用于计算配置的「初值」，页面生命周期内不要求实时性，故不设失效时间。
 * 请求失败收敛为 null，由调用方落到空兜底，不让一次 NSE 抖动卡住整个子契约面板。
 */
const nseStockCache = new Map()

function loadNseStock(configNo) {
  if (nseStockCache.has(configNo)) return nseStockCache.get(configNo)
  const task = getSceneDetail(configNo)
    .then((res) => (res && res.code == '0' && res.body ? res.body : null))
    .catch(() => null)
  nseStockCache.set(configNo, task)
  return task
}

// focusSubTab 的入参白名单：只认这三个标识，其余一律忽略，
// 免得编排层传错值把 Tabs 切到一个不存在的 key（Antd 会渲染成空白面板）
const SUB_TAB_KEYS = [
  SUB_TAB_KEY.CHECK,
  SUB_TAB_KEY.OUTGOING,
  SUB_TAB_KEY.UNAUTHORIZED,
  SUB_TAB_KEY.CONSISTENCY,
]

// 每次返回新对象：ModuleSnapshot 会被写进 ReviewPanel 的快照仓长期持有，共享同一个常量会串值
function emptyModule() {
  return { mounted: false, value: [], valid: undefined, errors: [] }
}

/**
 * 子契约三 tab 容器
 *
 * 顺序固定为「子契约校验更新 → 越权配置更新 → 决策一致率配置更新」，默认选中第一个（R1.6）。
 * 标识名用 activeSubTab / subTabKey，与 agent 维度的 tabKey / _tabKey / activeTab 严格分池（R1.5）。
 *
 * —— 透传给第一个 tab 的 8 个 props（R1.3，原样不加工）——
 * @param {string}   props.tabKey          agent 的 _tabKey
 * @param {string}   props.subContractCode
 * @param {string}   props.eventPoint
 * @param {Array}    props.fields
 * @param {boolean}  props.editable
 * @param {Array}    props.validatorList
 * @param {Function} props.onPublish

 *
 * —— 两个配置 tab 需要的 ——
 * @param {string}   props.agentName       写进快照、供错误提示定位
 * @param {object}   props.subContract     存量配置与 AgentGeneratedFlag 的来源（只读）
 * @param {object}   props.initialSnapshot SubContractConfigSnapshot，跨 agent 切回时的人工值
 * @param {Function} props.onConfigDirty   (subContractKey) => void，子契约级 dirty 集合
 * @param {Function} props.onSnapshot      (subContractKey, snapshot) => void，卸载前保值
 * @param {Function} props.registerApi     (subContractKey, api | null) => void
 */
function SubContractTabs(props) {
  const {
    tabKey,
    subContractCode,
    eventPoint,
    fields,
    editable,
    validatorList,
    onPublish,
    agentName,
    subContract,
    initialSnapshot,
    onConfigDirty,
    onFieldsDirty,
    onSnapshot,
    registerApi,
  } = props

  // dirty 集合、快照仓、api 仓三者的统一键，不自己拼串（R6.5 / R7.1）
  const subContractKey = buildSubContractKey(tabKey, subContractCode)
  const [activeSubTab, setActiveSubTab] = useState(SUB_TAB_KEY.CHECK)

  // 两个子 tab 的 api（各自只有 snapshot / validateAndCollect，单参 registerApi 注册）。
  // 面板是懒挂载的：没点开过的配置 tab 这里恒为 null
  const unauthorizedApiRef = useRef(null)
  const consistencyApiRef = useRef(null)
  // 入参表的 api（collectFields / confirmAll）。「批量确认并发布」在本层渲染，
  // 需要跨 tab 取入参字段行，故它也要注册 api
  const checkApiRef = useRef(null)
  // 出参表的 api（snapshot / validateAndCollect / collectFields），与另两个配置 tab 同形
  const outgoingApiRef = useRef(null)
  const [publishing, setPublishing] = useState(false)

  // 挂载时只注册一次 api，闭包里不能读渲染期的 props，于是每次渲染回写一份最新值
  // （写法对齐 ReviewPanel 既有的 forwardSaveFnRef / draftPatchFnRef）
  const latestRef = useRef(null)
  latestRef.current = { agentName, subContractCode }
  // 回填来源只在挂载时取一次，与两个子 tab 对 initialSnapshot 的处理保持一致
  const initialSnapshotRef = useRef(initialSnapshot)

  // —— Agent 未下发配置时，用 NSE 业务场景契约详情的存量值兜底 ——
  //
  // 判定只看「该模块有没有可用初值」，按模块独立算：两项缺其一就得请求，
  // 但只把缺的那项替换掉，Agent 已下发的那项绝不覆盖。
  // 人工快照（切回 agent 时的未保存值）优先级最高，已有快照的模块不参与兜底判定，
  // 免得为一个马上会被快照覆盖掉的值去等一次网络请求。
  // 只在挂载时算一次（useRef），与两个子 tab 的 useMemo(..., []) 回填时机对齐：
  // 子 tab 的初值在它自己挂载那一刻就定死了，容器这边再跟着 props 变只会造成两边不一致。
  const needStockRef = useRef(null)
  if (needStockRef.current === null) {
    const snap = initialSnapshotRef.current || {}
    const unSnap = snap[MODULE_KEY.UNAUTHORIZED]
    const dcSnap = snap[MODULE_KEY.CONSISTENCY]
    const outSnap = snap[MODULE_KEY.OUTGOING]
    const unReady =
      (unSnap && unSnap.mounted === true) || hasRows(subContract && subContract[UN_FIELD])
    const dcReady =
      (dcSnap && Array.isArray(dcSnap.value)) || hasRows(subContract && subContract[DC_FIELD])
    const outReady =
      (outSnap && Array.isArray(outSnap.value)) || hasRows(subContract && subContract[OUT_FIELD])
    needStockRef.current = !!subContractCode && (!unReady || !dcReady || !outReady)
  }
  // null = 兜底数据未就绪（正在请求）。不需要兜底时直接置空对象，不触发请求也不阻塞渲染
  const [nseStock, setNseStock] = useState(() => (needStockRef.current ? null : {}))

  useEffect(() => {
    if (!needStockRef.current) return undefined
    let alive = true
    loadNseStock(subContractCode).then((body) => {
      if (alive) setNseStock(body || {})
    })
    return () => {
      alive = false
    }
  }, [])

  // 下发给两个配置 tab 的子契约：缺的那项用 NSE 存量补齐。
  // 刻意不把补齐结果用于 renderTabLabel 的 isAgentGenerated —— 兜底值不是 Agent 的产物，
  // 让它点亮「Agent 已生成」标签会误导评审人
  const effectiveSubContract = useMemo(() => {
    if (!nseStock) return subContract
    const base = subContract && typeof subContract === 'object' ? subContract : {}
    // NSE 契约详情里出参叫 responseFieldList，与子契约评审的 outgoingFields 同义
    const stockOut = nseStock.responseFieldList
    if (
      !hasRows(nseStock[UN_FIELD]) &&
      !hasRows(nseStock[DC_FIELD]) &&
      !hasRows(stockOut)
    ) {
      return subContract
    }
    const next = { ...base }
    if (!hasRows(base[UN_FIELD]) && hasRows(nseStock[UN_FIELD])) next[UN_FIELD] = nseStock[UN_FIELD]
    if (!hasRows(base[DC_FIELD]) && hasRows(nseStock[DC_FIELD])) next[DC_FIELD] = nseStock[DC_FIELD]
    if (!hasRows(base[OUT_FIELD]) && hasRows(stockOut)) next[OUT_FIELD] = stockOut
    return next
  }, [subContract, nseStock])

  // 兜底数据没回来之前不挂载两个配置 tab：它们的初值是挂载时一次性算定的（useMemo(..., [])），
  // 先挂载再等数据会让兜底值永远回填不进去
  const stockPending = nseStock === null

  /**
   * 未挂载模块的取值：沿用上一轮快照里的值（跨 agent 来回切后用户没再点开该 tab 的情形），
   * 取不到才落空值。valid 原样带出、不伪造——「dirty 且 valid === undefined 即未校验」
   * 这条判定归编排层统一处理，容器不在这里替它下结论
   */
  const carriedModule = (moduleKey) => {
    const carried = initialSnapshotRef.current && initialSnapshotRef.current[moduleKey]
    return carried ? { ...carried } : emptyModule()
  }

  const wrapSnapshot = (unauthorized, consistency, outgoing, check) => ({
    agentName: latestRef.current.agentName || '',
    subContractCode: latestRef.current.subContractCode || '',
    [MODULE_KEY.UNAUTHORIZED]: unauthorized,
    [MODULE_KEY.CONSISTENCY]: consistency,
    [MODULE_KEY.OUTGOING]: outgoing,
    [MODULE_KEY.CHECK]: check,
  })

  /**
   * 入参字段表的现值。
   *
   * 它和另三个模块不同：SubContractCheckTable 只暴露 collectFields / confirmAll，
   * 没有 snapshot。但这份值必须进快照——入参字段只活在那个组件的内部 state、
   * 不回写 agents，ReviewPanel 组装提交体时取不到就会把用户新增 / 修改的字段丢掉
   * （表现为「暂存后刷新，新增字段消失」）。
   * 未挂载（跨 agent 切走）时沿用上一轮快照，取不到才落空值
   */
  const readCheckModule = () => {
    const api = checkApiRef.current
    if (api && typeof api.collectFields === 'function') {
      return { mounted: true, value: api.collectFields(), valid: undefined, errors: [] }
    }
    return carriedModule(MODULE_KEY.CHECK)
  }

  const readModule = (apiRef, moduleKey) => {
    const api = apiRef.current
    if (api && typeof api.snapshot === 'function') return api.snapshot()
    return carriedModule(moduleKey)
  }

  const validateModule = async (apiRef, moduleKey) => {
    const api = apiRef.current
    if (api && typeof api.validateAndCollect === 'function') return api.validateAndCollect()
    return carriedModule(moduleKey)
  }

  // 同步取值，不校验、不发请求。用于卸载前保值与暂存
  const collectSnapshot = () =>
    wrapSnapshot(
      readModule(unauthorizedApiRef, MODULE_KEY.UNAUTHORIZED),
      readModule(consistencyApiRef, MODULE_KEY.CONSISTENCY),
      readModule(outgoingApiRef, MODULE_KEY.OUTGOING),
      readCheckModule()
    )

  // 异步校验 + 取值。两个模块互不影响，失败各自写进自己的 errors，不抛错
  const validateAndCollect = async () => {
    const unauthorized = await validateModule(unauthorizedApiRef, MODULE_KEY.UNAUTHORIZED)
    const consistency = await validateModule(consistencyApiRef, MODULE_KEY.CONSISTENCY)
    const outgoing = await validateModule(outgoingApiRef, MODULE_KEY.OUTGOING)
    // 入参表没有行内异步校验（必填等由提交前的 validateReview 统一把关），直接取值
    return wrapSnapshot(unauthorized, consistency, outgoing, readCheckModule())
  }

  /**
   * 「批量确认并发布」：把子契约校验字段、越权配置、决策一致率配置一起发布
   *
   * 按钮从第一个 tab 内部挪到本层，就是为了能一次带上三项——后端
   * publishContract 的 SubContractReviewRequest 同时收 fields / unauthorizedCondition /
   * decisionConsistencyConfigs，且「空则不修改线上配置」，所以取不到值的那一项不下发即可。
   *
   * 配置取值走 collectSnapshot()（与暂存、提交同一个入口）：没点开过的配置 tab 其
   * ModuleSnapshot 的 mounted 为 false，由 ReviewPanel 回落到子契约元素上的存量原值，
   * 绝不会把「只点开了越权 tab」的一致率配置当成空数组发出去。
   * 这里刻意只收集、不校验：校验与定位归 ReviewPanel 的 prepareSubmit 统一负责（R12.5 的零请求口径）。
   */
  const handleConfirmAndPublish = async () => {
    const checkApi = checkApiRef.current
    if (!checkApi || typeof onPublish !== 'function') return
    const publishFields = checkApi.collectFields()
    setPublishing(true)
    try {
      // 出参随快照一起带出（ReviewPanel 从 snapshot 里取 OUTGOING 模块下发 outgoingFields）
      const ok = await onPublish(
        tabKey,
        subContractCode,
        eventPoint,
        publishFields,
        collectSnapshot()
      )
      if (ok && typeof checkApi.confirmAll === 'function') checkApi.confirmAll()
    } finally {
      setPublishing(false)
    }
  }

  // 把焦点切到指定 tab，供编排层「定位到未通过的子契约与 tab」时调用。
  // 刻意不置 dirty：这是程序定位，不是用户访问
  const focusSubTab = (subTabKey) => {
    if (!SUB_TAB_KEYS.includes(subTabKey)) return
    setActiveSubTab(subTabKey)
  }

  useEffect(() => {
    // 对外且仅对外暴露三个方法；内部 Form 实例与 NewAndOr 的 andOrRefs 不外泄（R7.2）
    const api = { snapshot: collectSnapshot, validateAndCollect, focusSubTab }
    if (typeof registerApi === 'function') registerApi(subContractKey, api)
    return () => {
      // 切 agent 会卸载本组件（agent 级 tab 只渲染 activeAgent），保值完全依赖这一步（R7.3）。
      // 顺序不能颠倒：先把快照交出去，再注销 api
      if (typeof onSnapshot === 'function') onSnapshot(subContractKey, collectSnapshot())
      if (typeof registerApi === 'function') registerApi(subContractKey, null)
    }
  }, [])

  const handleSubTabChange = (next) => {
    setActiveSubTab(next)
    // R5.1：点开两个配置 tab 之一即视为修改。
    // onConfigDirty（子契约级集合）与 onDirty（agent 级）是两个回调，不合并
    if (DIRTY_ON_VISIT_SUB_TABS.includes(next) && typeof onConfigDirty === 'function') {
      onConfigDirty(subContractKey)
    }
  }

  // 子 tab 内部的编辑同样上抛 dirty；subContractKey 由本层绑定，子 tab 的回调无参
  const notifyConfigDirty = () => {
    if (typeof onConfigDirty === 'function') onConfigDirty(subContractKey)
  }

  // R4.2：Agent 生成过该模块配置时高亮 tab 标题；判定走 helpers 的唯一入口（R4.4）
  const renderTabLabel = (moduleKey, transKey) => {
    const highlight = isAgentGenerated(subContract, moduleKey)
    return (
      <span className={highlight ? 'sub-tab-label agent-generated' : 'sub-tab-label'}>
        {t(transKey)}
      </span>
    )
  }

  const items = [
    {
      key: SUB_TAB_KEY.CHECK,
      label: <span className="sub-tab-label">{t('demandReview.subTab.check')}</span>,
      children: (
        <SubContractCheckTable
          tabKey={tabKey}
          subContractCode={subContractCode}
          eventPoint={eventPoint}
          fields={fields}
          editable={editable}
          validatorList={validatorList}
          onFieldsDirty={onFieldsDirty}
          registerApi={(api) => {
            checkApiRef.current = api
          }}
        />
      ),
    },
    {
      key: SUB_TAB_KEY.OUTGOING,
      label: <span className="sub-tab-label">{t('demandReview.subTab.outgoing')}</span>,
      children: stockPending ? (
        <Skeleton active paragraph={{ rows: 4 }} />
      ) : (
        <SceneFieldTable
          validateType="RESPONSE"
          fields={effectiveSubContract && effectiveSubContract[OUT_FIELD]}
          subContractCode={subContractCode}
          eventPoint={eventPoint}
          editable={editable}
          initialSnapshot={initialSnapshot && initialSnapshot[MODULE_KEY.OUTGOING]}
          onConfigDirty={notifyConfigDirty}
          registerApi={(api) => {
            outgoingApiRef.current = api
          }}
        />
      ),
    },
    {
      key: SUB_TAB_KEY.UNAUTHORIZED,
      label: renderTabLabel(MODULE_KEY.UNAUTHORIZED, 'demandReview.subTab.unauthorized'),
      children: stockPending ? (
        <Skeleton active paragraph={{ rows: 4 }} />
      ) : (
        <UnauthorizedConfigTab
          subContract={effectiveSubContract}
          initialSnapshot={initialSnapshot}
          eventPoint={eventPoint}
          subContractCode={subContractCode}
          editable={editable}
          onConfigDirty={notifyConfigDirty}
          registerApi={(api) => {
            unauthorizedApiRef.current = api
          }}
        />
      ),
    },
    {
      key: SUB_TAB_KEY.CONSISTENCY,
      label: renderTabLabel(MODULE_KEY.CONSISTENCY, 'demandReview.subTab.consistency'),
      children: stockPending ? (
        <Skeleton active paragraph={{ rows: 4 }} />
      ) : (
        <ConsistencyConfigTab
          subContract={effectiveSubContract}
          initialSnapshot={initialSnapshot}
          eventPoint={eventPoint}
          subContractCode={subContractCode}
          editable={editable}
          onConfigDirty={notifyConfigDirty}
          registerApi={(api) => {
            consistencyApiRef.current = api
          }}
        />
      ),
    },
  ]

  return (
    <div className="sub-contract-tabs mb16">
      {/* destroyInactiveTabPane={false} 是 Antd 5 的默认值，显式写出以表明依赖它：
          子契约内部三 tab 间切换不卸载，跨 tab 保值由此满足（R7.3 的前半段）；
          跨 agent 的那半段靠上面的 onSnapshot / initialSnapshot 快照往返。
          tabBarExtraContent 把「批量确认并发布」放到 tab 栏右侧：它一次发布三个 tab 的内容，
          放在任一 tab 内部都会让人误以为只发布当前 tab */}
      <Tabs
        size="small"
        activeKey={activeSubTab}
        onChange={handleSubTabChange}
        items={items}
        destroyInactiveTabPane={false}
        tabBarExtraContent={
          editable ? (
            <Button
              size="small"
              type="primary"
              loading={publishing}
              onClick={handleConfirmAndPublish}>
              {t('demandReview.action.confirmAndPublish')}
            </Button>
          ) : null
        }
      />
    </div>
  )
}

export default SubContractTabs
