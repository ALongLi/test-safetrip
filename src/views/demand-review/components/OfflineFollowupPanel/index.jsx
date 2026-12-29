import React, { useEffect, useMemo, useState } from 'react'
import {
  Alert,
  Button,
  Card,
  Form,
  Input,
  Select,
  Space,
  Tag,
  Upload,
  message,
} from 'antd'
import {
  DeleteOutlined,
  DownloadOutlined,
  EditOutlined,
  PaperClipOutlined,
  UploadOutlined,
} from '@ant-design/icons'
import {
  OFFLINE_CONCLUSION_TYPE,
  OFFLINE_OTHER_REASON_FIELD,
  OFFLINE_REASON,
  PLACEHOLDER,
  REASON_MAX_LEN,
  STATUS,
} from '@/views/demand-review/constants'
import {
  canCompleteOffline,
  canEditOfflineFollowup,
  isOfflineAllConfirmed,
  isOfflineConclusionSaved,
} from '@/views/demand-review/helpers'
import { t, roleLabel } from '@/views/demand-review/locale'
import {
  downloadFile,
  offlineComplete,
  offlineConclusionSave,
  offlineSave,
  uploadFile,
} from '@/services/demand-review-flow'
import OfflineHandlingFields, {
  buildOfflineHandlingPayload,
} from '@/views/demand-review/components/OfflineHandlingFields'
import './index.scss'

const { TextArea } = Input

const REASON_LABEL_KEY = {
  [OFFLINE_REASON.AGENT_NO_SOLUTION]: 'demandReview.offlineReason.agentNoSolution',
  [OFFLINE_REASON.PLATFORM_UNSUPPORTED]: 'demandReview.offlineReason.platformUnsupported',
  [OFFLINE_REASON.OTHER]: 'demandReview.offlineReason.other',
}

const CONCLUSION_TYPE_LABEL_KEY = {
  [OFFLINE_CONCLUSION_TYPE.INTEGRATED]: 'demandReview.offlineConclusionType.integrated',
  [OFFLINE_CONCLUSION_TYPE.BUSINESS_ABANDONED]:
    'demandReview.offlineConclusionType.businessAbandoned',
  [OFFLINE_CONCLUSION_TYPE.NOT_ELIGIBLE]: 'demandReview.offlineConclusionType.notEligible',
}

const CONCLUSION_TYPE_OPTIONS = Object.keys(CONCLUSION_TYPE_LABEL_KEY).map((value) => ({
  value,
  labelKey: CONCLUSION_TYPE_LABEL_KEY[value],
}))

// 人员展示：姓名优先，回落 eid
function personText(person) {
  if (!person) return PLACEHOLDER
  return person.name || person.eid || PLACEHOLDER
}

function InfoRow({ label, children }) {
  return (
    <div className="offline-info-row">
      <span className="offline-info-label">{label}</span>
      <span className="offline-info-value">{children}</span>
    </div>
  )
}

/**
 * 线下跟进面板（状态「线下跟进中」与终态「已完成（线下）」共用）
 *
 * 自上而下三块：线下跟进信息（可编辑）、线下接入结论（可编辑 + 附件）、完成操作。
 * 「已完成（线下）」下整体只读。方案多方确认不在本面板内，由页面右侧操作卡片渲染
 * （复用 ConclusionConfirmPanel，stage 传 OFFLINE_FOLLOWUP）。
 *
 * @param {object}   props.detail
 * @param {string}   props.jobCode
 * @param {string[]} props.roles    当前登录人的角色
 * @param {object}   props.userInfo 当前登录人（判定是否为跟进人）
 * @param {Function} props.onChanged 任一写操作成功后回调（父级刷新详情）
 */
function OfflineFollowupPanel({ detail, jobCode, roles, userInfo, onChanged }) {
  const handling = (detail && detail.offlineHandling) || {}
  const conclusion = handling.conclusion || {}
  const completed = detail && detail.status === STATUS.OFFLINE_COMPLETED

  const [editing, setEditing] = useState(false)
  const [savingHandling, setSavingHandling] = useState(false)
  const [savingConclusion, setSavingConclusion] = useState(false)
  const [completing, setCompleting] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [handlingForm] = Form.useForm()
  const [conclusionForm] = Form.useForm()
  // 附件本地态：上传即进本列表，随「保存结论」一起以 attachmentFileIds 下发
  const [attachments, setAttachments] = useState([])

  // 详情刷新后同步回显。编辑中不回灌跟进信息表单，避免覆盖用户正在输入的内容
  useEffect(() => {
    setAttachments(Array.isArray(conclusion.attachments) ? conclusion.attachments : [])
    conclusionForm.setFieldsValue({
      type: conclusion.type || undefined,
      description: conclusion.description || '',
    })
  }, [detail])

  const canEdit = canEditOfflineFollowup(detail, roles, userInfo)
  const canComplete = canCompleteOffline(detail, userInfo)
  const conclusionSaved = isOfflineConclusionSaved(detail)
  const allConfirmed = isOfflineAllConfirmed(detail)

  const ownerOption = useMemo(() => {
    const owner = handling.owner
    if (!owner || !owner.eid) return null
    return { value: owner.eid, label: owner.name ? `${owner.eid}(${owner.name})` : owner.eid }
  }, [handling.owner && handling.owner.eid, handling.owner && handling.owner.name])

  const startEdit = () => {
    handlingForm.setFieldsValue({
      reason: handling.reason || undefined,
      otherReason: handling[OFFLINE_OTHER_REASON_FIELD] || '',
      reasonDescription: handling.reasonDescription || '',
      ownerId: (handling.owner && handling.owner.eid) || undefined,
      collaborationRoles: Array.isArray(handling.collaborationRoles)
        ? handling.collaborationRoles
        : [],
    })
    setEditing(true)
  }

  const handleSaveHandling = async () => {
    let values
    try {
      values = await handlingForm.validateFields()
    } catch {
      return
    }
    setSavingHandling(true)
    try {
      const res = await offlineSave({
        jobCode,
        ...buildOfflineHandlingPayload(values),
      })
      if (res && res.code == '0') {
        message.success(t('demandReview.msg.offlineSaveSuccess'))
        setEditing(false)
        onChanged && onChanged()
      } else {
        message.error((res && res.message) || t('demandReview.msg.offlineSaveFailed'))
      }
    } catch {
      message.error(t('demandReview.msg.offlineSaveFailed'))
    } finally {
      setSavingHandling(false)
    }
  }

  // 附件上传：返回 false 阻止 antd 自己发请求，由这里走 requestUpload，
  // 成功后只进本地列表，真正落库在「保存结论」时以 attachmentFileIds 一并下发
  const handleUpload = async (file) => {
    const formData = new FormData()
    formData.append('file', file)
    setUploading(true)
    try {
      const res = await uploadFile(formData)
      const body = res && res.body
      if (res && res.code == '0' && body && body.fileId) {
        setAttachments((prev) => [
          ...prev,
          { fileId: body.fileId, fileName: body.fileName || file.name },
        ])
        message.success(t('demandReview.msg.uploadSuccess'))
      } else {
        message.error((res && res.message) || t('demandReview.msg.uploadFailed'))
      }
    } catch {
      message.error(t('demandReview.msg.uploadFailed'))
    } finally {
      setUploading(false)
    }
    return false
  }

  const handleSaveConclusion = async () => {
    let values
    try {
      values = await conclusionForm.validateFields()
    } catch {
      return
    }
    setSavingConclusion(true)
    try {
      const res = await offlineConclusionSave({
        jobCode,
        type: values.type,
        description: (values.description || '').trim(),
        attachmentFileIds: attachments.map((a) => a.fileId),
      })
      if (res && res.code == '0') {
        message.success(t('demandReview.msg.offlineConclusionSaveSuccess'))
        onChanged && onChanged()
      } else {
        message.error((res && res.message) || t('demandReview.msg.offlineSaveFailed'))
      }
    } catch {
      message.error(t('demandReview.msg.offlineSaveFailed'))
    } finally {
      setSavingConclusion(false)
    }
  }

  const handleComplete = async () => {
    setCompleting(true)
    try {
      const res = await offlineComplete({ jobCode })
      if (res && res.code == '0') {
        message.success(t('demandReview.msg.offlineCompleteSuccess'))
        onChanged && onChanged()
      } else {
        message.error((res && res.message) || t('demandReview.msg.offlineCompleteFailed'))
      }
    } catch {
      message.error(t('demandReview.msg.offlineCompleteFailed'))
    } finally {
      setCompleting(false)
    }
  }

  const renderAttachmentList = (editable) => {
    if (attachments.length === 0) {
      return <span className="c999">{t('demandReview.empty.offlineAttachments')}</span>
    }
    return (
      <div>
        {attachments.map((a) => (
          <div className="offline-attachment-row" key={a.fileId}>
            <PaperClipOutlined className="mr8" />
            <span className="offline-attachment-name">{a.fileName || a.fileId}</span>
            <Button
              type="link"
              size="small"
              icon={<DownloadOutlined />}
              onClick={() => downloadFile(a.fileId)}>
              {t('demandReview.action.download')}
            </Button>
            {editable && (
              <Button
                type="link"
                size="small"
                danger
                icon={<DeleteOutlined />}
                onClick={() =>
                  setAttachments((prev) => prev.filter((it) => it.fileId !== a.fileId))
                }
              />
            )}
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="offline-followup-panel">
      {completed && (
        <Alert
          type="success"
          showIcon
          className="mb16"
          message={t('demandReview.alert.offlineCompleted')}
          description={t('demandReview.hint.offlineReadOnly')}
        />
      )}

      {/* —— 线下跟进信息 —— */}
      <Card
        size="small"
        className="mb16"
        title={
          <Space>
            <span className="fw500">{t('demandReview.section.offlineHandling')}</span>
            {detail && detail.offlineFollowupDays >= 0 && !completed && (
              <Tag color="orange">
                {t('demandReview.label.offlineDays', [detail.offlineFollowupDays])}
              </Tag>
            )}
          </Space>
        }
        extra={
          canEdit && !editing ? (
            <Button size="small" icon={<EditOutlined />} onClick={startEdit}>
              {t('demandReview.action.editOfflineHandling')}
            </Button>
          ) : null
        }>
        {editing ? (
          <>
            <Form form={handlingForm} layout="vertical">
              <OfflineHandlingFields defaultOwnerOption={ownerOption} />
            </Form>
            <Space>
              <Button type="primary" loading={savingHandling} onClick={handleSaveHandling}>
                {t('demandReview.action.saveOfflineHandling')}
              </Button>
              <Button onClick={() => setEditing(false)}>
                {t('demandReview.action.cancelEdit')}
              </Button>
            </Space>
          </>
        ) : (
          <div>
            <InfoRow label={t('demandReview.field.offlineReason')}>
              {handling.reason ? t(REASON_LABEL_KEY[handling.reason] || '') || handling.reason : PLACEHOLDER}
            </InfoRow>
            {handling.reason === OFFLINE_REASON.OTHER && (
              <InfoRow label={t('demandReview.field.offlineOtherReason')}>
                {handling[OFFLINE_OTHER_REASON_FIELD] || PLACEHOLDER}
              </InfoRow>
            )}
            <InfoRow label={t('demandReview.field.offlineReasonDescription')}>
              {handling.reasonDescription || PLACEHOLDER}
            </InfoRow>
            <InfoRow label={t('demandReview.field.offlineOwner')}>
              {personText(handling.owner)}
            </InfoRow>
            <InfoRow label={t('demandReview.field.offlineCollaborationRoles')}>
              {Array.isArray(handling.collaborationRoles) && handling.collaborationRoles.length > 0
                ? handling.collaborationRoles.map((r) => (
                    <Tag key={r}>{roleLabel(r)}</Tag>
                  ))
                : PLACEHOLDER}
            </InfoRow>
            <InfoRow label={t('demandReview.field.offlineTransferredAt')}>
              {handling.transferredAt || PLACEHOLDER}
            </InfoRow>
            <InfoRow label={t('demandReview.field.offlineTransferredBy')}>
              {personText(handling.transferredBy)}
            </InfoRow>
          </div>
        )}
      </Card>

      {/* —— 线下接入结论 —— */}
      <Card
        size="small"
        className="mb16"
        title={<span className="fw500">{t('demandReview.section.offlineConclusion')}</span>}>
        {canEdit ? (
          <>
            {/* 后端口径：改结论会重置已有协作确认，先把代价说清楚再让人改 */}
            <Alert
              type="warning"
              showIcon
              className="mb16"
              message={t('demandReview.hint.offlineConclusionReset')}
            />
            <Form form={conclusionForm} layout="vertical">
              <Form.Item
                name="type"
                label={t('demandReview.field.offlineConclusionType')}
                rules={[
                  {
                    required: true,
                    message: t('demandReview.validate.offlineConclusionTypeRequired'),
                  },
                ]}>
                <Select
                  style={{ maxWidth: 320 }}
                  placeholder={t('demandReview.placeholder.offlineConclusionType')}
                  options={CONCLUSION_TYPE_OPTIONS.map((o) => ({
                    value: o.value,
                    label: t(o.labelKey),
                  }))}
                />
              </Form.Item>
              <Form.Item
                name="description"
                label={t('demandReview.field.offlineConclusionDescription')}>
                <TextArea
                  rows={4}
                  maxLength={REASON_MAX_LEN}
                  showCount
                  placeholder={t('demandReview.placeholder.offlineConclusionDescription', [
                    REASON_MAX_LEN,
                  ])}
                />
              </Form.Item>
              <Form.Item label={t('demandReview.field.offlineAttachments')}>
                <div className="mb8">{renderAttachmentList(true)}</div>
                <Upload showUploadList={false} beforeUpload={handleUpload}>
                  <Button size="small" icon={<UploadOutlined />} loading={uploading}>
                    {t('demandReview.action.uploadAttachment')}
                  </Button>
                </Upload>
              </Form.Item>
            </Form>
            <Button type="primary" loading={savingConclusion} onClick={handleSaveConclusion}>
              {t('demandReview.action.saveOfflineConclusion')}
            </Button>
          </>
        ) : (
          <div>
            <InfoRow label={t('demandReview.field.offlineConclusionType')}>
              {conclusion.type
                ? t(CONCLUSION_TYPE_LABEL_KEY[conclusion.type] || '') || conclusion.type
                : PLACEHOLDER}
            </InfoRow>
            <InfoRow label={t('demandReview.field.offlineConclusionDescription')}>
              {conclusion.description || PLACEHOLDER}
            </InfoRow>
            <InfoRow label={t('demandReview.field.offlineAttachments')}>
              {renderAttachmentList(false)}
            </InfoRow>
            {conclusion.completedAt && (
              <InfoRow label={t('demandReview.field.offlineTransferredAt')}>
                {conclusion.completedAt} · {personText(conclusion.completedBy)}
              </InfoRow>
            )}
          </div>
        )}
      </Card>

      {/* —— 完成线下接入：仅跟进人可点，且需结论已存 + 协作角色全部确认 —— */}
      {!completed && (
        <Card size="small">
          <div className="df aic jcsb">
            {/* 三段式提示，与按钮的 disabled 条件逐一对应：
                前置条件没满足 / 满足但当前人不是跟进人 / 可以点了。
                少了中间那段会出现「提示说可点、按钮却是灰的」 */}
            <span className="c999">
              {!conclusionSaved || !allConfirmed
                ? t('demandReview.hint.offlineCompleteCondition')
                : canComplete
                  ? t('demandReview.hint.offlineConfirmAll')
                  : t('demandReview.hint.offlineCompleteOwnerOnly', [personText(handling.owner)])}
            </span>
            <Button
              type="primary"
              disabled={!canComplete}
              loading={completing}
              onClick={handleComplete}>
              {t('demandReview.action.completeOffline')}
            </Button>
          </div>
        </Card>
      )}
    </div>
  )
}

export default OfflineFollowupPanel
