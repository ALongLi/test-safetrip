import React, { useState, useEffect, useCallback, useRef } from 'react'
import { useSelector } from 'react-redux'
import { Spin, Button, message, Modal, Input, Alert, Result, Tag, Card, Space, Tooltip } from 'antd'
import {
  ArrowLeftOutlined,
  ClockCircleOutlined,
  WarningOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  LinkOutlined,
} from '@ant-design/icons'
import { getStroage, setStroage } from '@/util/localstroage'
import {
  identifyRoles,
  shouldLoadDetail,
  statusToStageIndex,
  canOperateStage,
  canOperateDestructiveAction,
  canForward,
  isPrdParsing,
  nextForwardStatus,
  canShowFlowActions,
  isReasonValid,
  canQaVerifyConfirm,
  canViewInternalPrd,
  getOfflineConfirmParties,
  isOfflineConclusionSaved,
  collectUnpublishedSubContracts,
  collectAgentsMissingAccess,
  shouldShowRiskParams,
  isPayRoutingAgentInvolved,
} from './helpers'
import {
  STATUS,
  ROLE,
  ROLE_LABEL,
  REASON_MAX_LEN,
  EXTERNAL_CONNECT_GATEWAY_URL,
} from './constants'
import { t } from './locale'
import {
  getDetail,
  getNotifyConfig,
  getOperationLog,
  stateForward,
  stateBackward,
  stateTerminate,
  saveDraft,
} from '@/services/demand-review-flow'
import StageStepper from './components/StageStepper'
import DemandInfoPanel from './components/DemandInfoPanel'
import ReviewPanel from './components/ReviewPanel'
import ConclusionConfirmPanel from './components/ConclusionConfirmPanel'
import DevGuidePanel from './components/DevGuidePanel'
import OutputCaseGuidePanel from './components/OutputCaseGuidePanel'
import TestCasePanel from './components/TestCasePanel'
import ScriptChangePanel from './components/ScriptChangePanel'
import PrdSummaryPanel from './components/PrdSummaryPanel'
import RiskParamsPanel from './components/RiskParamsPanel'
import VerifyConfirmPanel from './components/VerifyConfirmPanel'
import OperationLogPanel from './components/OperationLogPanel'
import OfflineFollowupPanel from './components/OfflineFollowupPanel'
import OfflineTransferModal from './components/OfflineTransferModal'
import './index.scss'
import './index.ctc.css'

const { TextArea } = Input

const SIDEBAR_COLLAPSED_KEY = 'demandReview:sidebarCollapsed'

// 这两个阶段依赖多方确认，确认齐全后自动流转下一步
const AUTO_FORWARD_STATUS = [STATUS.REVIEW_CONCLUSION, STATUS.VERIFY]

// 只有评审结论与生产验证阶段的确认参与方依赖通知配置，其他阶段不发这个请求。
// 入参：jobCode + 路由字段（jobType / brand / foreignCardRelated / newPaymentChannelRelated）。
// 路由字段取自详情，值为 null / 空的不传（与创建页按显隐传参的口径一致：不适用的字段恒为 null）。
// 拉取失败返回 null，各判定回落到固定角色，不因接口抖动把流程卡住
async function loadNotifyConfigFor(jobCode, body) {
  if (!AUTO_FORWARD_STATUS.includes(body.status)) return null
  const param = { jobCode }
  ;['jobType', 'brand', 'foreignCardRelated', 'newPaymentChannelRelated'].forEach((key) => {
    if (body[key] !== null && body[key] !== undefined && body[key] !== '') param[key] = body[key]
  })
  try {
    const res = await getNotifyConfig(param)
    return res && res.code == '0' && res.body ? res.body : null
  } catch {
    return null
  }
}

function Index({ goto, jobCode }) {
  const [loading, setLoading] = useState(false)
  const [pageError, setPageError] = useState(null)
  const [detail, setDetail] = useState({})
  const [logState, setLogState] = useState({ loading: false, error: false, list: [] })
  const [actionLoading, setActionLoading] = useState(false)
  // 转线下人工确认弹窗（替代原来点一下直接作废的「转线下人工（终止）」）
  const [offlineModalOpen, setOfflineModalOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => getStroage(SIDEBAR_COLLAPSED_KEY) === true
  )
  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev
      setStroage(SIDEBAR_COLLAPSED_KEY, next)
      return next
    })
  }
  const forwardSaveRef = useRef(null)
  const registerForwardSave = useCallback((fn) => {
    forwardSaveRef.current = fn
  }, [])
  // 暂存分两部分贡献 payload 补丁，由本页合并后统一提交，避免互相覆盖：
  // 1) 需求信息面板的文档解析字段（各阶段常驻，必须始终参与暂存）
  const extraFieldsPatchRef = useRef(null)
  const registerExtraFieldsPatch = useCallback((fn) => {
    extraFieldsPatchRef.current = fn
  }, [])
  // 2) 当前阶段面板的编辑内容（评审内容 / 测试用例 / 验证用例）
  const draftPatchRef = useRef(null)
  const [canDraftSave, setCanDraftSave] = useState(false)
  const registerDraftPatch = useCallback((fn) => {
    draftPatchRef.current = fn
    setCanDraftSave(!!fn)
  }, [])
  // 草稿态「提交评审」：需连同当前编辑内容一起保存并提交（saveAndSubmit），而非仅推进状态
  const draftSubmitRef = useRef(null)
  const registerDraftSubmit = useCallback((fn) => {
    draftSubmitRef.current = fn
  }, [])
  // ReviewPanel 内 agents 的即时快照，用于在下一步校验时读取最新的接入方式/子契约状态
  // 避免依赖尚未刷新的 detail 造成误判
  const reviewSnapshotRef = useRef(null)
  const registerReviewSnapshot = useCallback((fn) => {
    reviewSnapshotRef.current = fn
  }, [])

  const { userInfo, payRoutingOverseasAgent } = useSelector(
    ({ userInfo, payRoutingOverseasAgent }) => ({ userInfo, payRoutingOverseasAgent })
  )
  const roles = identifyRoles(userInfo?.permissions || [])
  // 加载详情（10s 超时）
  const loadDetail = useCallback(async () => {
    if (!shouldLoadDetail(jobCode)) {
      setPageError({ type: 'missingJobCode' })
      return
    }
    // setLoading(true)
    setPageError(null)
    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('timeout')), 10000)
      )
      const res = await Promise.race([getDetail(jobCode), timeoutPromise])
      if (res.code == '0') {
        if (!res.body) {
          setPageError({ type: 'notFound' })
        } else {
          // 通知配置决定评审结论 / 生产验证阶段要哪些角色确认，挂到 detail 上供各判定复用
          const notifyConfig = await loadNotifyConfigFor(jobCode, res.body)
          const body = { ...res.body, notifyConfig }
          setDetail(body)
          // 返回最新详情，供确认后的自动流转判断使用
          return body
        }
      } else {
        setPageError({ type: 'apiError', message: res.message || t('demandReview.msg.loadFailed') })
      }
    } catch (err) {
      if (err.message === 'timeout') {
        setPageError({ type: 'timeout' })
      } else {
        setPageError({ type: 'apiError', message: t('demandReview.msg.networkError') })
      }
    } finally {
      setLoading(false)
    }
  }, [jobCode])

  // 加载操作日志（独立，失败仅降级日志面板）
  const loadLog = useCallback(async () => {
    if (!shouldLoadDetail(jobCode)) return
    setLogState({ loading: false, error: false, list: [] })
    try {
      const res = await getOperationLog(jobCode)
      if (res.code == '0') {
        setLogState({ loading: false, error: false, list: res.body || [] })
      } else {
        setLogState({ loading: false, error: true, list: [] })
      }
    } catch {
      setLogState({ loading: false, error: true, list: [] })
    }
  }, [jobCode])

  // 写操作成功后刷新
  const reloadDetail = useCallback(() => {
    loadDetail()
    loadLog()
  }, [loadDetail, loadLog])

  // 初始加载
  useEffect(() => {
    loadDetail()
    loadLog()
  }, [])

  // --- 流转操作 ---

  const doForward = async (successMsg) => {
    setActionLoading(true)
    try {
      if (forwardSaveRef.current) {
        const ok = await forwardSaveRef.current()
        if (ok === false) return
      }
      const res = await stateForward(jobCode)
      if (res && res.code == '0') {
        message.success(successMsg || t('demandReview.msg.forwardSuccess'))
        reloadDetail()
      } else {
        message.error(res?.message || t('demandReview.msg.forwardFailed'))
      }
    } catch {
      message.error(t('demandReview.msg.forwardFailed'))
    } finally {
      setActionLoading(false)
    }
  }

  // 暂存：合并「文档解析字段」与「当前阶段面板」两份补丁后，一次性提交，不推进状态
  // 暂存请求体：以 detail 为底，叠上各面板上抛的补丁。
  // 「暂存」与「下一步」共用这一份组装，两条路的落库口径必须一致
  const buildDraftBody = () => {
    const patches = [
      extraFieldsPatchRef.current && extraFieldsPatchRef.current(),
      draftPatchRef.current && draftPatchRef.current(),
    ].filter(Boolean)
    return {
      ...detail,
      // notifyConfig 是前端为确认角色判定挂上的派生字段，不属于后端需求体，置 undefined 使序列化时丢掉
      notifyConfig: undefined,
      jobCode,
      // 后端按 Map 收集动态字段，null 会直接报错，这里统一兜底空数组
      requirementsFormExtraFields: Array.isArray(detail.requirementsFormExtraFields)
        ? detail.requirementsFormExtraFields
        : [],
      solutionDataExtraFields: Array.isArray(detail.solutionDataExtraFields)
        ? detail.solutionDataExtraFields
        : [],
      ...Object.assign({}, ...patches),
    }
  }

  const onSaveDraft = async () => {
    if (!detail) return
    setActionLoading(true)
    try {
      const res = await saveDraft(buildDraftBody())
      if (res && res.code == '0') {
        message.success(t('demandReview.msg.saveDraftSuccess'))
        reloadDetail()
      } else {
        message.error(res?.message || t('demandReview.msg.saveDraftFailed'))
      }
    } catch {
      message.error(t('demandReview.msg.saveDraftFailed'))
    } finally {
      setActionLoading(false)
    }
  }

  /**
   * 「下一步」前先落一次草稿
   *
   * 支付通道等字段只活在 DemandInfoPanel 的表单里，不先存就会在流转后丢掉——
   * 而它们还要同步到第三方平台，丢了就是线上数据与外部状态对不上。
   * 失败即返回 false 并由调用方中止流转：宁可不流转，也不要「状态已推进、编辑却没保存」。
   * 不放进 doForward 是因为那里还被确认齐全后的自动流转复用，
   * 那些阶段没有待保存的表单编辑，不该每次都多打一次写请求
   */
  const saveDraftBeforeForward = async () => {
    if (!detail) return true
    try {
      const res = await saveDraft(buildDraftBody())
      if (res && res.code == '0') return true
      message.error(res?.message || t('demandReview.msg.saveDraftFailed'))
      return false
    } catch {
      message.error(t('demandReview.msg.saveDraftFailed'))
      return false
    }
  }

  // 草稿态提交评审：走 saveAndSubmit（保存当前内容并提交），失败不再降级推进
  const onSubmitDraft = async () => {
    // 按钮已按 prdParsing 禁用，这里再挡一道：detail 刚好在点击间隙刷成解析中时不放行
    if (isPrdParsing(detail)) {
      message.warning(t('demandReview.msg.prdParsing'))
      return
    }
    if (!draftSubmitRef.current) {
      await onForward()
      return
    }
    setActionLoading(true)
    try {
      const ok = await draftSubmitRef.current()
      if (ok) {
        message.success(t('demandReview.msg.submitSuccess'))
        reloadDetail()
      }
    } finally {
      setActionLoading(false)
    }
  }

  // 评审结论 / 生产验证：多方确认齐全后自动流转到下一步，无需再手动点「下一步」
  const onConfirmed = async () => {
    const fresh = await loadDetail()
    loadLog()
    const status = fresh && fresh.status
    if (!AUTO_FORWARD_STATUS.includes(status)) return
    if (!canForward(status, fresh, payRoutingOverseasAgent)) return
    await doForward(t('demandReview.msg.autoForwardSuccess'))
  }

  const onForward = async () => {
    if (!detail) return
    const status = detail.status
    if (!canForward(status, detail, payRoutingOverseasAgent)) {
      message.warning(t('demandReview.msg.forwardConditionUnmet'))
      return
    }
    // 流转前先落一次草稿，把支付通道等只在表单里的编辑写回后端
    setActionLoading(true)
    let draftSaved = false
    try {
      draftSaved = await saveDraftBeforeForward()
    } finally {
      setActionLoading(false)
    }
    if (!draftSaved) return
    // 需求评审阶段：所有 accessRiskControl 的 agent 下的 conclusion.subContracts 必须都已发布
    if (status === STATUS.AGENT_REVIEWED) {
      // 优先从 ReviewPanel 拿本地未保存的最新 agents（比如刚切到网关，还没触发保存）
      // 避免依赖尚未刷新的 detail 造成误判
      let checkDetail = detail
      const snap = reviewSnapshotRef.current && reviewSnapshotRef.current()
      if (snap && Array.isArray(snap.agents)) {
        checkDetail = { ...detail, review: { ...(detail.review || {}), agents: snap.agents } }
      }
      // 「是否接入风控」必须每个 agent 都有结论：生成中时该字段为 null，
      // 带着空结论进评审结论阶段，后面无从判断要不要接入
      const missingAccess = collectAgentsMissingAccess(checkDetail)
      if (missingAccess.length > 0) {
        message.warning(t('demandReview.msg.accessRiskControlRequired', [missingAccess.join('、')]))
        return
      }
      const unpublished = collectUnpublishedSubContracts(checkDetail)
      if (unpublished.length > 0) {
        Modal.confirm({
          title: t('demandReview.modal.unpublishedSubContractsTitle'),
          content: (
            <div>
              <div>{t('demandReview.modal.unpublishedSubContractsHint')}</div>
              <ul style={{ margin: '8px 0', paddingLeft: 20 }}>
                {unpublished.map((it, idx) => (
                  <li key={`${it.agentCode}-${it.subContractCode}-${idx}`}>
                    {it.agentName} · {it.subContractCode}
                  </li>
                ))}
              </ul>
              <div>{t('demandReview.modal.unpublishedSubContractsFooter')}</div>
            </div>
          ),
          onOk: () => doForward(),
        })
        return
      }
    }
    await doForward()
  }

  const onBackward = (reason) => {
    if (!isReasonValid(reason)) {
      message.warning(t('demandReview.validate.backwardReason', [REASON_MAX_LEN]))
      return
    }
    setActionLoading(true)
    stateBackward(jobCode, reason)
      .then((res) => {
        if (res && res.code == '0') {
          message.success(t('demandReview.msg.backwardSuccess'))
          reloadDetail()
        } else {
          message.error(res?.message || t('demandReview.msg.backwardFailed'))
        }
      })
      .catch(() => {
        message.error(t('demandReview.msg.backwardFailed'))
      })
      .finally(() => {
        setActionLoading(false)
      })
  }

  const onTerminate = (reason) => {
    if (!isReasonValid(reason)) {
      message.warning(t('demandReview.validate.terminateReason', [REASON_MAX_LEN]))
      return
    }
    Modal.confirm({
      title: t('demandReview.modal.terminateTitle'),
      content: t('demandReview.modal.terminateContent'),
      onOk: async () => {
        setActionLoading(true)
        try {
          const res = await stateTerminate(jobCode, reason)
          if (res && res.code == '0') {
            message.success(t('demandReview.msg.terminateSuccess'))
            reloadDetail()
          } else {
            message.error(res?.message || t('demandReview.msg.terminateFailed'))
          }
        } catch {
          message.error(t('demandReview.msg.terminateFailed'))
        } finally {
          setActionLoading(false)
        }
      },
    })
  }

  // --- 回退/终止弹窗 ---

  const showBackwardModal = () => {
    let reason = ''
    Modal.confirm({
      title: t('demandReview.modal.backwardReasonTitle'),
      content: (
        <TextArea
          rows={4}
          maxLength={REASON_MAX_LEN}
          placeholder={t('demandReview.modal.backwardReasonPlaceholder', [REASON_MAX_LEN])}
          onChange={(e) => {
            reason = e.target.value
          }}
        />
      ),
      onOk: () => {
        onBackward(reason)
      },
    })
  }

  const showTerminateModal = () => {
    let reason = ''
    Modal.confirm({
      title: t('demandReview.modal.terminateReasonTitle'),
      content: (
        <TextArea
          rows={4}
          maxLength={REASON_MAX_LEN}
          placeholder={t('demandReview.modal.terminateReasonPlaceholder', [REASON_MAX_LEN])}
          onChange={(e) => {
            reason = e.target.value
          }}
        />
      ),
      onOk: () => {
        onTerminate(reason)
      },
    })
  }

  // --- 阶段面板渲染 ---

  const renderStagePanels = () => {
    if (!detail) return null
    const status = detail.status

    switch (status) {
      case STATUS.AGENT_REVIEWED:
        if (!roles.includes(ROLE.REVIEWER_PRODUCT)) {
          return (
            <Alert
              type="warning"
              showIcon
              icon={<ClockCircleOutlined />}
              message={t('demandReview.alert.waitingProductTitle')}
              description={t('demandReview.alert.waitingProductDesc')}
            />
          )
        }
        return (
          <ReviewPanel
            detail={detail}
            roles={roles}
            jobCode={jobCode}
            editable
            onSaved={reloadDetail}
            registerForwardSave={registerForwardSave}
            registerDraftPatch={registerDraftPatch}
            registerReviewSnapshot={registerReviewSnapshot}
          />
        )
      case STATUS.REVIEW_CONCLUSION:
        return (
          <>
            {/* 风控内部产品 PRD 只在本阶段展示，且业务角色不可见；
                上线阶段的同一面板不传该开关，天然不展示 */}
            <PrdSummaryPanel detail={detail} showInternalPrd={canViewInternalPrd(roles)} />
            {shouldShowRiskParams(detail) && (
              <div className="mt16">
                <RiskParamsPanel detail={detail} />
              </div>
            )}
          </>
        )
      case STATUS.DEV:
        return <DevGuidePanel detail={detail} />
      case STATUS.TEST:
        return (
          <>
            <TestCasePanel
              detail={detail}
              roles={roles}
              jobCode={jobCode}
              mode="test"
              onChanged={reloadDetail}
              registerForwardSave={registerForwardSave}
              registerDraftPatch={registerDraftPatch}
            />
            <div className="mt16">
              <OutputCaseGuidePanel mode="test" />
            </div>
            <div className="mt16">
              <DevGuidePanel detail={detail} />
            </div>
          </>
        )
      case STATUS.VERIFY:
        return (
          <>
            <TestCasePanel
              detail={detail}
              roles={roles}
              jobCode={jobCode}
              mode="verify"
              onChanged={reloadDetail}
              registerDraftPatch={registerDraftPatch}
            />
            {/* <div className="mt16">
              <ScriptChangePanel
                detail={detail}
                roles={roles}
                jobCode={jobCode}
                onConfirmedChange={reloadDetail}
              />
            </div> */}
            <div className="mt16">
              <OutputCaseGuidePanel mode="verify" />
            </div>
            <div className="mt16">
              <DevGuidePanel detail={detail} />
            </div>
          </>
        )
      case STATUS.OFFLINE_FOLLOWUP:
      case STATUS.OFFLINE_COMPLETED:
        return (
          <OfflineFollowupPanel
            detail={detail}
            jobCode={jobCode}
            roles={roles}
            userInfo={userInfo}
            onChanged={reloadDetail}
          />
        )
      case STATUS.COMPLETED:
        return (
          <>
            <PrdSummaryPanel detail={detail} />
            {shouldShowRiskParams(detail) && (
              <div className="mt16">
                <RiskParamsPanel detail={detail} />
              </div>
            )}
            <div className="mt16">
              <Alert
                type="success"
                showIcon
                message={t('demandReview.alert.completedTitle')}
                description={t('demandReview.alert.completedDesc')}
              />
            </div>
          </>
        )
      case STATUS.TERMINATED:
        return (
          <Alert
            type="error"
            showIcon
            icon={<ClockCircleOutlined />}
            message={t('demandReview.alert.terminated')}
          />
        )
      default:
        return null
    }
  }

  // --- 页面级错误渲染 ---

  const renderPageError = () => {
    if (!pageError) return null
    const goBack = (
      <Button type="primary" onClick={() => goto('/my')}>
        {t('demandReview.action.backToList')}
      </Button>
    )

    switch (pageError.type) {
      case 'missingJobCode':
        return (
          <Result
            status="warning"
            title={t('demandReview.error.missingJobCodeTitle')}
            subTitle={t('demandReview.error.missingJobCodeDesc')}
            extra={goBack}
          />
        )
      case 'timeout':
        return (
          <Result
            status="error"
            title={t('demandReview.error.timeoutTitle')}
            subTitle={t('demandReview.error.timeoutDesc')}
            extra={goBack}
          />
        )
      case 'notFound':
        return (
          <Result
            status="404"
            title={t('demandReview.error.notFoundTitle')}
            subTitle={t('demandReview.error.notFoundDesc')}
            extra={goBack}
          />
        )
      case 'apiError':
        return (
          <div>
            <Alert
              type="error"
              message={pageError.message || t('demandReview.msg.loadFailed')}
              showIcon
              className="mb16"
            />
            {goBack}
          </div>
        )
      default:
        return null
    }
  }

  // --- 主渲染 ---

  // 页面级错误态
  if (pageError) {
    return (
      <div className="demand-review-page">
        <div className="demand-review-header">
          <div className="header-title">
            <span className="title-text">{t('demandReview.header.title')}</span>
            <div className="title-actions">
              <Button icon={<ArrowLeftOutlined />} onClick={() => goto('/my')}>
                {t('demandReview.action.backToList')}
              </Button>
            </div>
          </div>
        </div>
        {renderPageError()}
      </div>
    )
  }

  // 加载中
  if (loading) {
    return (
      <div className="demand-review-page">
        <div className="demand-review-header">
          <div className="header-title">
            <span className="title-text">{t('demandReview.header.title')}</span>
            <div className="title-actions">
              <Button icon={<ArrowLeftOutlined />} onClick={() => goto('/my')}>
                {t('demandReview.action.backToList')}
              </Button>
            </div>
          </div>
        </div>
        <div className="df jcc aic pt80 pb80">
          <Spin size="large" tip={t('demandReview.msg.loading')} />
        </div>
      </div>
    )
  }

  const status = detail?.status
  const showActions = canShowFlowActions(status)
  const operatable = canOperateStage(roles, status)
  const canDestructiveAction = canOperateDestructiveAction(roles, status)
  // 草稿态且 PRD 还在解析：禁用「提交评审」，否则评审方案生成会失败
  const prdParsing = status === STATUS.DRAFT && isPrdParsing(detail)

  return (
    <div className="demand-review-page">
      {/* 头部 */}
      <div className="demand-review-header">
        <div className="header-title">
          <span className="title-text">{detail?.name || ''}</span>
          <div className="title-actions">
            {/* {roles.length > 0 && (
              <Tag color="blue">{roles.map((r) => ROLE_LABEL[r]).join('、')}</Tag>
            )} */}
            <Button
              icon={sidebarCollapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={toggleSidebar}>
              {sidebarCollapsed
                ? t('demandReview.action.expandSidebar')
                : t('demandReview.action.collapseSidebar')}
            </Button>
            {/* <Button icon={<ArrowLeftOutlined />} onClick={() => goto('/my')}>
              {t('demandReview.action.backToList')}
            </Button> */}
          </div>
        </div>
        <div className="header-subtitle">
          {t('demandReview.header.jobCodeLabel')} {jobCode}
          {detail?.jobType ? ` · ${detail.jobType}` : ''}
        </div>
      </div>

      {/* 进度条 */}
      <div className="demand-review-stepper">
        <StageStepper
          status={status}
          fromStatus={detail && detail.offlineHandling && detail.offlineHandling.fromStatus}
        />
      </div>

      {/* 两栏布局 */}
      <div className="demand-review-body">
        {/* 左侧主区域 */}
        <div className="demand-review-main">
          {/* 离线账单抛送提示：生产验证阶段 + 本次评审调用了支付路由 agent 时展示。
              放在需求信息面板之上，是这一阶段最先要让人看到的待办 */}
          {status === STATUS.VERIFY &&
            isPayRoutingAgentInvolved(detail, payRoutingOverseasAgent) && (
              <Alert
                type="info"
                showIcon
                className="mb16"
                message={
                  <span>
                    {t('demandReview.alert.payRoutingBillTip')}
                    <a
                      href={EXTERNAL_CONNECT_GATEWAY_URL}
                      target="_blank"
                      rel="noopener noreferrer">
                      {t('demandReview.alert.connectGatewayLink')}
                      <LinkOutlined style={{ marginLeft: 4 }} />
                    </a>
                  </span>
                }
              />
            )}

          {/* 需求信息始终展示 */}
          <div className="mb16">
            <DemandInfoPanel
              detail={detail}
              jobCode={jobCode}
              onLaunchDateSaved={reloadDetail}
              registerExtraFieldsPatch={registerExtraFieldsPatch}
              registerDraftSubmit={registerDraftSubmit}
            />
          </div>

          {/* 阶段面板 */}
          <div className="demand-review-content">{renderStagePanels()}</div>
        </div>

        {/* 右侧边栏 */}
        <div
          className={
            'demand-review-sidebar' + (sidebarCollapsed ? ' demand-review-sidebar-collapsed' : '')
          }
          aria-hidden={sidebarCollapsed}>
          {/* 操作卡片 */}
          {(status === STATUS.REVIEW_CONCLUSION ||
            status === STATUS.VERIFY ||
            status === STATUS.OFFLINE_FOLLOWUP) && (
            <Card
              title={t('demandReview.section.actions')}
              size="small"
              className="mb16 action-card">
              {status === STATUS.REVIEW_CONCLUSION && (
                <ConclusionConfirmPanel
                  detail={detail}
                  roles={roles}
                  jobCode={jobCode}
                  onConfirm={onConfirmed}
                />
              )}
              {/* 线下跟进阶段的方案多方确认：确认角色由转线下时勾选的协作角色决定，
                  确认 / 加签链路与评审结论阶段共用一套，只换 stage 与参与方。
                  结论未保存时不允许确认：协作角色是在给结论背书，没有结论可背书的内容；
                  且后端改结论会重置已有确认（见 hint.offlineConclusionReset），
                  先确认再填结论的顺序本就会被清掉，等于白点一次 */}
              {status === STATUS.OFFLINE_FOLLOWUP && (
                <ConclusionConfirmPanel
                  detail={detail}
                  roles={roles}
                  jobCode={jobCode}
                  stage={STATUS.OFFLINE_FOLLOWUP}
                  parties={getOfflineConfirmParties(detail)}
                  collectReviewContent={false}
                  hintAllConfirmed="demandReview.hint.offlineConfirmAll"
                  hintPending="demandReview.hint.offlineConfirmPending"
                  confirmBlocked={!isOfflineConclusionSaved(detail)}
                  blockedHint="demandReview.hint.offlineConfirmNeedConclusion"
                  onConfirm={reloadDetail}
                />
              )}
              {status === STATUS.VERIFY && (
                <VerifyConfirmPanel
                  detail={detail}
                  roles={roles}
                  jobCode={jobCode}
                  scriptAllConfirmed={canQaVerifyConfirm(detail)}
                  onConfirm={onConfirmed}
                />
              )}
              {/* <div className="action-buttons">
                {status === STATUS.DRAFT ? (
                  <>
                    <Button
                      size="middle"
                      onClick={() => goto(`/demand-create-v2?jobCode=${jobCode}`)}>
                      {t('demandReview.action.edit')}
                    </Button>
                    <Button
                      type="primary"
                      size="middle"
                      loading={actionLoading}
                      onClick={onForward}>
                      {t('demandReview.action.submitReview')}
                    </Button>
                  </>
                ) : (
                  <>
                    {operatable && (
                      <Button
                        type="primary"
                        size="middle"
                        loading={actionLoading}
                        disabled={!canForward(status, detail, payRoutingOverseasAgent)}
                        onClick={onForward}>
                        {t('demandReview.action.next')}
                      </Button>
                    )}
                    {canDestructiveAction && (
                      <Button size="middle" loading={actionLoading} onClick={showBackwardModal}>
                        {t('demandReview.action.backward')}
                      </Button>
                    )}
                  </>
                )}
                {canDestructiveAction && (
                  <>
                    <Button
                      danger
                      type="primary"
                      size="middle"
                      loading={actionLoading}
                      onClick={showTerminateModal}>
                      {t('demandReview.action.terminate')}
                    </Button>
                    <Button
                      className="manual-terminate-button"
                      icon={<WarningOutlined />}
                      size="middle"
                      loading={actionLoading}
                      onClick={() => onTerminate(t('demandReview.reason.manual'))}>
                      {t('demandReview.action.manualTerminate')}
                    </Button>
                  </>
                )}
              </div> */}
            </Card>
          )}

          {/* 操作日志 */}
          <OperationLogPanel logState={logState} />
        </div>
      </div>

      <div className={'fmDetails_footer action-card '}>
        <div className={'fmDetails_footer_left action-buttons'}></div>
        <Space>
          {showActions && (
            <>
              {status === STATUS.DRAFT ? (
                <>
                  <Button
                    size="middle"
                    onClick={() => goto(`/demand-create-v2?jobCode=${jobCode}`)}>
                    {t('demandReview.action.edit')}
                  </Button>
                  <Button size="middle" loading={actionLoading} onClick={onSaveDraft}>
                    {t('demandReview.action.saveDraft')}
                  </Button>
                  {/* PRD 解析未完成时禁用，并用 Tooltip 说明原因（禁用态的 Button 不触发事件，
                      故 Tooltip 包在外层 span 上才能 hover 出来） */}
                  <Tooltip title={prdParsing ? t('demandReview.msg.prdParsingTip') : ''}>
                    <span>
                      <Button
                        type="primary"
                        size="middle"
                        loading={actionLoading}
                        disabled={prdParsing}
                        onClick={onSubmitDraft}>
                        {t('demandReview.action.submitReview')}
                      </Button>
                    </span>
                  </Tooltip>
                </>
              ) : (
                <>
                  {canDraftSave && (
                    <Button size="middle" loading={actionLoading} onClick={onSaveDraft}>
                      {t('demandReview.action.saveDraft')}
                    </Button>
                  )}
                  {operatable && (
                    <Button
                      type="primary"
                      size="middle"
                      loading={actionLoading}
                      disabled={!canForward(status, detail, payRoutingOverseasAgent)}
                      onClick={onForward}>
                      {t('demandReview.action.next')}
                    </Button>
                  )}
                  {canDestructiveAction && (
                    <Button size="middle" loading={actionLoading} onClick={showBackwardModal}>
                      {t('demandReview.action.backward')}
                    </Button>
                  )}
                </>
              )}
              {canDestructiveAction && (
                <>
                  <Button
                    danger
                    type="primary"
                    size="middle"
                    loading={actionLoading}
                    onClick={showTerminateModal}>
                    {t('demandReview.action.terminate')}
                  </Button>
                  {/* 转线下人工：打开确认弹窗收集跟进信息，走 offline/transfer，
                      需求不再作废（原来是直接 stateTerminate） */}
                  <Button
                    className="manual-terminate-button"
                    icon={<WarningOutlined />}
                    size="middle"
                    loading={actionLoading}
                    onClick={() => setOfflineModalOpen(true)}>
                    {t('demandReview.action.transferOffline')}
                  </Button>
                </>
              )}
            </>
          )}
          <Button onClick={() => goto('/my')}>{t('demandReview.action.backToList')}</Button>
        </Space>
      </div>

      <OfflineTransferModal
        open={offlineModalOpen}
        detail={detail}
        jobCode={jobCode}
        userInfo={userInfo}
        onCancel={() => setOfflineModalOpen(false)}
        onSuccess={() => {
          setOfflineModalOpen(false)
          reloadDetail()
        }}
      />
    </div>
  )
}

export default Index
