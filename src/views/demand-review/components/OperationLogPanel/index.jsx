import React from 'react'
import { Card, Timeline, Spin, Alert, Empty } from 'antd'
import { t } from '@/views/demand-review/locale'
import { getLogModifyReason } from '@/views/demand-review/helpers'
import { isEnUS } from '@/util'

function OperationLogPanel({ logState }) {
  const { loading, error, list } = logState || {}

  if (loading) {
    return (
      <Card title={t('demandReview.section.operationLog')}>
        <div className="df jcc aic pt40 pb40">
          <Spin />
        </div>
      </Card>
    )
  }

  if (error) {
    return (
      <Card title={t('demandReview.section.operationLog')}>
        <Alert type="error" message={t('demandReview.msg.logLoadFailed')} showIcon />
      </Card>
    )
  }

  if (!Array.isArray(list) || list.length === 0) {
    return (
      <Card title={t('demandReview.section.operationLog')}>
        <Empty description={t('demandReview.empty.operationLog')} />
      </Card>
    )
  }


  // 三方确认补充的评审内容：产品/策略哪个存在取哪个，都没有则不展示
  const getReviewContent = (log) => {
    const ctx = log && log.stageContext
    if (!ctx) return ''
    return ctx.productReviewContent || ctx.strategyReviewContent || ''
  }

  return (
    <Card title={t('demandReview.section.operationLog')}>
      <Timeline
        items={list.map((log, idx) => ({
          key: log.operateAt,
          children: (
            <div>
              <div className="fw500">{isEnUS?log.titleEn|| log.title: log.title}</div>
              {getReviewContent(log) && (
                <div
                  className="mt4"
                  style={{ color: '#595959', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                  {getReviewContent(log)}
                </div>
              )}
              {getLogModifyReason(log) && (
                <div
                  className="mt4"
                  style={{ color: '#595959', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                  {t('demandReview.label.modifyReason', [getLogModifyReason(log)])}
                </div>
              )}
              <div className="mt4">
                <span className="mr16">{t('demandReview.label.operator', [log.operator || '-'])}</span>
                <span>
                  {t('demandReview.label.operateAt', [
                    log.operateAt 
                  ])}
                </span>
              </div>
            </div>
          ),
        }))}
      />
    </Card>
  )
}

export default OperationLogPanel
