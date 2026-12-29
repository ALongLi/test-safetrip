import React from 'react'
import { Card, Empty, Collapse, Table } from 'antd'
import { t } from '@/views/demand-review/locale'
import './index.scss'

const ACCESS_DOCS = {
  UNIFIED_GATEWAY: {
    labelKey: 'demandReview.doc.unifiedGateway',
    url: 'https://trip.larkenterprise.com/wiki/B3Axw8NxPi3QZGkXoYGcNg2InJc',
  },
  CP_POINT: {
    labelKey: 'demandReview.doc.cpPoint',
    url: 'https://trip.larkenterprise.com/wiki/DrWewOOBPinLaRkFs96cjWjhnah',
  },
  DEVICE_FINGERPRINT: {
    labelKey: 'demandReview.doc.deviceFingerprint',
    url: 'https://trip.larkenterprise.com/wiki/ZFJEwHb7YiU5aokYkgmcWkEVnBW',
  },
}

const getParamColumns = () => [
  { title: t('demandReview.column.name'), dataIndex: 'name', width: 200, render: (v) => v || '-' },
  { title: t('demandReview.column.path'), dataIndex: 'path', width: 220, render: (v) => v || '-' },
  { title: t('demandReview.column.type'), dataIndex: 'type', width: 90, render: (v) => v || '-' },
  {
    title: t('demandReview.column.required'),
    dataIndex: 'required',
    width: 90,
    render: (v) => (v === true ? t('demandReview.label.yes') : t('demandReview.label.no')),
  },
  { title: t('demandReview.column.desc'), dataIndex: 'desc', width: 200, render: (v) => v || '-' },
  { title: t('demandReview.column.accessRemark'), dataIndex: 'accessRemark', render: (v) => v || '-' },
]

// 递归统计字段数量（含子字段）
function countFields(fields) {
  if (!Array.isArray(fields)) return 0
  return fields.reduce((sum, f) => sum + 1 + countFields(f && f.children), 0)
}

function GuideStep({ index, title, children }) {
  return (
    <div className="guide-step">
      <div className="guide-step-index">{index}</div>
      <div className="guide-step-body">
        <div className="guide-step-title">{title}</div>
        {children && <div className="guide-step-sub">{children}</div>}
      </div>
    </div>
  )
}

function DevGuidePanel({ detail = {} }) {
  const agents = detail.review && Array.isArray(detail.review.agents) ? detail.review.agents : []
  const accessAgents = agents.filter((a) => a && a.accessRiskControl === true)
  const riskParams =
    detail.review && Array.isArray(detail.review.riskParams) ? detail.review.riskParams : []

  if (accessAgents.length === 0) {
    return (
      <Card title={t('demandReview.section.devGuide')} className="mb16">
        <Empty description={t('demandReview.empty.devGuide')} />
      </Card>
    )
  }

  return (
    <Card title={t('demandReview.section.devGuide')} className="mb16">
      <div className="dev-guide">
        {accessAgents.map((agent) => {
          const c = agent.conclusion || {}
          const methods = Array.isArray(c.accessMethods) ? c.accessMethods : []
          const docs = methods.map((m) => ACCESS_DOCS[m]).filter(Boolean)
          const subContracts = Array.isArray(c.subContracts) ? c.subContracts : []
          const subCodes = subContracts.map((s) => s && s.subContractCode).filter(Boolean)
          // 契约参数表取值统一使用 review.riskParams，按子契约归属过滤
          const matchedParams = riskParams.filter((p) => p && subCodes.includes(p.subContractCode))
          const agentParams =
            matchedParams.length > 0
              ? matchedParams
              : accessAgents.length === 1
              ? riskParams
              : []
          const paramItems = agentParams.map((p, idx) => {
            const fields = Array.isArray(p.fields) ? p.fields : []
            const code = p.subContractCode || `param_${idx}`
            return {
              key: code,
              label: t('demandReview.label.subContractFieldCount', [code, countFields(fields)]),
              children:
                fields.length > 0 ? (
                  <>
                    <div className="guide-param-meta">
                      {p.eventPoint ? <span>CP {p.eventPoint}</span> : null}
                      <span>
                        {t('demandReview.label.requestTimingValue', [
                          p.requestTiming || t('demandReview.placeholder.timingEmpty'),
                        ])}
                      </span>
                    </div>
                    <Table
                      size="small"
                      rowKey="path"
                      pagination={false}
                      columns={getParamColumns()}
                      dataSource={fields}
                      scroll={{ x: 'max-content' }}
                      expandable={{ defaultExpandAllRows: true }}
                    />
                  </>
                ) : (
                  <span className="guide-step-muted">{t('demandReview.empty.contractParams')}</span>
                ),
            }
          })

          return (
            <div key={agent.agentCode} className="guide-agent-wrap">
              {accessAgents.length > 1 && (
                <div className="guide-agent-title">🤖 {agent.agentName || agent.agentCode}</div>
              )}

              <GuideStep index={1} title={t('demandReview.guide.step1')}>
                {agent.prdLarkDocUrl ? (
                  <a href={agent.prdLarkDocUrl} target="_blank" rel="noopener noreferrer">
                    {t('demandReview.guide.openSolutionDoc')}
                  </a>
                ) : (
                  <span className="guide-step-muted">{t('demandReview.guide.solutionDocMissing')}</span>
                )}
              </GuideStep>

              <GuideStep index={2} title={t('demandReview.guide.step2')}>
                {docs.length > 0 ? (
                  docs.map((d) => (
                    <div key={d.url}>
                      <a href={d.url} target="_blank" rel="noopener noreferrer">
                        {t('demandReview.guide.openApiDoc', [t(d.labelKey)])}
                      </a>
                    </div>
                  ))
                ) : (
                  <span className="guide-step-muted">
                    {t('demandReview.guide.selectAccessMethodFirst')}
                  </span>
                )}
                {/* <div className="guide-doc-note">
                  注：接网关用「SafeTrip统一接入-接口文档」；接引擎用「SOA2.0接入风控【推荐】」；接设备指纹用「设备指纹查询服务SOA接入」。
                </div> */}
              </GuideStep>

              <GuideStep index={3} title={t('demandReview.guide.step3')}>
                {paramItems.length > 0 ? (
                  <Collapse ghost items={paramItems} />
                ) : (
                  <span className="guide-step-muted">{t('demandReview.empty.contractParams')}</span>
                )}
              </GuideStep>

              <GuideStep index={4} title={t('demandReview.guide.step4')} />
            </div>
          )
        })}
      </div>
    </Card>
  )
}

export default DevGuidePanel
