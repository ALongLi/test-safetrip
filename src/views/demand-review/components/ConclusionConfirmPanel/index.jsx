import React, { useState } from 'react'
import { Alert, Button, Tag, message, Modal, Input, Select, Spin } from 'antd'
import { useSelector } from 'react-redux'
import { CheckCircleOutlined, SafetyOutlined } from '@ant-design/icons'
import {
  deriveConfirmStatus,
  roleToConfirmParam,
  getConclusionConfirmParties,
  canShowCountersignEntry,
  canCountersignRole,
  deriveCountersignInfo,
  getSubsidyDataProductTip,
} from '@/views/demand-review/helpers'
import { ROLE, STATUS, REASON_MAX_LEN, SUBSIDY_DATA_PRODUCT } from '@/views/demand-review/constants'
import { t, roleLabel, roleShortLabel } from '@/views/demand-review/locale'
import { confirm, addSigner } from '@/services/demand-review-flow'
import { queryEmpInfo } from '@/services/demand-create-v2'
import { debounce } from '@/util/common'
import './index.scss'

// 产品/策略确认时可补充评审内容，分别提交到各自字段
const REVIEW_CONTENT_FIELD = {
  [ROLE.REVIEWER_PRODUCT]: 'productReviewContent',
  [ROLE.REVIEWER_STRATEGY]: 'strategyReviewContent',
}

/**
 * 多方确认面板
 *
 * 默认服务于评审结论阶段；线下跟进阶段复用同一套确认 / 加签链路，只换三个入参：
 * @param {string}   [props.stage]  确认记录所在阶段，默认 REVIEW_CONCLUSION
 * @param {string[]} [props.parties] 确认参与方，默认由通知配置派生（评审结论口径）
 * @param {boolean}  [props.collectReviewContent] 产品 / 策略确认时是否弹框补充评审内容。
 *   productReviewContent / strategyReviewContent 按 api.json 只用于评审结论阶段，
 *   线下阶段传 false 即直接确认
 * @param {string}   [props.hintAllConfirmed] / [props.hintPending] 底部提示文案 key
 * @param {boolean}  [props.confirmBlocked] 前置条件未满足时置灰全部确认按钮（线下阶段：结论未保存）。
 *   只拦「确认」，不拦「加签」——加签只是改由谁来确认，不产生确认记录
 * @param {string}   [props.blockedHint] confirmBlocked 为真时的底部提示文案 key，
 *   缺省则沿用 hintPending；没有这条提示会出现「按钮灰了但不说为什么」
 */
function ConclusionConfirmPanel({
  detail,
  roles,
  jobCode,
  onConfirm,
  stage = STATUS.REVIEW_CONCLUSION,
  parties,
  collectReviewContent = true,
  hintAllConfirmed = 'demandReview.hint.conclusionAllConfirmed',
  hintPending = 'demandReview.hint.conclusionPending',
  confirmBlocked = false,
  blockedHint,
}) {
  const { payRoutingOverseasAgent } = useSelector(({ payRoutingOverseasAgent }) => ({
    payRoutingOverseasAgent,
  }))
  const [loadingRole, setLoadingRole] = useState(null)
  const [contentModal, setContentModal] = useState({ open: false, role: null, content: '' })

  // 加签相关本地 UI 状态（无乐观更新，业务状态仍由详情派生）
  const [picker, setPicker] = useState({ open: false, role: null }) // Emp_Picker 目标行
  const [selectedEmp, setSelectedEmp] = useState(null) // 选中人员
  const [empOptions, setEmpOptions] = useState([]) // 人员下拉选项
  const [empSearching, setEmpSearching] = useState(false)
  const [countersignLoading, setCountersignLoading] = useState(false)

  // 打开人员选择弹窗：先重置选中态与选项，保证换人时从干净状态开始
  const openPicker = (role) => {
    setSelectedEmp(null)
    setEmpOptions([])
    setPicker({ open: true, role })
  }

  const closePicker = () => setPicker({ open: false, role: null })

  // 员工信息 -> Select option（value 用账号，label 展示 empCode-账号(姓名)），与 demand-create-v2 对齐
  const buildCcOption = (emp) => {
    if (!emp) return null
    const account = emp.account || emp.empAccount || emp.empaccount || ''
    if (!account) return null
    const empCode = emp.empCode || emp.empcode || ''
    const name = emp.displayName || emp.chineseName || emp.empName || emp.name || ''
    const label = `${empCode ? empCode + '-' : ''}${account}${name ? '(' + name + ')' : ''}`
    return { value: account, label, emp }
  }

  // 关键字搜索人员（500ms debounce）：复用抄送人下拉数据源
  const handleEmpSearch = debounce(async (val) => {
    const keyword = (val || '').trim()
    if (!keyword) {
      setEmpOptions([])
      return
    }
    setEmpSearching(true)
    try {
      const res = await queryEmpInfo(keyword)
      const list =
        res && res.code == '0'
          ? Array.isArray(res.body)
            ? res.body
            : res.body
              ? [res.body]
              : []
          : []
      setEmpOptions(list.map(buildCcOption).filter(Boolean))
    } finally {
      setEmpSearching(false)
    }
  }, 500)

  // 提交加签：成功仅经 onConfirm 触发父级 loadDetail 刷新（无乐观更新），失败提示且界面保持不变
  const submitCountersign = async () => {
    if (!selectedEmp) return
    setCountersignLoading(true)
    try {
      const emp = selectedEmp.emp || {}
      const res = await addSigner(
        jobCode,
        picker.role,
        emp.empCode || selectedEmp.value,
        emp.account || ''
      )
      if (res && res.code == '0') {
        closePicker()
        onConfirm && onConfirm()
      } else {
        message.error(t('demandReview.countersign.failed'))
      }
    } catch {
      message.error(t('demandReview.countersign.failed'))
    } finally {
      setCountersignLoading(false)
    }
  }

  const stageConfirmations = detail && detail.stageConfirmations

  // 参与方：调用方显式传入优先（线下阶段取转线下时勾选的协作角色）；
  // 不传则按评审结论口径由通知配置决定（need* 为 true 的角色才需要确认），
  // 配置缺失时回落到固定角色，判定见 helpers
  const confirmParties = Array.isArray(parties)
    ? parties
    : getConclusionConfirmParties(detail, payRoutingOverseasAgent)

  const statusMap = confirmParties.reduce((acc, role) => {
    acc[role] = deriveConfirmStatus(stageConfirmations, stage, role)
    return acc
  }, {})
  const allConfirmed = confirmParties.every((role) => statusMap[role].confirmed)

  // 政府补贴需求在评审结论阶段提示将自动录入的数据产品（详情字段缺失时降级到常量）
  const subsidyTip = getSubsidyDataProductTip(detail, SUBSIDY_DATA_PRODUCT)

  const hasRole = (role) => Array.isArray(roles) && roles.includes(role)

  const handleConfirm = async (role, reviewContent) => {
    const field = REVIEW_CONTENT_FIELD[role]
    const trimmed = typeof reviewContent === 'string' ? reviewContent.trim() : ''
    const extra = field && trimmed ? { [field]: trimmed } : undefined
    setLoadingRole(role)
    try {
      const res = await confirm(jobCode, roleToConfirmParam(role), extra)
      if (res && res.code == '0') {
        setContentModal({ open: false, role: null, content: '' })
        onConfirm && onConfirm()
      } else {
        message.error(t('demandReview.msg.confirmFailed'))
      }
    } catch {
      message.error(t('demandReview.msg.confirmFailed'))
    } finally {
      setLoadingRole(null)
    }
  }

  // 产品/策略走弹窗补充评审内容，业务用户保持直接确认；
  // collectReviewContent 为 false 时所有角色都直接确认（线下阶段没有评审内容字段）
  const handleConfirmClick = (role) => {
    // 按钮已置灰，这里再拦一次，避免后续加入其他触发入口时绕过前置条件
    if (confirmBlocked) return
    if (collectReviewContent && REVIEW_CONTENT_FIELD[role]) {
      setContentModal({ open: true, role, content: '' })
      return
    }
    handleConfirm(role)
  }

  return (
    <div className={allConfirmed ? 'confirm-panel confirm-panel-done' : 'confirm-panel'}>
      {subsidyTip.visible && (
        <Alert
          type="info"
          showIcon
          className="mb16"
          message={t('demandReview.tip.subsidyDataProduct', [subsidyTip.type, subsidyTip.code])}
        />
      )}
      <div className="confirm-panel-header">
        <span className="df aic">
          <SafetyOutlined
            style={{ color: allConfirmed ? '#52c41a' : '#1677ff', marginRight: 6 }}
          />
          <span className="fw500">{t('demandReview.section.tripartiteConfirm')}</span>
        </span>
        {allConfirmed && (
          <Tag color="success" style={{ marginRight: 0 }}>
            {t('demandReview.confirm.allConfirmed')}
          </Tag>
        )}
      </div>

      <div className="confirm-panel-status">
        {confirmParties.map((role) => {
          const st = statusMap[role]
          const csInfo = deriveCountersignInfo(stageConfirmations, stage, role)
          const showEntry = canShowCountersignEntry(roles, stageConfirmations, stage, role)
          return (
            <div key={role} className="df aic jcsb confirm-status-row">
              <span>{roleLabel(role)}</span>
              <span className="df aic">
                {canCountersignRole(role) && csInfo.countersigned && (
                  <Tag color="blue" className="ml8">
                    {csInfo.operatorName}
                  </Tag>
                )}
                {st.confirmed ? (
                  <span className="confirm-done">
                    <CheckCircleOutlined style={{ marginRight: 4 }} />
                    {t('demandReview.confirm.confirmed')}
                  </span>
                ) : (
                  <span className="confirm-pending">{t('demandReview.confirm.pending')}</span>
                )}
                {showEntry && (
                  <Button
                    type="link"
                    size="small"
                    className="pl8"
                    onClick={() => openPicker(role)}
                  >
                    {csInfo.countersigned
                      ? t('demandReview.countersign.reassign')
                      : t('demandReview.countersign.add')}
                  </Button>
                )}
              </span>
            </div>
          )
        })}
      </div>

      <div className="confirm-panel-actions">
        {confirmParties.map((role) => {
          const st = statusMap[role]
          if (st.confirmed) {
            return (
              <Button key={role} block type="default" disabled icon={<CheckCircleOutlined />}>
                {t('demandReview.confirm.partyConfirmed', [roleShortLabel(role)])}
              </Button>
            )
          }
          // 业务用户的确认不再校验权限码，无权限也可见可操作
          if (role !== ROLE.BUSINESS_USER && !hasRole(role)) return null
          return (
            <Button
              key={role}
              block
              type="primary"
              icon={<CheckCircleOutlined />}
              disabled={confirmBlocked}
              loading={loadingRole === role}
              onClick={() => handleConfirmClick(role)}
            >
              {t('demandReview.confirm.partyConfirmAction', [roleLabel(role)])}
            </Button>
          )
        })}
      </div>

      {/* 三段式提示，与按钮状态逐一对应：已全部确认 / 前置条件未满足 / 待对应角色确认 */}
      <div className="confirm-panel-hint">
        {allConfirmed
          ? t(hintAllConfirmed)
          : confirmBlocked && blockedHint
            ? t(blockedHint)
            : t(hintPending)}
      </div>

      <Modal
        title={t('demandReview.modal.conclusionConfirmTitle')}
        open={contentModal.open}
        okText={t('demandReview.modal.conclusionConfirmOk')}
        cancelText={t('demandReview.modal.conclusionConfirmCancel')}
        confirmLoading={loadingRole === contentModal.role}
        onCancel={() => setContentModal({ open: false, role: null, content: '' })}
        onOk={() => handleConfirm(contentModal.role, contentModal.content)}>
        <div className="mb8">{t('demandReview.field.reviewContent')}</div>
        <Input.TextArea
          rows={5}
          maxLength={REASON_MAX_LEN}
          value={contentModal.content}
          placeholder={t('demandReview.placeholder.reviewContent', [REASON_MAX_LEN])}
          onChange={(e) => setContentModal((prev) => ({ ...prev, content: e.target.value }))}
        />
      </Modal>

      <Modal
        title={t('demandReview.countersign.pickerTitle')}
        open={picker.open}
        okText={t('demandReview.countersign.confirmAdd')}
        cancelText={t('demandReview.modal.conclusionConfirmCancel')}
        okButtonProps={{ disabled: !selectedEmp }}
        confirmLoading={countersignLoading}
        onCancel={closePicker}
        onOk={submitCountersign}>
        <Select
          showSearch
          filterOption={false}
          className="w100b"
          placeholder={t('demandReview.countersign.pickerPlaceholder')}
          notFoundContent={empSearching ? <Spin size="small" /> : null}
          options={empOptions}
          value={selectedEmp ? selectedEmp.value : undefined}
          onSearch={handleEmpSearch}
          onChange={(value, option) => setSelectedEmp(option || null)}
        />
      </Modal>
    </div>
  )
}

export default ConclusionConfirmPanel
