import React, { useState, useMemo, useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { CaretUpOutlined } from '@ant-design/icons'
import { Card, Row, Col, Descriptions, Table } from 'antd'
import ProDescriptions from 'csr!@ant-design/pro-descriptions'
import { Progress } from '@/components/Demand'
import { getFetchUrl } from '@/config/serviceUrl'
import { BackAppEnum } from '@/config/enum'
import { getEnv } from '@/util/env'
import {formatThousStr} from '@/util/common'
import { logQuery } from '@/services/demand-detail'
import './index.scss'
import './index.ctc.css'

export default function Index(props) {
  const {
    goto,
    query: { id },
    detail = {},
  } = props
  const { enumMap, userInfo,reviewUser } = useSelector(({ enumList, userInfo, enumMap,reviewUser }) => {
    return { enumList, userInfo, enumMap,reviewUser }
  })
  const [logSource, setLogSource] = useState([])
  useEffect(() => {
    const getLog = async () => {
      const result = await logQuery(detail.jobCode)
      if (result.code == '0') {
        setLogSource(result.body)
      }
    }
    getLog()
  }, [])
  const actionRef = useRef()
  const renderActivitie = () => {
    return detail.subActivities?.map((item, index) => {
      return (
        <div className="scene-item" key={item.code}>
          <div className="h46 bgc00000005 p5 df aic jcsb mb24">
            <div>
              <CaretUpOutlined />
              <span className="ml5">子场景{index + 1}</span>
            </div>
          </div>
          <Row gutter={[16, 16]} className="pl10">
            <Col span={12}>
              <span>营销规则类型:</span>
              <span>{enumMap.ActivityType[item.activityType]}</span>
            </Col>
            <Col span={12}>
              <span>配置平台:</span>
              <span>{enumMap.ActivityPlatform[item.activityPlatform]}</span>
            </Col>
            <Col span={12}>
              <span>子活动ID:</span>
              <span>{item.activityId}</span>
            </Col>
            <Col span={12}>
              <span>子活动名称:</span>
              <span>{item.activityName}</span>
            </Col>
            <Col span={12}>
              <span>时间范围:</span>
              <span>
                {item.activityStartTime}至{item.activityEndTime}
              </span>
            </Col>
            {item.activityType != '11' ? (
              <>
                <Col span={12}>
                  <span>参与门槛:</span>
                  <span>{enumMap.ParticipateCondition[item.participateCondition]}</span>
                </Col>

                <Col span={12}>
                  <span>是否要求实名:</span>
                  <span>{item.isRealName ? '是' : '否'}</span>
                </Col>
                <Col span={24}>
                  <span className="mr10">业务侧自行限制纬度:</span>
                  <span className="mr10">{item.limitType?.join(',')}</span>
                  <span className="mr10">周期:{enumMap.LimitPeriod[item.limitPeriod]}</span>
                  <span className="mr10">只能参与:{item.limitCount}次</span>
                </Col>
              </>
            ) : (
              <>
                <Col span={12}>
                  <span>邀请人是否实名:</span>
                  <span>{item.isRealName ? '是' : '否'}</span>
                </Col>
                <Col span={12}>
                  <span>邀请人参与门槛:</span>
                  <span>{enumMap.ParticipateCondition[item.participateCondition]}</span>
                </Col>

                <Col span={24}>
                  <span className="mr10">业务侧自行限制纬度:</span>
                  <span className="mr10">{item.limitType?.join(',')}</span>
                  <span className="mr10">{enumMap.LimitPeriod[item.limitPeriod]}</span>
                  <span className="mr10">邀请人发起:{item.limitCount}次</span>
                </Col>

                <Col span={12}>
                  <span>被邀请人是否实名:</span>
                  <span>{item.subIsRealName ? '是' : '否'}</span>
                </Col>
                <Col span={12}>
                  <span>被邀请人参与门槛:</span>
                  <span>{enumMap.ParticipateCondition[item.subParticipateCondition]}</span>
                </Col>
                <Col span={24}>
                  <span className="mr10">业务侧自行限制纬度:</span>
                  <span className="mr10">{item.subLimitType?.join(',')}</span>
                  <span className="mr10">{enumMap.LimitPeriod[item.subLimitPeriod]}</span>
                  <span className="mr10">被邀请人发起:{item.subLimitCount}次</span>
                </Col>
              </>
            )}
            {item.activityType == '6' && (
              <Col span={24}>
                <span className="">奖励上限:</span>
                <span className="ml10">
                  用户最多在周期:
                  {enumMap.LimitPeriod[item.awardLimitPeriodUnit]}
                </span>
                <span className="ml10">获得奖励:{item.awardLimit}</span>
                <span className="ml10">
                  币种:{enumMap.CurrencyType[item.awardLimitCurrencyType]}
                </span>
              </Col>
            )}
          </Row>
          {renderAward(item.awards, item.activityType)}
        </div>
      )
    })
  }
  const renderAward = (award = [], activityType) => {
    return award.map((item, index) => {
      if (item.type == 'nothing') {
        //无奖品只显示一个中奖概率
        return (
          <div className="pl24 pr24 w100b mb24 mt24" key={item.code}>
            <div className="award-item">
              <div className="h46 bgc00000005 p5 df aic jcsb">
                <div>
                  <CaretUpOutlined />
                  <span className="ml5">奖品{index + 1}</span>
                </div>
              </div>
              <div className="w100b h1 bgc0000000f mb24"></div>
              <Row gutter={[16, 16]} className="pl10 pb10">
                <Col span={12}>
                  <span>奖品类型:{enumMap.AwardType[item.type]}</span>
                </Col>
                <Col span={12}>
                  <span>中奖概率:{item.probability}%</span>
                </Col>
              </Row>
            </div>
          </div>
        )
      }
      return (
        <div className="pl24 pr24 w100b mb24 mt24" key={item.code}>
          <div className="award-item">
            <div className="h46 bgc00000005 p5 df aic jcsb">
              <div>
                <CaretUpOutlined />
                <span className="ml5">奖品{index + 1}</span>
              </div>
            </div>
            <div className="w100b h1 bgc0000000f mb24"></div>

            <Row gutter={[16, 16]} className="pl10 pb10">
              <Col span={12}>
                <span>奖品类型:{enumMap.AwardType[item.type]}</span>
              </Col>
              {!['points', 'cash', 'real', 'other'].includes(item.type) && (
                // 积分、现金、实物、其它奖品，去掉配置平台、奖品ID
                <>
                  <Col span={12}>
                    <span>奖品配置平台:{enumMap.AwardPlatform[item.platform]}</span>
                  </Col>
                  <Col span={12}>
                    <span>奖品id:{item.id}</span>
                  </Col>
                </>
              )}

              <Col span={12}>
                <span>奖品名称:{item.name}</span>
              </Col>
              <Col span={12}>
                <span>奖品库存:{formatThousStr(item.inventory)}</span>
              </Col>
              <Col span={12}>
                <span>奖品成本:{formatThousStr(item.value)},</span>
                <span>币种:{enumMap.CurrencyType[item.valueCurrencyType]}</span>
              </Col>
              {activityType == '2' && (
                // 营销规则是抽奖的，显示中奖概率字段
                <Col span={12}>
                  <span>中奖概率:{item.probability}%</span>
                </Col>
              )}
              {activityType == '7' && (
                // 营销规则是浏览，显示发放条件
                <>
                  <Col span={12}>
                    <span>奖品发放条件:浏览</span>
                    <span className="fwb">
                      {item.conditions[0]?.count}
                      {enumMap.AwardConditionUnit[item.conditions[0]?.unit]}
                    </span>
                  </Col>
                </>
              )}
              {['9', '10'].includes(activityType) && (
                <Col span={12}>
                  <span>奖品发放条件:{activityType=='9'?'支付完成':'出行完成'}{item.conditions[0]?.count}</span>
                  <span>笔订单</span>
                </Col>
              )}
              {['0'].includes(activityType) && (
                <Col span={12}>
                  <span>奖品发放条件:{item.conditions[0]?.content}</span>
                </Col>
              )}
              <Col span={12}>
                <span>领奖方式:{enumMap.AwardWay[item.way]}</span>
              </Col>

              {['11'].includes(activityType) && (
                <>
                  <Col span={12}>
                    <span>奖品发放对象:{enumMap.AwardGrantObject[item.grantObject]}</span>
                  </Col>
                  {/* 营销规则是邀请 */}
                  <Col span={24} className="df">
                    <div>奖品发放条件:</div>
                    <div className="ml20">
                      {item.conditions?.map((conditItem, index) => {
                        if (item.grantObject == '0') {
                          //邀请人文案
                          return (
                            <div key={`${item.code}-condit-${index}`}>
                              <span className="">
                                邀请:<span className="fwb cff0000">{conditItem.count}</span>位
                              </span>
                              <span>用户完成:{enumMap.AwardConditionType[conditItem.type]}</span>
                            </div>
                          )
                        } else {
                          //被邀请人文案
                          return (
                            <div key={`${item.code}-condit-${index}`}>
                              <span className="">
                                完成:<span className="fwb cff0000">{conditItem.count}</span>
                              </span>
                              <span>次:{enumMap.AwardConditionType[conditItem.type]}</span>
                            </div>
                          )
                        }
                      })}
                      <div className="mt10">
                        发放条件:{enumMap.ConditionRelation[item.conditionRelation]}
                      </div>
                    </div>
                  </Col>
                </>
              )}
            </Row>
          </div>
        </div>
      )
    })
  }
  const renderDetail = () => {
    if (detail.type != 'MARKET_RISK') {
      //非营销风险评审，详细信息就不展示了
      return <></>
    }
    return (
      <>
        <div className="w100b h1 bgce8e5e5"></div>
        <div className="fs16 fwb mt24 mb24">营销需求详情</div>
        <ProDescriptions
          actionRef={actionRef}
          dataSource={detail}
          column={2}
          columns={[
            {
              title: '预算',
              dataIndex: '',
              render: (_, record) => {
                return (
                  <div>
                    <span>币种:{record.budgetCurrencyType}</span>
                    <span className="ml5">金额:{formatThousStr(record.budget)}</span>
                  </div>
                )
              },
            },
            {
              title: '集团出资占比',
              dataIndex: 'investRatio',
              render:(val,record)=>{
                return <span>{val}%</span>
              }
            },
            {
              title: '单用户奖励上限',
              dataIndex: '',
              render: (_, record) => {
                return (
                  <div>
                    <span>币种:{record.maxRewardPerUserCurrencyType}</span>
                    <span className="ml5">金额:{record.maxRewardPerUser}</span>
                  </div>
                )
              },
            },
            {
              title: '预估每秒峰值',
              dataIndex: 'qps',
            },
            {
              title: '渠道',
              dataIndex: 'marketChannel',
              valueEnum: enumMap.MarketChannel,
            },
            {
              title: '平台',
              dataIndex: 'marketPlatform',
              valueEnum: enumMap.MarketPlatform,
            },
            {
              title: '站点',
              dataIndex: 'marketSite',
              valueEnum: enumMap.MarketSite,
            },

            {
              title: '周期类型',
              dataIndex: 'marketPeriodType',
              valueEnum: enumMap.MarketPeriodType,
            },
            {
              title: '期望防范风险',
              dataIndex: 'preventRiskType',
              valueEnum: enumMap.PreventRiskType,
            },
          ]}></ProDescriptions>
        {renderActivitie()}
      </>
    )
  }
  return (
    <div>
      <Card className="mb16 br8">
        <div className="fs16 fwb mb32">基本需求信息</div>
        <ProDescriptions
          actionRef={actionRef}
          dataSource={detail}
          column={2}
          columns={[
            {
              title: '提交人',
              dataIndex: 'submitter',
            },
            {
              title: '所属部门',
              dataIndex: 'department',
            },
            {
              title: '需求类型',
              dataIndex: 'type',
              valueEnum: enumMap.CampaignType,
            },
            {
              title: '上线时间',
              dataIndex: 'launchDate',
            },
            {
              title: '需求名称',
              dataIndex: 'name',
            },
            {
              title: '评审人',
              dataIndex: 'reviewUser',
              render:(val)=>{
                return val &&  val.map((item)=>{
                  return <span className='mr5'>{reviewUser.map[item]}</span>
                })
              }
            },
            {
              title: '抄送人',
              dataIndex: 'ccRecipients',
            },
            {
              title: '附件',
              dataIndex: 'file',
              render: (val, record) => {
                const env = getEnv()
                const downloadUrl = getFetchUrl(
                  env,
                  `files/download/${record.file?.fileId}`,
                  BackAppEnum.WEBPORTAL
                )
                return <a href={downloadUrl}>{record.file?.fileName}</a>
              },
            },
          ]}></ProDescriptions>
        <Col span={24}>
          <div className='df'>
            <div className="c00000073 w70">需求描述:</div>
            <div className='wsbs'>{detail.desc}</div>
          </div>
        </Col>
        {renderDetail()}
        <div className="fs16 fwb mt24 mb24">日志记录</div>
        <Table
          rowKey={'id'}
          columns={[
            {
              title: '操作人',
              dataIndex: 'operator',
              width: 100,
            },
            {
              title: '操作明细',
              dataIndex: 'detail',
              width: 150,
            },
            {
              title: '备注',
              dataIndex: 'remark',
            },
            {
              title: '状态',
              dataIndex: 'status',
            },
            {
              title: '更新时间',
              dataIndex: 'operateAt',
            },
          ]}
          dataSource={logSource}></Table>
      </Card>
    </div>
  )
}
