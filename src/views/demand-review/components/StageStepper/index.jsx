import React from 'react'
import { Steps } from 'antd'
import { STATUS } from '@/views/demand-review/constants'
import { t } from '@/views/demand-review/locale'

const STEP_STATUSES = [
  STATUS.DRAFT,
  STATUS.AGENT_REVIEWED,
  STATUS.REVIEW_CONCLUSION,
  STATUS.DEV,
  STATUS.TEST,
  STATUS.VERIFY,
  STATUS.COMPLETED,
]

const STEP_LABEL_KEYS = [
  'demandReview.stage.create',
  'demandReview.stage.review',
  'demandReview.stage.conclusion',
  'demandReview.stage.dev',
  'demandReview.stage.test',
  'demandReview.stage.verify',
  'demandReview.stage.completed',
]

// 线下分支的两步，拼在「已走过的在线阶段」之后
const OFFLINE_STEPS = [
  { status: STATUS.OFFLINE_FOLLOWUP, labelKey: 'demandReview.stage.offlineFollowup' },
  { status: STATUS.OFFLINE_COMPLETED, labelKey: 'demandReview.stage.offlineCompleted' },
]

const OFFLINE_STATUSES = [STATUS.OFFLINE_FOLLOWUP, STATUS.OFFLINE_COMPLETED]

/**
 * 阶段步骤条
 *
 * 在线状态下即原有的 7 步主流程。
 * 转线下后换成「已走过的在线阶段 + 线下跟进中 + 已完成（线下）」：线下是主流程的旁支，
 * 接入开发之后的在线阶段不会再走到，继续展示会让人误以为还要往下流转。
 *
 * @param {string} props.status     当前需求状态
 * @param {string} [props.fromStatus] 转线下时的来源状态（detail.offlineHandling.fromStatus），
 *   决定在线阶段截断到哪一步。取不到时只保留「需求创建」一步
 */
function StageStepper({ status, fromStatus }) {
  const isOffline = OFFLINE_STATUSES.includes(status)

  if (isOffline) {
    // 截断到来源状态（含）。来源本身可能已是线下状态（理论上不会，防御性处理）或取不到，
    // 此时回落到只保留第一步，避免 slice(0, 0) 得到空步骤条
    const fromIndex = STEP_STATUSES.indexOf(fromStatus)
    const keep = fromIndex >= 0 ? fromIndex + 1 : 1
    const onlineItems = STEP_LABEL_KEYS.slice(0, keep).map((labelKey) => ({
      title: t(labelKey),
      status: 'finish',
    }))
    const currentIndex = onlineItems.length + OFFLINE_STEPS.findIndex((it) => it.status === status)
    const offlineItems = OFFLINE_STEPS.map((it, idx) => {
      const absolute = onlineItems.length + idx
      return {
        title: t(it.labelKey),
        status:
          absolute < currentIndex ? 'finish' : absolute === currentIndex ? 'process' : 'wait',
      }
    })
    // 已完成（线下）是终态，最后一步落在它上面时整条都算走完
    if (status === STATUS.OFFLINE_COMPLETED) {
      offlineItems.forEach((it) => {
        it.status = 'finish'
      })
    }
    return (
      <div className="mb24">
        <Steps current={currentIndex} items={[...onlineItems, ...offlineItems]} />
      </div>
    )
  }

  const isTerminated = status === STATUS.TERMINATED
  const isCompleted = status === STATUS.COMPLETED
  const currentIndex = isCompleted ? STEP_STATUSES.length - 1 : STEP_STATUSES.indexOf(status)

  const items = STEP_LABEL_KEYS.map((labelKey, idx) => {
    const item = { title: t(labelKey) }
    if (isTerminated) {
      item.status = idx === 0 ? 'error' : 'wait'
    } else if (isCompleted) {
      item.status = 'finish'
    } else if (currentIndex < 0) {
      item.status = 'wait'
    } else if (idx < currentIndex) {
      item.status = 'finish'
    } else if (idx === currentIndex) {
      item.status = 'process'
    } else {
      item.status = 'wait'
    }
    return item
  })

  return (
    <div className="mb24">
      <Steps
        current={currentIndex < 0 ? 0 : currentIndex}
        status={isTerminated ? 'error' : undefined}
        items={items}
      />
    </div>
  )
}

export default StageStepper
