import React, { useEffect, useState } from 'react'
import { Form, Modal, message } from 'antd'
import { t } from '@/views/demand-review/locale'
import { offlineTransfer } from '@/services/demand-review-flow'
import OfflineHandlingFields, {
  buildOfflineHandlingPayload,
} from '@/views/demand-review/components/OfflineHandlingFields'

/**
 * 转线下人工确认弹窗
 *
 * 替代原来点一下就作废的「转线下人工（终止）」：提交走 offline/transfer，
 * 需求不作废、状态变为「线下跟进中」。
 *
 * @param {boolean}  props.open
 * @param {object}   props.detail
 * @param {string}   props.jobCode
 * @param {object}   props.userInfo 当前登录人，跟进人默认填为操作人
 * @param {Function} props.onCancel
 * @param {Function} props.onSuccess 成功后回调（父级刷新详情）
 */
function OfflineTransferModal({ open, detail, jobCode, userInfo, onCancel, onSuccess }) {
  const [form] = Form.useForm()
  const [submitting, setSubmitting] = useState(false)

  // ownerId 取 employeeNo 而不是 userInfo.eid：
  // 后端回填的 offlineHandling.owner.eid 与 userInfo.employeeNo 同源（见 helpers 的 isOfflineOwner），
  // 人员搜索下发的也是 empCode 这一套。用 userInfo.eid 会让「默认自己」转出去的单子
  // 存成另一套标识，回来后判不出跟进人是本人，完成按钮点不了
  const myEmployeeNo = (userInfo && userInfo.employeeNo) || ''
  const myName = (userInfo && (userInfo.displayName || userInfo.name)) || myEmployeeNo
  const defaultOwnerOption = myEmployeeNo ? { value: myEmployeeNo, label: myName } : null

  // 每次打开都重置：取消后再打开不该残留上一次的填写
  useEffect(() => {
    if (!open) return
    form.resetFields()
    form.setFieldsValue({ ownerId: myEmployeeNo || undefined })
  }, [open])

  const handleOk = async () => {
    let values
    try {
      values = await form.validateFields()
    } catch {
      return
    }
    setSubmitting(true)
    try {
      const res = await offlineTransfer({
        jobCode,
        ...buildOfflineHandlingPayload(values),
      })
      if (res && res.code == '0') {
        message.success(t('demandReview.msg.transferOfflineSuccess'))
        onSuccess && onSuccess()
      } else {
        message.error((res && res.message) || t('demandReview.msg.transferOfflineFailed'))
      }
    } catch {
      message.error(t('demandReview.msg.transferOfflineFailed'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      title={t('demandReview.modal.transferOfflineTitle')}
      open={open}
      width={560}
      okText={t('demandReview.modal.transferOfflineOk')}
      cancelText={t('demandReview.modal.transferOfflineCancel')}
      confirmLoading={submitting}
      onCancel={onCancel}
      onOk={handleOk}
      destroyOnClose>
      <div className="c999 mb16">{t('demandReview.hint.transferOffline')}</div>
      <Form form={form} layout="vertical" preserve={false}>
        <OfflineHandlingFields defaultOwnerOption={defaultOwnerOption} />
      </Form>
    </Modal>
  )
}

export default OfflineTransferModal
