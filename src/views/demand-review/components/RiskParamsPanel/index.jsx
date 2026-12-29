import React from 'react'
import { Card, Table, Tag, Empty } from 'antd'
import { ClockCircleOutlined } from '@ant-design/icons'
import { t } from '@/views/demand-review/locale'

const getColumns = () => [
  { title: t('demandReview.column.name'), dataIndex: 'name', width: 240, render: (v) => v || '-' },
  { title: t('demandReview.column.type'), dataIndex: 'type', width: 100, render: (v) => v || '-' },
  {
    title: t('demandReview.column.required'),
    dataIndex: 'required',
    width: 100,
    render: (v) => (v === true ? t('demandReview.label.yes') : t('demandReview.label.no')),
  },
  { title: t('demandReview.column.desc'), dataIndex: 'desc', width: 200, render: (v) => v || '-' },
  { title: t('demandReview.column.accessRemark'), dataIndex: 'accessRemark', render: (v) => v || '-' },
]

function RiskParamsPanel({ detail = {} }) {
  const params =
    detail.review && Array.isArray(detail.review.riskParams) ? detail.review.riskParams : []

  return (
    <Card title={t('demandReview.section.riskParams')} className="mb16">
      <div style={{ color: '#86909c', marginBottom: 16 }}>
        {t('demandReview.desc.riskParams')}
      </div>
      {params.length === 0 ? (
        <Empty description={t('demandReview.empty.riskParams')} />
      ) : (
        params.map((p, i) => (
          <div
            key={p.subContractCode || i}
            style={{ border: '1px solid #e5e6eb', borderRadius: 8, padding: 16, marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: 12 }}>
              <span style={{ fontWeight: 500, marginRight: 8 }}>
                {t('demandReview.label.contractParamTable')}
              </span>
              <Tag color="blue">{p.subContractCode}</Tag>
              {p.eventPoint && (
                <span style={{ color: '#666', marginRight: 8 }}>CP {p.eventPoint}</span>
              )}
            
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 12px',
                marginBottom: 16,
                background: '#f7f9fc',
                borderRadius: 6,
              }}>
              <span>
                <ClockCircleOutlined style={{ color: '#1677ff', marginRight: 6 }} />
                <span style={{ fontWeight: 500, marginRight: 8 }}>
                  {t('demandReview.label.requestTiming')}
                </span>
                <span style={{ color: '#86909c', fontSize: 12 }}>
                  {t('demandReview.desc.requestTimingReadonly')}
                </span>
              </span>
              <span style={{ color: '#86909c' }}>
                {p.requestTiming || t('demandReview.placeholder.timingEmpty')}
              </span>
            </div>
            <Table
              size="small"
              rowKey="path"
              pagination={false}
              columns={getColumns()}
              dataSource={Array.isArray(p.fields) ? p.fields : []}
              scroll={{ x: 'max-content' }}
              expandable={{ defaultExpandAllRows: true }}
            />
          </div>
        ))
      )}
    </Card>
  )
}

export default RiskParamsPanel
