import React from 'react'
import { Card, Empty, Tag } from 'antd'
import { FileTextOutlined, LinkOutlined, LockOutlined } from '@ant-design/icons'
import { t } from '@/views/demand-review/locale'

const BLOCK_STYLE = {
  border: '1px solid #e5e6eb',
  borderRadius: 8,
  padding: 16,
  marginBottom: 12,
}

/**
 * 评审结论阶段的 PRD 汇总
 *
 * @param {object}  props.detail
 * @param {boolean} props.showInternalPrd 是否展示风控内部产品 PRD。
 *   由页面按「阶段 + 角色」判定后传入（当前仅评审结论阶段 + 非纯业务角色），
 *   面板自己不读 status / roles —— 同一面板在上线阶段也会渲染，那里不展示内部方案
 */
function PrdSummaryPanel({ detail = {}, showInternalPrd = false }) {
  const agents = detail.review && Array.isArray(detail.review.agents) ? detail.review.agents : []
  const accessAgents = agents.filter((a) => a && a.accessRiskControl === true)

  return (
    <Card title={t('demandReview.section.prdSummary')} className="mb16">
      <div style={{ color: '#86909c', marginBottom: 16 }}>
        {t('demandReview.desc.prdSummary')}
      </div>
      {accessAgents.length === 0 ? (
        <Empty description={t('demandReview.empty.noPrd')} />
      ) : (
        accessAgents.map((agent, idx) => {
          // agentCode 后端非必填且可能重复，单用它做 key 会让两个同码 agent 互相覆盖
          const key = `${agent.agentCode || 'AGENT'}#${idx}`
          const internalPrdUrl = String(agent.internalPrdLarkDocUrl || '').trim()
          return (
            <React.Fragment key={key}>
              <div style={BLOCK_STYLE}>
                <div style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}>
                  <FileTextOutlined style={{ color: '#1677ff', marginRight: 8 }} />
                  <span style={{ fontWeight: 500 }}>{agent.agentName || agent.agentCode}</span>
                  <Tag color="blue" style={{ marginLeft: 8 }}>
                    PRD
                  </Tag>
                </div>
                <div style={{ color: '#86909c', fontSize: 12, marginBottom: 8 }}>
                  {t('demandReview.desc.prdGenerateCondition')}
                </div>
                {agent.prdLarkDocUrl ? (
                  <a href={agent.prdLarkDocUrl} target="_blank" rel="noopener noreferrer">
                    <LinkOutlined /> {t('demandReview.action.openPrdLarkDoc')}
                  </a>
                ) : (
                  <span style={{ color: '#999' }}>{t('demandReview.prd.notGenerated')}</span>
                )}
              </div>
              {/* 风控内部产品 PRD 单独成块，紧跟在该 agent 的外部 PRD 块之后。
                  链接为空时不渲染该块：只有 Agent 返回了两份产品方案才额外展示 */}
              {showInternalPrd && internalPrdUrl && (
                <div style={BLOCK_STYLE}>
                  <div style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}>
                    <LockOutlined style={{ color: '#ff7d00', marginRight: 8 }} />
                    <span style={{ fontWeight: 500 }}>
                      {agent.agentName || agent.agentCode}
                    </span>
                    <Tag color="orange" style={{ marginLeft: 8 }}>
                      {t('demandReview.label.internalPrdTag')}
                    </Tag>
                  </div>
                  <div style={{ color: '#86909c', fontSize: 12, marginBottom: 8 }}>
                    {t('demandReview.desc.internalPrd')}
                  </div>
                  <a href={internalPrdUrl} target="_blank" rel="noopener noreferrer">
                    <LinkOutlined /> {t('demandReview.action.openInternalPrdDoc')}
                  </a>
                </div>
              )}
            </React.Fragment>
          )
        })
      )}
    </Card>
  )
}

export default PrdSummaryPanel
