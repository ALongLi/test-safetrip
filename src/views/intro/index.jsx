import React from 'react'
import { Button } from 'antd'
import './index.scss'
import { FileTextOutlined } from '@ant-design/icons'
import { t } from './locale'

// 常用风险标签（风险画像标签页）：分组名 + 各标签外链
const RISK_LABEL_GROUPS = [
  {
    nameKey: 'intro.riskLabel.informationFraud',
    items: [
      {
        textKey: 'intro.riskLabel.informationFraudDevice',
        url: 'http://cdp.bdai.ctripcorp.com/web/dna/label/labelDetail/602050?sourceType=6',
      },
      {
        textKey: 'intro.riskLabel.informationFraudMobile',
        url: 'http://cdp.bdai.ctripcorp.com/web/dna/label/labelDetail/602051?sourceType=6',
      },
      {
        textKey: 'intro.riskLabel.informationFraudUser',
        url: 'http://cdp.bdai.ctripcorp.com/web/dna/label/labelDetail/602049?sourceType=6',
      },
      {
        textKey: 'intro.riskLabel.informationFraudEmail',
        url: 'http://cdp.bdai.ctripcorp.com/web/dna/label/labelDetail/602052?sourceType=6',
      },
    ],
  },
  {
    nameKey: 'intro.riskLabel.financialFraud',
    items: [
      {
        textKey: 'intro.riskLabel.financialFraudComplaint',
        url: 'http://cdp.bdai.ctripcorp.com/web/dna/label/labelDetail/602039?sourceType=6',
      },
      {
        textKey: 'intro.riskLabel.financialFraudUser',
        url: 'http://cdp.bdai.ctripcorp.com/web/dna/label/labelDetail/602029?sourceType=6',
      },
    ],
  },
  {
    nameKey: 'intro.riskLabel.financialCrowdsource',
    items: [
      {
        textKey: 'intro.riskLabel.financialCrowdsourceUser',
        url: 'http://cdp.bdai.ctripcorp.com/web/dna/label/labelDetail/602042?sourceType=6',
      },
      {
        textKey: 'intro.riskLabel.financialCrowdsourceOrder',
        url: 'http://cdp.bdai.ctripcorp.com/web/dna/label/labelDetail/602036?sourceType=6',
      },
    ],
  },
  {
    nameKey: 'intro.riskLabel.financialScalper',
    items: [
      {
        textKey: 'intro.riskLabel.financialScalperAccount',
        url: 'http://cdp.bdai.ctripcorp.com/web/dna/label/labelDetail/602037?sourceType=6',
      },
    ],
  },
  {
    nameKey: 'intro.riskLabel.hotelAgency',
    items: [
      {
        textKey: 'intro.riskLabel.hotelAgencyMerged',
        url: 'https://cdp.bdai.ctripcorp.com/web/dna/label/labelDetail/701004',
      },
    ],
  },
  {
    nameKey: 'intro.riskLabel.fakeHotel',
    items: [
      {
        textKey: 'intro.riskLabel.fakeHotelLabel',
        url: 'https://cdp.bdai.ctripcorp.com/web/dna/label/labelDetail/602035?sourceType=6',
      },
    ],
  },
  {
    nameKey: 'intro.riskLabel.airTicketAgency',
    items: [
      {
        textKey: 'intro.riskLabel.airTicketAgencyLabel',
        url: 'https://cdp.bdai.ctripcorp.com/web/dna/label/labelDetail/8673',
      },
    ],
  },
  {
    nameKey: 'intro.riskLabel.ticketAgency',
    items: [
      {
        textKey: 'intro.riskLabel.ticketAgencyLabel',
        url: 'https://cdp.bdai.ctripcorp.com/web/dna/label/labelDetail/8681',
      },
    ],
  },
  {
    nameKey: 'intro.riskLabel.businessTravelFraud',
    items: [
      {
        textKey: 'intro.riskLabel.businessTravelFraudDevice',
        url: 'https://cdp.bdai.ctripcorp.com/web/dna/label/labelDetail/602025?sourceType=6',
      },
      {
        textKey: 'intro.riskLabel.businessTravelFraudMobile',
        url: 'https://cdp.bdai.ctripcorp.com/web/dna/label/labelDetail/602026?sourceType=6',
      },
      {
        textKey: 'intro.riskLabel.businessTravelFraudUser',
        url: 'https://cdp.bdai.ctripcorp.com/web/dna/label/labelDetail/602024?sourceType=6',
      },
      {
        textKey: 'intro.riskLabel.businessTravelFraudEmail',
        url: 'https://cdp.bdai.ctripcorp.com/web/dna/label/labelDetail/602027?sourceType=6',
      },
    ],
  },
  {
    nameKey: 'intro.riskLabel.businessTravelTransOrder',
    items: [
      {
        textKey: 'intro.riskLabel.businessTravelTransOrderDevice',
        url: 'https://cdp.bdai.ctripcorp.com/web/dna/label/labelDetail/602019?sourceType=6',
      },
      {
        textKey: 'intro.riskLabel.businessTravelTransOrderMobile',
        url: 'https://cdp.bdai.ctripcorp.com/web/dna/label/labelDetail/602020?sourceType=6',
      },
      {
        textKey: 'intro.riskLabel.businessTravelTransOrderUser',
        url: 'https://cdp.bdai.ctripcorp.com/web/dna/label/labelDetail/602018?sourceType=6',
      },
      {
        textKey: 'intro.riskLabel.businessTravelTransOrderEmail',
        url: 'https://cdp.bdai.ctripcorp.com/web/dna/label/labelDetail/602021?sourceType=6',
      },
    ],
  },
]

function Index({ pagename }) {
  // pagename 与 TransKey 后缀一一对应：intro / decisonEngine / riskProfileLabel
  const key = (category) => `intro.${category}.${pagename}`

  return (
    <div className="intro-container">
      {/* 上方整体介绍 */}
      <div className="top-intro-container">
        <div className="title">{t(key('title'))}</div>
        <div className="intro-text">{t(key('summary'))}</div>
        <div className="btn-container">
          {pagename == 'intro' ? (
            <Button
              type="primary"
              onClick={() => {
                window.open('https://trip.larkenterprise.com/wiki/B3Axw8NxPi3QZGkXoYGcNg2InJc')
              }}>
              {t('intro.action.apiDoc')}
            </Button>
          ) : pagename == 'decisonEngine' ? (
            <Button
              type="primary"
              onClick={() => {
                window.open('http://nse.risk.ctripcorp.com/')
              }}>
              {t('intro.action.enterEnginePlatform')}
            </Button>
          ) : (
            <Button
              type="primary"
              onClick={() => {
                window.open('https://cdp.bdai.ctripcorp.com/web/dna/label/otherLabels')
              }}>
              {t('intro.action.enterRiskProfileLabel')}
            </Button>
          )}
          <Button
            type="default"
            style={{ marginLeft: '30px' }}
            onClick={() => {
              pagename == 'riskProfileLabel'
                ? window.open('https://c.ctrip.cn/s/e/TR034453')
                : window.open(
                    'https://applink.feishu.cn/client/chat/open?openId=ou_dd1786d589d33595c472f4b0a7f82969',
                    '_blank'
                  )
              // window.open('https://c.ctrip.cn/s/e/TR037140')
            }}
            icon={
              <img
                alt=""
                style={{ width: 18, height: 18 }}
                src="https://dimg04.fx.ctripcorp.com/images/1id5g12000o5df9863AC9.png"
              />
            }>
            {t('intro.action.consult')}
          </Button>
        </div>
      </div>

      {/*产品介绍 + 相关文档 */}
      <div className="bottom-intro-container">
        {/* 产品介绍 */}
        <div className="product-introduction">
          <div className="product-title">
            <div className="title-before"> </div>
            <div className="title-text">{t('intro.section.productIntroduction')}</div>
          </div>
          <div className="product-content">{t(key('productIntro'))}</div>

          {pagename == 'decisonEngine' && (
            <div>
              <div className="question-feedback-title">{t('intro.section.techMetrics')}</div>
              <div className="question-feedback-content">
                <div>{t('intro.metric.throughput')}</div>
                <div>{t('intro.metric.disasterRecovery')}</div>
                <div>{t('intro.metric.monitor')}</div>
                <div>{t('intro.metric.realtimeModel')}</div>
              </div>
              <div className="question-feedback-title">{t('intro.section.productExample')}</div>
              <img
                className="product-example-img"
                src="https://images3.c-ctrip.com/risk/safetrip/20240714/example_1.png"
              />
              <img
                className="product-example-img"
                src="https://images3.c-ctrip.com/risk/safetrip/20240714/example_2.png"
              />
              <img
                className="product-example-img"
                src="https://images3.c-ctrip.com/risk/safetrip/20240714/example_3.png"
              />
            </div>
          )}

          {pagename == 'riskProfileLabel' && (
            <div>
              <div className="question-feedback-title">{t('intro.section.commonRiskLabels')}</div>
              <div className="question-feedback-content">
                {RISK_LABEL_GROUPS.map((group, idx) => (
                  <div key={group.nameKey}>
                    <span>{idx + 1}、</span>
                    {t(group.nameKey)}：
                    {group.items.map((item, i) => (
                      <React.Fragment key={item.url}>
                        <a
                          onClick={() => {
                            window.open(item.url)
                          }}>
                          {t(item.textKey)}
                        </a>
                        {i < group.items.length - 1 ? '、' : ''}
                      </React.Fragment>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="question-feedback-title">{t('intro.section.feedback')}</div>
          <div className="question-feedback-content">{t('intro.feedback.content')}</div>
        </div>

        {/* 相关文档 */}
        <div className="document-container">
          <div className="product-title">
            <div className="title-before"> </div>
            <div className="title-text">{t('intro.section.relatedDocs')}</div>
          </div>
          <div className="document-link">
            <FileTextOutlined style={{ color: 'rgba(128, 128, 128, 0.8)' }} />
            {pagename == 'intro' ? (
              <a
                className="document-text"
                href="https://trip.larkenterprise.com/wiki/B3Axw8NxPi3QZGkXoYGcNg2InJc">
                {t('intro.doc.api')}
              </a>
            ) : pagename == 'decisonEngine' ? (
              <a
                className="document-text"
                href="https://trip.larkenterprise.com/wiki/DrWewOOBPinLaRkFs96cjWjhnah">
                {t('intro.doc.riskAccessApi')}
              </a>
            ) : (
              <a
                className="document-text"
                href="http://contract.mobile.flight.ctripcorp.com/#/operation-detail/18075/3/getUserRisk?lang=zh-CN">
                {t('intro.doc.riskProfileLabelApi')}
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Index
