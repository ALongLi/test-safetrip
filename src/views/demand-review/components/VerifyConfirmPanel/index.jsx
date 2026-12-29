import React, { useState } from 'react'
import { Button, Modal, Select, Spin, Tag, Tooltip, message } from 'antd'
import { useSelector } from 'react-redux'
import { CheckCircleOutlined, SafetyOutlined } from '@ant-design/icons'
import {
  deriveConfirmStatus,
  roleToConfirmParam,
  getVerifyConfirmParties,
  canShowCountersignEntry,
  canCountersignRole,
  deriveCountersignInfo,
} from '@/views/demand-review/helpers'
import { ROLE, STATUS } from '@/views/demand-review/constants'
import { t, roleLabel, roleShortLabel } from '@/views/demand-review/locale'
import { confirm, addSigner } from '@/services/demand-review-flow'
import { queryEmpInfo } from '@/services/demand-create-v2'
import { debounce } from '@/util/common'
import '@/views/demand-review/components/ConclusionConfirmPanel/index.scss'

function VerifyConfirmPanel({ detail, roles, jobCode, scriptAllConfirmed, onConfirm }) {
  const { payRoutingOverseasAgent } = useSelector(({ payRoutingOverseasAgent }) => ({
    payRoutingOverseasAgent,
  }))
  const [loadingRole, setLoadingRole] = useState(null)

  // 加签相关本地 UI 状态（无乐观更新，业务状态仍由详情派生）。
  // 这套交互与 ConclusionConfirmPanel 同款：持有「审批员-产品」权限的人可给可加签行指派加签人
  const [picker, setPicker] = useState({ open: false, role: null })
  const [selectedEmp, setSelectedEmp] = useState(null)
  const [empOptions, setEmpOptions] = useState([])
  const [empSearching, setEmpSearching] = useState(false)
  const [countersignLoading, setCountersignLoading] = useState(false)

  const stageConfirmations = detail && detail.stageConfirmations

  // 命中支付路由 agent 时追加「审批员-策略」；判定与推进条件共用 helpers 的同一个入口
  const verifyParties = getVerifyConfirmParties(detail, payRoutingOverseasAgent)

  const statusMap = verifyParties.reduce((acc, role) => {
    acc[role] = deriveConfirmStatus(stageConfirmations, STATUS.VERIFY, role)
    return acc
  }, {})
  const allConfirmed = verifyParties.every((role) => statusMap[role].confirmed)

  const hasRole = (role) => Array.isArray(roles) && roles.includes(role)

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

  const handleConfirm = async (role) => {
    setLoadingRole(role)
    try {
      const res = await confirm(jobCode, roleToConfirmParam(role))
      if (res && res.code == '0') {
        message.success(t('demandReview.msg.confirmSuccess'))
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

  return (
    <div className={allConfirmed ? 'confirm-panel confirm-panel-done' : 'confirm-panel'}>
      <div className="confirm-panel-header">
        <span className="df aic">
          <SafetyOutlined
            style={{ color: allConfirmed ? '#52c41a' : '#1677ff', marginRight: 6 }}
          />
          <span className="fw500">{t('demandReview.section.verifyConfirm')}</span>
        </span>
        {allConfirmed && (
          <Tag color="success" style={{ marginRight: 0 }}>
            {t('demandReview.confirm.allConfirmed')}
          </Tag>
        )}
      </div>

      <div className="confirm-panel-status">
        {verifyParties.map((role) => {
          const st = statusMap[role]
          const csInfo = deriveCountersignInfo(stageConfirmations, STATUS.VERIFY, role)
          const showEntry = canShowCountersignEntry(roles, stageConfirmations, STATUS.VERIFY, role)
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
                  <Button type="link" size="small" className="pl8" onClick={() => openPicker(role)}>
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
        {verifyParties.map((role) => {
          const st = statusMap[role]
          if (st.confirmed) {
            return (
              <Button key={role} block type="default" disabled icon={<CheckCircleOutlined />}>
                {t('demandReview.confirm.partyConfirmed', [roleShortLabel(role)])}
              </Button>
            )
          }
          if (!hasRole(role)) return null
          // QA 的确认有前置：所有需调整话术都确认过才放开
          const qaBlocked = role === ROLE.REVIEWER_QA && !scriptAllConfirmed
          if (qaBlocked) {
            return (
              <Tooltip key={role} title={t('demandReview.hint.scriptConfirmFirst')}>
                <Button block type="primary" disabled icon={<CheckCircleOutlined />}>
                  {t('demandReview.confirm.partyConfirmAction', [roleLabel(role)])}
                </Button>
              </Tooltip>
            )
          }
          return (
            <Button
              key={role}
              block
              type="primary"
              icon={<CheckCircleOutlined />}
              loading={loadingRole === role}
              onClick={() => handleConfirm(role)}>
              {t('demandReview.confirm.partyConfirmAction', [roleLabel(role)])}
            </Button>
          )
        })}
      </div>

      <div className="confirm-panel-hint">
        {allConfirmed
          ? t('demandReview.hint.verifyAllConfirmed')
          : t('demandReview.hint.verifyPending')}
      </div>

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

export default VerifyConfirmPanel
