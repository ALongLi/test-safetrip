import React from 'react'
import { Card } from 'antd'
import { FileTextOutlined } from '@ant-design/icons'
import { t } from '@/views/demand-review/locale'
import './index.scss'

// 出参用例配置地址（测试环境，权限申请默认自动通过）
const CASE_CONFIG_URL = 'http://rsk.tools.fws.qa.nt.ctripcorp.com/caseConfig'

// 操作文档外链：URL 为空时仅展示文档名，不渲染链接
const DOC_LINKS = {
  // 风控测试环境联调指南
  testGuide: 'https://trip.larkenterprise.com/wiki/SS7LwsDrciYwx0kvBRocuuAcnXO',
  // 生产风控白名单申请
  productionWhitelist: 'https://trip.larkenterprise.com/wiki/VtXOwrGCsiekflkddbqcbDtonIh',
}

function GuideStep({ index, title, children }) {
  return (
    <div className="output-case-step">
      <div className="output-case-step-index">{index}</div>
      <div className="output-case-step-body">
        <div className="output-case-step-title">{title}</div>
        {children && <div className="output-case-step-sub">{children}</div>}
      </div>
    </div>
  )
}

function DocLink({ url, name }) {
  if (!url) {
    return (
      <span className="output-case-doc">
        <FileTextOutlined /> {name}
      </span>
    )
  }
  return (
    <a className="output-case-doc" href={url} target="_blank" rel="noopener noreferrer">
      <FileTextOutlined /> {name}
    </a>
  )
}

function OutputCaseGuidePanel({ mode = 'test' }) {
  const isVerify = mode === 'verify'

  return (
    <Card title={t('demandReview.section.outputCaseGuide')} className="mb16">
      <div className="output-case-guide">
        {isVerify ? (
          <>
            <GuideStep index={1} title={t('demandReview.outputCase.applyWhitelist')}>
              <DocLink
                url={DOC_LINKS.productionWhitelist}
                name={t('demandReview.doc.productionWhitelist')}
              />
            </GuideStep>
            <GuideStep index={2} title={t('demandReview.outputCase.requestInProd')}>
              {t('demandReview.outputCase.requestInProdDesc')}
            </GuideStep>
          </>
        ) : (
          <>
            <GuideStep index={1} title={t('demandReview.outputCase.configCase')}>
              <span>
                {t('demandReview.outputCase.linkConfig')}
                <a
                  className="ml4"
                  href={CASE_CONFIG_URL}
                  target="_blank"
                  rel="noopener noreferrer">
                  {CASE_CONFIG_URL}
                </a>
                <span className="output-case-note">
                  {t('demandReview.outputCase.linkConfigNote')}
                </span>
              </span>
            </GuideStep>
            <GuideStep index={2} title={t('demandReview.outputCase.caseDoc')}>
              <DocLink url={DOC_LINKS.testGuide} name={t('demandReview.doc.testEnvGuide')} />
            </GuideStep>
            <GuideStep index={3} title={t('demandReview.outputCase.requestInTest')}>
              {t('demandReview.outputCase.requestInTestDesc')}
            </GuideStep>
          </>
        )}
      </div>
    </Card>
  )
}

export default OutputCaseGuidePanel
