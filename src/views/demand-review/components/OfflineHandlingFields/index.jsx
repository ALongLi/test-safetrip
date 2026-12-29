import React, { useEffect, useState } from 'react'
import { Form, Input, Select, Spin } from 'antd'
import {
  OFFLINE_COLLABORATION_ROLES,
  OFFLINE_OTHER_REASON_FIELD,
  OFFLINE_REASON,
  OTHER_REASON_MAX_LEN,
  REASON_MAX_LEN,
} from '@/views/demand-review/constants'
import { t, roleLabel } from '@/views/demand-review/locale'
import { queryEmpInfo } from '@/services/demand-create-v2'
import { debounce } from '@/util/common'

const { TextArea } = Input

const REASON_OPTIONS = [
  {
    value: OFFLINE_REASON.AGENT_NO_SOLUTION,
    labelKey: 'demandReview.offlineReason.agentNoSolution',
  },
  {
    value: OFFLINE_REASON.PLATFORM_UNSUPPORTED,
    labelKey: 'demandReview.offlineReason.platformUnsupported',
  },
  { value: OFFLINE_REASON.OTHER, labelKey: 'demandReview.offlineReason.other' },
]

/**
 * 线下跟进信息的表单字段组（转线下原因 / 原因说明 / 跟进人 / 协作角色 / 处理说明）
 *
 * 转线下弹窗（offline/transfer）与线下跟进信息的编辑态（offline/save）字段完全相同，
 * 故抽成一份，两处共用，避免人员搜索与「其他」条件必填逻辑各写一遍。
 * 必须渲染在外层 Form 内部（自身不持有 Form 实例）。
 *
 * @param {{value: string, label: string}} [props.defaultOwnerOption]
 *   跟进人下拉的初始选项。下拉是搜索驱动的，没有这一项时已选中的 ownerId 会显示成裸 eid
 */
function OfflineHandlingFields({ defaultOwnerOption }) {
  const [ownerOptions, setOwnerOptions] = useState([])
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    setOwnerOptions(defaultOwnerOption ? [defaultOwnerOption] : [])
  }, [defaultOwnerOption && defaultOwnerOption.value])

  // 人员搜索（500ms debounce），数据源与加签 / 抄送人一致
  const handleSearch = debounce(async (val) => {
    const keyword = (val || '').trim()
    if (!keyword) return
    setSearching(true)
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
      setOwnerOptions(
        list
          .map((emp) => {
            // ownerId 与详情里的 offlineHandling.owner.eid 同源，取 empCode
            const eid = emp && (emp.empCode || emp.empcode)
            if (!eid) return null
            const name = (emp && (emp.displayName || emp.chineseName || emp.empName)) || ''
            const account = (emp && (emp.account || emp.empAccount)) || ''
            return {
              value: eid,
              label: `${eid}${account ? '-' + account : ''}${name ? '(' + name + ')' : ''}`,
            }
          })
          .filter(Boolean)
      )
    } finally {
      setSearching(false)
    }
  }, 500)

  return (
    <>
      <Form.Item
        name="reason"
        label={t('demandReview.field.offlineReason')}
        rules={[{ required: true, message: t('demandReview.validate.offlineReasonRequired') }]}>
        <Select
          placeholder={t('demandReview.placeholder.offlineReason')}
          options={REASON_OPTIONS.map((o) => ({ value: o.value, label: t(o.labelKey) }))}
        />
      </Form.Item>

      {/* 「其他」原因说明：条件必填，上限与后端口径一致（100 字） */}
      <Form.Item noStyle shouldUpdate={(prev, cur) => prev.reason !== cur.reason}>
        {({ getFieldValue }) =>
          getFieldValue('reason') === OFFLINE_REASON.OTHER ? (
            <Form.Item
              name="otherReason"
              label={t('demandReview.field.offlineOtherReason')}
              rules={[
                {
                  required: true,
                  whitespace: true,
                  message: t('demandReview.validate.offlineOtherReasonRequired'),
                },
              ]}>
              <TextArea
                rows={2}
                maxLength={OTHER_REASON_MAX_LEN}
                showCount
                placeholder={t('demandReview.placeholder.offlineOtherReason', [
                  OTHER_REASON_MAX_LEN,
                ])}
              />
            </Form.Item>
          ) : null
        }
      </Form.Item>

      <Form.Item
        name="ownerId"
        label={t('demandReview.field.offlineOwner')}
        rules={[{ required: true, message: t('demandReview.validate.offlineOwnerRequired') }]}>
        <Select
          showSearch
          filterOption={false}
          placeholder={t('demandReview.placeholder.offlineOwner')}
          notFoundContent={searching ? <Spin size="small" /> : null}
          options={ownerOptions}
          onSearch={handleSearch}
        />
      </Form.Item>

      <Form.Item
        name="collaborationRoles"
        label={t('demandReview.field.offlineCollaborationRoles')}
        rules={[{ required: true, message: t('demandReview.validate.offlineRolesRequired') }]}>
        <Select
          mode="multiple"
          placeholder={t('demandReview.placeholder.offlineCollaborationRoles')}
          options={OFFLINE_COLLABORATION_ROLES.map((r) => ({ value: r, label: roleLabel(r) }))}
        />
      </Form.Item>

      <Form.Item name="reasonDescription" label={t('demandReview.field.offlineReasonDescription')}>
        <TextArea
          rows={3}
          maxLength={REASON_MAX_LEN}
          showCount
          placeholder={t('demandReview.placeholder.offlineReasonDescription', [REASON_MAX_LEN])}
        />
      </Form.Item>
    </>
  )
}

export default OfflineHandlingFields

/**
 * 表单值 → offline/transfer | offline/save 的请求体片段
 * 非「其他」原因不下发原因说明，避免把切换原因前残留的文本带过去。
 * 下发键名取 OFFLINE_OTHER_REASON_FIELD（后端尚未发布该字段，字面量收口在 constants.js）；
 * 表单内部仍用 otherReason 这个名字，它是前端字段名、与后端键解耦
 */
export function buildOfflineHandlingPayload(values) {
  const v = values || {}
  return {
    reason: v.reason,
    ...(v.reason === OFFLINE_REASON.OTHER
      ? { [OFFLINE_OTHER_REASON_FIELD]: (v.otherReason || '').trim() }
      : {}),
    reasonDescription: (v.reasonDescription || '').trim(),
    ownerId: v.ownerId,
    collaborationRoles: Array.isArray(v.collaborationRoles) ? v.collaborationRoles : [],
  }
}
