import React from 'react'
import { t } from '@/views/my/locale'
import './index.scss'

// 三个自动化维度。键与值都取自后端 automationFilter 的约定
// （SafeTripJobQueryRequest.automationFilter，各项 AND 组合，省略表示不限）。
// 卡片 / 紧凑形态用全名，内嵌形态用短名（横排一行，放不下全名）
export const AUTOMATION_DIMENSIONS = [
  { key: 'fullProcess', labelKey: 'demandList.automation.fullProcess', shortKey: 'demandList.automation.fullProcessShort' },
  {
    key: 'productSolution',
    labelKey: 'demandList.automation.productSolution',
    shortKey: 'demandList.automation.productSolutionShort',
  },
  {
    key: 'testCaseGeneration',
    labelKey: 'demandList.automation.testCaseGeneration',
    shortKey: 'demandList.automation.testCaseGenerationShort',
  },
]

// 三值与统计字段、配色的对应。顺序即展示顺序。
// 行级「智能化」列也用同一份（值取自 SafeTripJobQueryResponse.automationLabels），
// 保证面板与列表里同一个值的文案与配色一致
export const AUTOMATION_VALUES = [
  { value: 'YES', labelKey: 'demandList.automation.yes', countField: 'yesCount', tone: 'yes' },
  { value: 'NO', labelKey: 'demandList.automation.no', countField: 'noCount', tone: 'no' },
  { value: 'OTHER', labelKey: 'demandList.automation.other', countField: 'otherCount', tone: 'other' },
]

export const AUTOMATION_VIEWS = { CARD: 'card', COMPACT: 'compact', INLINE: 'inline' }

function pct(n) {
  return Math.round(Number(n) || 0)
}

/**
 * 智能化标记面板
 *
 * 三个维度的自动化统计 + 「点数字即筛选」。统计由后端按「普通条件下全部 V2 需求」算，
 * 不受分页与 automationFilter 影响，所以点数字筛列表时这里的计数不会跟着变。
 *
 * 三种形态（对应原型的三张图）：
 * - card：三列卡片，含大号百分比、「N / M 条判定为「是」」、三段进度条、三个计数块
 * - compact：每行一个维度，百分比 + 进度条 + 计数块
 * - inline：单行，短名 + 小百分比 + 计数块，不带标题行与进度条
 *
 * @param {object}   props.stats   automationStatistics，形如 { [dimKey]: AutomationStatistic }
 * @param {object}   props.value   当前筛选 { [dimKey]: 'YES'|'NO'|'OTHER' }
 * @param {Function} props.onChange(nextValue)
 * @param {string}   props.view
 * @param {Function} props.onViewChange(nextView)
 */
function AutomationMarkPanel({ stats, value, onChange, view, onViewChange }) {
  if (!stats) return null
  const filter = value || {}
  const isInline = view === AUTOMATION_VIEWS.INLINE

  // 点同一个值再点一次即取消该维度的筛选
  const toggle = (dimKey, val) => {
    const next = { ...filter }
    if (next[dimKey] === val) delete next[dimKey]
    else next[dimKey] = val
    onChange && onChange(next)
  }

  const hasFilter = AUTOMATION_DIMENSIONS.some((d) => filter[d.key])

  const renderCounts = (dim, st) => (
    <div className="am-counts">
      {AUTOMATION_VALUES.map((v) => {
        const active = filter[dim.key] === v.value
        return (
          <button
            type="button"
            key={v.value}
            className={`am-count am-count-${v.tone}${active ? ' am-count-active' : ''}`}
            onClick={() => toggle(dim.key, v.value)}>
            <span className={`am-dot am-dot-${v.tone}`} />
            <span className="am-count-label">{t(v.labelKey)}</span>
            <span className="am-count-num">{Number(st[v.countField]) || 0}</span>
          </button>
        )
      })}
    </div>
  )

  // 三段进度条：是 / 否 / 其他 按计数占比分段，总数为 0 时整条留空
  const renderBar = (st) => {
    const total = Number(st.totalCount) || 0
    const seg = (n) => (total > 0 ? `${((Number(n) || 0) / total) * 100}%` : '0%')
    return (
      <div className="am-bar">
        <span className="am-bar-seg am-bar-yes" style={{ width: seg(st.yesCount) }} />
        <span className="am-bar-seg am-bar-no" style={{ width: seg(st.noCount) }} />
        <span className="am-bar-seg am-bar-other" style={{ width: seg(st.otherCount) }} />
      </div>
    )
  }

  const viewLinks = (
    <div className="am-links">
      {hasFilter && (
        <a onClick={() => onChange && onChange({})}>{t('demandList.automation.clearFilter')}</a>
      )}
      {view !== AUTOMATION_VIEWS.CARD && (
        <a onClick={() => onViewChange(AUTOMATION_VIEWS.CARD)}>
          {t('demandList.automation.toCard')}
        </a>
      )}
      {view !== AUTOMATION_VIEWS.COMPACT && (
        <a onClick={() => onViewChange(AUTOMATION_VIEWS.COMPACT)}>
          {t('demandList.automation.toCompact')}
        </a>
      )}
      {view !== AUTOMATION_VIEWS.INLINE && (
        <a onClick={() => onViewChange(AUTOMATION_VIEWS.INLINE)}>
          {t('demandList.automation.toInline')}
        </a>
      )}
    </div>
  )

  // 内嵌形态：单行横排，不带标题。切换入口仍挂在行尾，否则切过来就回不去了
  if (isInline) {
    return (
      <div className="automation-mark automation-mark-inline">
        {AUTOMATION_DIMENSIONS.map((dim) => {
          const st = stats[dim.key]
          if (!st) return null
          return (
            <div className="am-inline-item" key={dim.key}>
              <span className="am-inline-name">{t(dim.shortKey)}</span>
              <span className="am-inline-pct">{pct(st.yesRate)}%</span>
              {renderCounts(dim, st)}
            </div>
          )
        })}
        {viewLinks}
      </div>
    )
  }

  return (
    <div className={`automation-mark automation-mark-${view}`}>
      <div className="am-header">
        <span className="am-title">{t('demandList.automation.panelTitle')}</span>
        <span className="am-subtitle">{t('demandList.automation.panelHint')}</span>
        {viewLinks}
      </div>

      <div className="am-body">
        {AUTOMATION_DIMENSIONS.map((dim) => {
          const st = stats[dim.key]
          if (!st) return null
          return (
            <div className="am-item" key={dim.key}>
              <div className="am-item-head">
                <span className="am-name">{t(dim.labelKey)}</span>
                <span className="am-pct">
                  <b>{pct(st.yesRate)}</b>%
                </span>
              </div>
              {view === AUTOMATION_VIEWS.CARD && (
                <div className="am-desc">
                  {t('demandList.automation.yesSummary', [
                    Number(st.yesCount) || 0,
                    Number(st.totalCount) || 0,
                  ])}
                </div>
              )}
              {renderBar(st)}
              {renderCounts(dim, st)}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default AutomationMarkPanel
