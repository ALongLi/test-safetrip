import React, { useState, useMemo } from 'react'
import { Card, List, Tag, Button, Empty, message } from 'antd'
import { filterScriptChanges, canQaVerifyConfirm } from '@/views/demand-review/helpers'
import { ROLE } from '@/views/demand-review/constants'
import { t } from '@/views/demand-review/locale'

function ScriptChangePanel({ detail, roles, jobCode, onConfirmedChange }) {
  // 收集所有 agents 的 complaintHandling
  const allComplaintHandling = useMemo(() => {
    if (!detail || !detail.review || !Array.isArray(detail.review.agents)) return []
    return detail.review.agents.flatMap((a) => a.complaintHandling || [])
  }, [detail])

  // 筛选 needAdjust === true 的接入点
  const needAdjustItems = useMemo(() => filterScriptChanges(allComplaintHandling), [allComplaintHandling])

  // 本地确认状态（key: eventPoint）
  const [confirmedMap, setConfirmedMap] = useState(() => {
    const map = {}
    needAdjustItems.forEach((item) => {
      if (item.qaConfirmed) {
        map[item.eventPoint] = true
      }
    })
    return map
  })

  const isQaApprover = Array.isArray(roles) && roles.includes(ROLE.REVIEWER_QA)

  // QA 逐条确认
  const handleConfirm = (item) => {
    setConfirmedMap((prev) => ({ ...prev, [item.eventPoint]: true }))
    onConfirmedChange && onConfirmedChange()
  }

  if (needAdjustItems.length === 0) {
    return (
      <Card title={t('demandReview.section.scriptChange')}>
        <Empty description={t('demandReview.empty.scriptChange')} />
      </Card>
    )
  }

  return (
    <Card title={t('demandReview.section.scriptChange')}>
      <List
        dataSource={needAdjustItems}
        renderItem={(item) => {
          const isConfirmed = confirmedMap[item.eventPoint] || item.qaConfirmed
          return (
            <List.Item
              actions={[
                isConfirmed ? (
                  <Tag color="green" key="confirmed">
                    {t('demandReview.confirm.confirmed')}
                  </Tag>
                ) : isQaApprover ? (
                  <Button
                    key="confirm"
                    type="primary"
                    size="small"
                    onClick={() => handleConfirm(item)}
                  >
                    {t('demandReview.action.confirm')}
                  </Button>
                ) : null,
              ].filter(Boolean)}
            >
              <List.Item.Meta
                title={<span>{t('demandReview.label.accessPoint', [item.eventPoint || '-'])}</span>}
                description={
                  <div>
                    {Array.isArray(item.scriptGroups) && item.scriptGroups.length > 0 ? (
                      item.scriptGroups.map((sg, idx) => (
                        <div key={sg.groupId || idx} className="mb4">
                          <div>{t('demandReview.label.script', [sg.scriptCn || '-'])}</div>
                        </div>
                      ))
                    ) : (
                      <span>-</span>
                    )}
                  </div>
                }
              />
            </List.Item>
          )
        }}
      />
    </Card>
  )
}

export default ScriptChangePanel
