import { isCanOption } from '@/components/AuthWrapper'
import { getEnv } from '@/util'
import { translate } from '@/util/shark'
import { InfoCircleOutlined } from '@ant-design/icons'
import { Card, Descriptions, Tag, Typography } from 'antd'
import { unionBy } from 'lodash-es'
import { connect } from 'react-redux'
import RskLikeItem from './RskLikeItem'
import RskParagraphTip from './RskParagraphTip'
const env = getEnv()

const RskQueryItem = ({ itemData, roles }) => {
  const {
    intervened,
    orderId,
    orderType,
    orderTypeLabel,
    eventId,
    eventPoint,
    eventPointDesc,
    category,
    categoryLabel,
    contactPerson,
    handleTipZh,
    handleTipEn,

    handleTip,
    eventDesc,
    riskType,
    riskRemark,
    receiveTime,
    merge,
  } = itemData
  // const handleTip = isEnUS
  //   ? handleTipEn?.filter(Boolean).length > 0
  //     ? handleTipEn?.filter(Boolean)
  //     : handleTipZh?.filter(Boolean)
  //   : handleTipZh?.filter(Boolean)
  const filterHandleTip = handleTip?.filter(Boolean)

  const formatPerson = unionBy(contactPerson, 'email').filter(
    (item) => item.name || item.email || item.iq
  )

  const formatRiskRemark = riskRemark.map(({ message }) => message).filter(Boolean)
  if (merge) {
    return (
      <Card
        title={
          <>
            <span>
              {translate('checkTime')} ：{receiveTime[0]}
            </span>
            <span style={{ marginLeft: '42px' }}>
              {translate('common-orderId')} ：{orderId}
            </span>
            <span style={{ marginLeft: '42px' }}>
              {translate('common-orderType')}：{orderTypeLabel}
            </span>
          </>
        }
        extra={
          intervened ? (
            <a href={'/risk/auto-query?orderId=' + orderId} target="_blank" rel="noreferrer">
              {translate('viewDetails')}
            </a>
          ) : null
        }>
        <Descriptions>
          {intervened ? (
            eventDesc.length > 1 ? (
              <>
                {/* 有多条事件描述时 */}
                <Descriptions.Item label={translate('intervenEvent')} span={3}>
                  {/* 多个 */}
                  <Tag color={'blue'}>{categoryLabel}</Tag>
                  <span style={{ color: 'rgba(0, 0, 0, 0.68)' }}>
                    <InfoCircleOutlined
                      style={{ marginLeft: '4px', color: '#1890ff', marginRight: '4px' }}
                    />
                    {translate('multiItemTip')}
                  </span>
                </Descriptions.Item>
              </>
            ) : (
              <>
                {/* 只有一条事件描述时 */}
                <Descriptions.Item label={translate('intervenEvent')} span={3}>
                  <Tag color={'blue'}>{categoryLabel}</Tag>
                  {eventDesc[0]}
                </Descriptions.Item>
                {filterHandleTip?.length > 0 && (
                  <Descriptions.Item label={translate('handleTip')} span={3}>
                    <RskParagraphTip type="detail" data={filterHandleTip}></RskParagraphTip>
                  </Descriptions.Item>
                )}

                {formatRiskRemark?.length > 0 && (
                  <Descriptions.Item label={translate('riskRemark')} span={3}>
                    <RskParagraphTip
                      type="detail"
                      dataType="riskRemark"
                      data={formatRiskRemark}></RskParagraphTip>
                  </Descriptions.Item>
                )}
              </>
            )
          ) : (
            <Descriptions.Item label={translate('rskIntervened')}>
              <Tag color={'default'}>{translate('common-not')}</Tag>
            </Descriptions.Item>
          )}

          {/* <Descriptions.Item label={translate('rskIntervened')}>
            <Tag color={intervened ? 'blue' : 'default'}>
              {intervened ? translate('common-yes') : translate('common-not')}
            </Tag>
          </Descriptions.Item>

          {formatPerson.length > 0 && (
            <Descriptions.Item label={translate('contactPerson')} span={3}>
              <RskParagraphTip
                type="detail"
                dataType="contactPerson"
                data={formatPerson}></RskParagraphTip>
            </Descriptions.Item>
          )} */}

          {/* {filterHandleTip?.length > 0 && (
            <Descriptions.Item label={translate('handleTip')} span={3}>
              <RskParagraphTip type="detail" data={filterHandleTip}></RskParagraphTip>
            </Descriptions.Item>
          )}

          {formatRiskRemark?.length > 0 && (
            <Descriptions.Item label={translate('riskRemark')} span={3}>
              <RskParagraphTip
                type="detail"
                dataType="riskRemark"
                data={formatRiskRemark}></RskParagraphTip>
            </Descriptions.Item>
          )} */}
        </Descriptions>
      </Card>
    )
  }

  let handleTipArrFinal = []
  // let str = '1stLine\n2ndLine 2ndLine 2ndLine 2ndLine 2ndLine 2ndLine\n3thLine\n4thLine\n5thLine'
  // handleTip[0] =
  //   '1stLine\n2ndLine 2ndLine 2ndLine 2ndLine 2ndLine 2ndLine\n3thLine\n4thLine\n5thLine'
  // handleTip.forEach((item, index) => {
  //   handleTipArrFinal.push(item)
  // })
  for (let i = 0; i < filterHandleTip?.length; i++) {
    if (i !== filterHandleTip.length - 1) {
      handleTipArrFinal.push(filterHandleTip[i])
      handleTipArrFinal.push(`\n<span class="ant-divider ant-divider-horizontal"></span>`)
    } else {
      handleTipArrFinal.push(filterHandleTip[i])
    }
  }
  const detailHandleTip = handleTipArrFinal.join('')

  let riskRemarkArrFinal = []
  // let str = '1stLine\n2ndLine 2ndLine 2ndLine 2ndLine 2ndLine 2ndLine\n3thLine\n4thLine\n5thLine'
  // handleTip[0] =
  //   '1stLine\n2ndLine 2ndLine 2ndLine 2ndLine 2ndLine 2ndLine\n3thLine\n4thLine\n5thLine'
  // handleTip.forEach((item, index) => {
  //   handleTipArrFinal.push(item)
  // })
  for (let i = 0; i < formatRiskRemark.length; i++) {
    if (i !== formatRiskRemark.length - 1) {
      riskRemarkArrFinal.push(formatRiskRemark[i])
      riskRemarkArrFinal.push(`\n<span class="ant-divider ant-divider-horizontal"></span>`)
    } else {
      riskRemarkArrFinal.push(formatRiskRemark[i])
    }
  }

  const detailRiskRemark = riskRemarkArrFinal.join('')

  //
  let oldLink = 'http://nse.fat78.qa.nt.ctripcorp.com/event-query/detailsView?eventId='

  if (env == 'pro') {
    oldLink = 'http://nse.risk.ctripcorp.com/event-query/detailsView?eventId='
  }
  return (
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
          {/* FP31578 */}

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
                        <a href={iq} target="_blank" rel="noreferrer">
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
              <RskParagraphTip type="detail" data={[detailHandleTip]}></RskParagraphTip>
            </Descriptions.Item>
          )}

          {detailRiskRemark?.length > 0 && (
            <Descriptions.Item label={translate('riskRemark')} span={3}>
              <RskParagraphTip type="detail" data={[detailRiskRemark]}></RskParagraphTip>
            </Descriptions.Item>
          )}
          {/* {formatRiskRemark?.length > 0 && (
            <Descriptions.Item label={translate('riskRemark')} span={3}>
              {formatRiskRemark?.map((message) => {
                return <>{message};</>
              })}
            </Descriptions.Item>
          )} */}
        </Descriptions>
        <RskLikeItem itemData={itemData} roles={roles} oldLink={oldLink}></RskLikeItem>
      </div>
    </div>
  )
}

function mapStateToProps(state) {
  const {
    userInfo: { permissions },
  } = state
  return { roles: permissions }
}
export default connect(mapStateToProps)(RskQueryItem)
// export default RskQueryItem
