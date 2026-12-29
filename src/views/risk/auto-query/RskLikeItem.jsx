import React, { useEffect, useRef, useState } from 'react'
import { Card, Descriptions, Input, Tag, Timeline, Typography } from 'antd'
import RskParagraph from './RskParagraph'
import { unionBy } from 'lodash-es'
import RskParagraphTip from './RskParagraphTip'
import { translate } from '@/util/shark'
import { isEnUS } from '@/util'
import { DownOutlined, UpOutlined } from '@ant-design/icons'
import { isCanOption } from '@/components/AuthWrapper'

const RskLikeItem = ({ itemData, roles, oldLink }) => {
  const { children, defautExpanded } = itemData
  console.log(defautExpanded)

  const [expanded, setExpanded] = useState(defautExpanded || false)
  useEffect(() => {
    setExpanded(defautExpanded)
  }, [defautExpanded])
  if (children && children.length > 0) {
    return (
      <div style={{ display: 'flex' }}>
        <div>
          <p style={{ paddingBottom: '12px', color: 'rgba(0,0,0,0.88)' }}>
            {translate('continuouSimilarFold')} {`(${children.length})`}
            <a
              className="ant-typography-expand"
              style={{ marginLeft: '12px' }}
              onClick={() => {
                setExpanded(!expanded)
              }}>
              {expanded ? (
                <>
                  {translate('collapse')}
                  {/* <UpOutlined /> */}
                </>
              ) : (
                <>
                  {translate('expand')}
                  {/* <DownOutlined /> */}
                </>
              )}
            </a>
          </p>
          {expanded && (
            <Timeline
              items={children.map((item) => {
                const {
                  intervened,
                  orderId,
                  eventPoint,
                  category,
                  categoryLabel,
                  contactPerson,
                  handleTipZh,
                  handleTipEn,
                  eventDescZh,
                  eventPointDesc,
                  eventId,
                  eventDescEn,
                  handleTip,
                  eventDesc,
                  riskRemark,
                  receiveTime,
                } = item
                // const handleTip = isEnUS
                //   ? handleTipEn?.filter(Boolean).length > 0
                //     ? handleTipEn?.filter(Boolean)
                //     : handleTipZh?.filter(Boolean)
                //   : handleTipZh?.filter(Boolean)
                const filterHandleTip = handleTip?.filter(Boolean)
                // const eventDesc = isEnUS ? eventDescEn || eventDescZh : eventDescZh

                const formatPerson = unionBy(contactPerson, 'email').filter(
                  (item) => item.name || item.email || item.iq
                )
                const formatRiskRemark = riskRemark.map(({ message }) => message).filter(Boolean)

                let handleTipArrFinal = []
                for (let i = 0; i < filterHandleTip?.length; i++) {
                  if (i !== filterHandleTip.length - 1) {
                    handleTipArrFinal.push(filterHandleTip[i])
                    handleTipArrFinal.push(
                      `\n<span class="ant-divider ant-divider-horizontal"></span>`
                    )
                  } else {
                    handleTipArrFinal.push(filterHandleTip[i])
                  }
                }
                const detailHandleTip = handleTipArrFinal.join('')

                let riskRemarkArrFinal = []
                for (let i = 0; i < formatRiskRemark.length; i++) {
                  if (i !== formatRiskRemark.length - 1) {
                    riskRemarkArrFinal.push(formatRiskRemark[i])
                    riskRemarkArrFinal.push(
                      `\n<span class="ant-divider ant-divider-horizontal"></span>`
                    )
                  } else {
                    riskRemarkArrFinal.push(formatRiskRemark[i])
                  }
                }
                const detailRiskRemark = riskRemarkArrFinal.join('')
                return {
                  color: intervened ? 'blue' : 'gray',
                  children: (
                    <>
                      <div style={{ display: 'flex' }}>
                        <div>
                          <Tag color={intervened ? 'blue' : ''}>{categoryLabel}</Tag>
                        </div>
                        <div>
                          <p
                            style={{
                              paddingBottom: '12px',
                            }}>
                            {receiveTime} <span style={{ paddingLeft: '12px' }}>{eventDesc}</span>
                            {isCanOption(roles, 'FP31578') && eventPoint && (
                              <Typography.Link href={oldLink + eventId} target="_blank">
                                [{eventPoint + '-' + eventPointDesc}]
                              </Typography.Link>
                            )}
                          </p>
                          <Descriptions>
                            {/* {formatPerson.length > 0 && (
                              <Descriptions.Item label={translate('contactPerson')} span={3}>
                                <RskParagraph>
                                  {formatPerson.map(({ name, email, iq }) => {
                                    if (!name && !email && !iq) return null

                                    if (iq) {
                                      return (
                                        <>
                                          {name}({email})
                                          <a href={iq} key={name} target="_blank" rel="noreferrer">
                                            (iQ地址)
                                          </a>
                                          ;
                                        </>
                                      )
                                    }
                                    return (
                                      <>
                                        {name}({email});
                                      </>
                                    )
                                  })}
                                </RskParagraph>
                              </Descriptions.Item>
                            )} */}

                            {detailHandleTip?.length > 0 && (
                              <Descriptions.Item label={translate('handleTip')} span={3}>
                                <RskParagraphTip
                                  type="detail"
                                  data={[detailHandleTip]}></RskParagraphTip>
                              </Descriptions.Item>
                            )}

                            {detailRiskRemark?.length > 0 && (
                              <Descriptions.Item label={translate('riskRemark')} span={3}>
                                <RskParagraphTip
                                  type="detail"
                                  data={[detailRiskRemark]}></RskParagraphTip>
                              </Descriptions.Item>
                            )}
                          </Descriptions>
                        </div>
                      </div>
                    </>
                  ),
                }
              })}
            />
          )}
        </div>
      </div>
    )
  }
  return null
}

export default RskLikeItem
