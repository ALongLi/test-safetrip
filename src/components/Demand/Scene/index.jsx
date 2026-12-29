import React, { useState, useEffect, useRef } from 'react'
import { CaretUpOutlined, PlusOutlined, MinusCircleOutlined } from '@ant-design/icons'
import {
  Card,
  Row,
  Col,
  Form,
  Select,
  Input,
  DatePicker,
  Upload,
  Button,
  Space,
  InputNumber,
  Checkbox,
  Radio,
  message,
} from 'antd'
const { TextArea } = Input
const CheckboxGroup = Checkbox.Group
const FormItem = Form.Item
const { RangePicker } = DatePicker
import { useDispatch, useSelector } from 'react-redux'
import { zooCampaign } from '@/services/demand-detail'
import { querystring } from '@ctrip/nfes-util'
import dayjs from 'dayjs'
import Award from '../Award'
import './index.scss'
import './index.ctc.css'

const formItemLayout = {
  labelCol: {
    xl: { span: 3 },
    xxl: { span: 2 },
  },
  wrapperCol: {
    xl: { span: 20 },
    xxl: { span: 21 },
  },
}
export function SceneList(props) {
  const { formRef } = props
  const type = querystring('type', location.search)
  const detail = formRef.getFieldValue()
  let disabled = false
  let activityidDisab=true
  let isRequired = true
  if(type=='detailFormCampaign' || type=='detailView'){
    disabled = true;
    activityidDisab=true
    isRequired= false
  }
  if (type == 'copy') {
    disabled = false
  } else if (
    ['pass', 'review', 'dev', 'test', 'verfy', 'online', 'discard'].includes(detail?.status)
  ) {
    disabled = true
  }
  if(['copy','add'].includes(type)){
    activityidDisab=false
  }else if(['draft','pass','review'].includes(detail?.status)){
    activityidDisab=false
  }

  const [actiType, setActiType] = useState(() => {
    let obj = {}
    const activity = formRef.getFieldValue('subActivities') || []
    activity.forEach((item, index) => {
      obj[index] = item.activityType
    })
    return obj
  })
  const { enumList, userInfo } = useSelector(({ enumList, userInfo }) => {
    return { enumList, userInfo }
  })
  const checkActivity = async (index) => {
    const subActivities = formRef.getFieldValue('subActivities')
    const activityId = subActivities[index]?.activityId
    const { code, body, message: msg } = await zooCampaign(activityId)
    if (code != '0') {
      message.error(msg)
      subActivities[index].activityName = ''
      subActivities[index].activityTime = []
    } else {
      subActivities[index].activityName = body.activityName
      subActivities[index].activityTime = [
        dayjs(body.activityStartTime),
        body.activityEndTime ? dayjs(body.activityStartTime) : '',
      ]
      subActivities[index].isRealName = body.isRealName
    }
    formRef.setFieldsValue({ subActivities: subActivities })
  }
  const renderInvite = (name) => {
    return (
      <>
        <Col span={24}>
          <FormItem
            label="时间范围"
            name={[name, 'activityTime']}
            labelCol={{
              xl: { span: 3 },
              xxl: { span: 2 },
            }}
            wrapperCol={{
              xl: { span: 9 },
              xxl: { span: 10 },
            }}
            rules={[
              { required: isRequired, message: `时间范围不可为空` },
              () => ({
                validator(_, value) {
                  if (!value[1]) {
                    return Promise.reject(new Error('时间不可为空'))
                  }
                  return Promise.resolve()
                },
              }),
            ]}>
            <RangePicker className="" showTime format="YYYY-MM-DD HH:mm:ss" disabled={disabled} />
          </FormItem>
        </Col>
        <Col span={12}>
          <FormItem
            label="邀请人是否实名"
            name={[name, 'isRealName']}
            labelCol={{
              xl: { span: 6 },
              xxl: { span: 4 },
            }}
            wrapperCol={{
              xl: { span: 7 },
              xxl: { span: 8 },
            }}
            rules={[{ required: isRequired, message: `是否要求实名不可为空` }]}>
            <Radio.Group disabled={disabled}>
              <Radio value={true}>是</Radio>
              <Radio value={false}>否</Radio>
            </Radio.Group>
          </FormItem>
        </Col>
        <Col span={12}>
          <FormItem
            label="邀请人参与门槛"
            name={[name, 'participateCondition']}
            rules={[{ required: isRequired, message: `参与门槛不可为空` }]}>
            <Select options={enumList.ParticipateCondition} disabled={disabled}></Select>
          </FormItem>
        </Col>

        <Col span={24}>
          <FormItem
            label="业务侧自行限制纬度"
            labelCol={{
              xl: { span: 3 },
              xxl: { span: 2 },
            }}
            wrapperCol={{
              xl: { span: 20 },
              xxl: { span: 22 },
            }}
            style={{ marginBottom: '0px' }}>
            <Space.Compact className="w100b">
              <FormItem name={[name, 'limitType']}>
                <CheckboxGroup className="ml5" options={enumList.LimitType} disabled={disabled} />
              </FormItem>
              <span className="pt5">周期</span>
              <FormItem name={[name, 'limitPeriod']}>
                <Select
                  options={enumList.LimitPeriod}
                  style={{ width: '200px' }}
                  disabled={disabled}
                />
              </FormItem>
              <span className="pt5 ml5 mr5">邀请人发起</span>
              <FormItem name={[name, 'limitCount']}>
                <InputNumber className="w100 ml5 mr5" disabled={disabled} min={1} />
              </FormItem>
              <span className="pt5 ml5">次</span>
            </Space.Compact>
          </FormItem>
        </Col>
        <Col span={12}>
          <FormItem
            label="被邀请人是否实名"
            name={[name, 'subIsRealName']}
            labelCol={{
              xl: { span: 6 },
              xxl: { span: 4 },
            }}
            wrapperCol={{
              xl: { span: 7 },
              xxl: { span: 8 },
            }}
            rules={[{ required: isRequired, message: `是否要求实名不可为空` }]}>
            <Radio.Group disabled={disabled}>
              <Radio value={true}>是</Radio>
              <Radio value={false}>否</Radio>
            </Radio.Group>
          </FormItem>
        </Col>
        <Col span={12}>
          <FormItem
            label="被邀请人参与门槛"
            name={[name, 'subParticipateCondition']}
            rules={[{ required: isRequired, message: `参与门槛不可为空` }]}>
            <Select options={enumList.ParticipateCondition} disabled={disabled}></Select>
          </FormItem>
        </Col>
        <Col span={24}>
          <FormItem
            label="业务侧自行限制纬度"
            labelCol={{
              xl: { span: 3 },
              xxl: { span: 2 },
            }}
            wrapperCol={{
              xl: { span: 20 },
              xxl: { span: 22 },
            }}
            style={{ marginBottom: '0px' }}>
            <Space.Compact className="w100b">
              <FormItem name={[name, 'subLimitType']}>
                <CheckboxGroup className="ml5" options={enumList.LimitType} disabled={disabled} />
              </FormItem>
              <span className="pt5">周期</span>
              <FormItem name={[name, 'subLimitPeriod']}>
                <Select
                  options={enumList.LimitPeriod}
                  style={{ width: '200px' }}
                  disabled={disabled}
                />
              </FormItem>
              <span className="pt5 ml5 mr5">被邀请人发起</span>
              <FormItem name={[name, 'subLimitCount']} className="ml5">
                <InputNumber className="w100 ml5 mr5" disabled={disabled} min={1} />
              </FormItem>
              <span className="pt5 ml5">次</span>
            </Space.Compact>
          </FormItem>
        </Col>
      </>
    )
  }
  const renderOther = (name) => {
    return (
      <>
        <Col span={12}>
          <FormItem
            label="时间范围"
            //name="activityTime"
            name={[name, 'activityTime']}
            rules={
              
              type !== 'detailFormCampaign' ? [
          
              () => ({
                validator(_, value) {
                  if (!value[1]) {
                    return Promise.reject(new Error('时间不可为空'))
                  }
                  return Promise.resolve()
                },
              }),
            ] : []}>
            <RangePicker
              className="w100b"
              showTime
              format="YYYY/MM/DD HH:mm:ss"
              disabled={disabled}
            />
          </FormItem>
        </Col>
        <Col span={12}>
          <FormItem
            label="参与门槛"
            name={[name, 'participateCondition']}
            rules={[{ required: isRequired, message: `参与门槛不可为空` }]}>
            <Select options={enumList.ParticipateCondition} disabled={disabled}></Select>
          </FormItem>
        </Col>
        <Col span={24}>
          <FormItem
            label="是否要求实名"
            name={[name, 'isRealName']}
            {...formItemLayout}
            rules={[{ required: isRequired, message: `是否要求实名不可为空` }]}>
            <Radio.Group disabled={disabled}>
              <Radio value={true}>是</Radio>
              <Radio value={false}>否</Radio>
            </Radio.Group>
          </FormItem>
        </Col>

        <Col span={24}>
          <FormItem
            label="业务侧自行限制纬度"
            {...formItemLayout}
            style={{ marginBottom: '0px' }}
            rules={[{ required: isRequired, message: `业务侧自行限制纬度不可为空` }]}>
            <div className="w100b df">
              <FormItem name={[name, 'limitType']}>
                <CheckboxGroup className="ml5" options={enumList.LimitType} disabled={disabled} />
              </FormItem>
              <span className="pt5">周期:</span>
              <FormItem name={[name, 'limitPeriod']} className="ml5">
                <Select
                  options={enumList.LimitPeriod}
                  style={{ width: '200px' }}
                  disabled={disabled}
                />
              </FormItem>
              <span className="pt5 ml5">只能参与:</span>
              <FormItem name={[name, 'limitCount']}>
                <InputNumber className="w100 ml5 mr5" disabled={disabled} min={1} />
              </FormItem>
              <span className="pt5">次</span>
            </div>
          </FormItem>
        </Col>
      </>
    )
  }
  const addAward = (index) => {
    const subActivities = formRef.getFieldValue('subActivities') || []
    let conditions = [] //奖品发放条件，是个数组
    if (subActivities[index].activityType == '7') {
      //浏览
      conditions.push({ count: '', unit: '', type: '2' })
    } else if (subActivities[index].activityType == '9') {
      //订单支付完成
      conditions.push({ count: '', unit: '0', type: '4' })
    } else if (subActivities[index].activityType == '10') {
      //订单出行完成
      conditions.push({ count: '', unit: '0', type: '5' })
    } else if (subActivities[index].activityType == '0') {
      //其它
      conditions.push({ content: '' })
    }
    subActivities[index].awards.push({ conditions: conditions })
    formRef.setFieldsValue({
      subActivities: subActivities,
    })
  }
  //切换场景时重置奖品信息
  const resetAward = (index) => {
    const subActivities = formRef.getFieldValue('subActivities') || []
    //场景非 浏览、邀请、订单出行完成、订单支付完成时，把奖品中的发放条件清空
    // subActivities[index].awards?.forEach((item) => {
    //   if (!['7', '9', '10', '11'].includes(item.activityType)) {
    //     delete item['conditions']
    //     delete item['conditionRelation']
    //     delete item['grantObject']
    //   }
    //   if (item.activityType != '2') {
    //     //场景非抽奖时，把中奖概率去掉, 因为没有这个类型
    //     delete item['probability']
    //   }
    // })
    subActivities[index].awards = []
    //切换营销规则时，清空奖品信息
    formRef.setFieldsValue({ subActivities: subActivities })
  }

  return (
    <Form.List name="subActivities">
      {(fields, { add, remove }) => (
        <>
          {fields.map(({ key, name, ...restField }, index) => {
            return (
              <div className="scene-item" key={key}>
                <div className="h46 bgc00000005 p5 df aic jcsb mb24">
                  <div>
                    <CaretUpOutlined />
                    <span className="ml5">子场景{index + 1}</span>
                  </div>
                  <Button
                    type="link"
                    onClick={() => {
                      remove(name)
                      let obj = {}
                      const activity = formRef.getFieldValue('subActivities') || []
                      activity.forEach((item, index) => {
                        obj[index] = item.activityType
                      })
                      //删除一个营销活动，重新更新下索引
                      setActiType(obj)
                    }}
                    disabled={disabled}>
                    删除
                  </Button>
                </div>
                <Row gutter={16}>
                  <Col span={12}>
                    <FormItem
                      label="营销规则类型"
                      name={[name, 'activityType']}
                      rules={[{ required: isRequired, message: `营销规则类型不可为空` }]}>
                      <Select
                        disabled={disabled}
                        options={enumList.ActivityType}
                        onChange={(value) => {
                          resetAward(index)
                          setActiType({ ...actiType, [index]: value })
                        }}></Select>
                    </FormItem>
                  </Col>
                  <Col span={12}>
                    <FormItem
                      label="配置平台"
                      name={[name, 'activityPlatform']}
                      rules={[{ required: isRequired, message: `配置平台不可为空` }]}>
                      <Select
                        disabled={disabled}
                        options={enumList.ActivityPlatform}
                        onChange={() => {
                          setActiType({ ...actiType })
                        }}></Select>
                    </FormItem>
                  </Col>
                  <Col span={12}>
                    <FormItem
                      label={
                        <>
                          <span>子活动ID</span>
                        </>
                      }
                      style={{ marginBottom: '0px' }}>
                      <Space.Compact className="w100b">
                        <FormItem
                          className="w90b"
                          rules={[
                            {
                              required: ['1', '2', '3'].includes(
                                formRef.getFieldValue('subActivities')[index]?.activityPlatform
                              )
                                ? isRequired
                                : false,
                              message: `配置平台为：乐高平台、任务平台、Zoo Campaign，子活动不可为空`,
                            },
                          ]}
                          name={[name, 'activityId']}>
                          <Input disabled={activityidDisab} />
                        </FormItem>
                        {formRef.getFieldValue('subActivities')[index]?.activityPlatform == '3' &&
                          (detail?.status == 'draft' || type == 'add' || type == 'copy' || type == 'editFormCampaign' ) && (
                            <Button
                              className="ml5"
                              onClick={() => {
                                checkActivity(index)
                              }}>
                              查询
                            </Button>
                          )}
                      </Space.Compact>
                    </FormItem>
                  </Col>
                  <Col span={12}>
                    <FormItem
                      label="子活动名称"
                      name={[name, 'activityName']}
                      rules={[{ required: isRequired, message: `配置平台不可为空` }]}>
                      <Input disabled={disabled} />
                    </FormItem>
                  </Col>
                  {actiType[index] != '11' && renderOther(name)}
                  {actiType[index] == '11' && renderInvite(name)}
                  {actiType[index] == '6' && (
                    <Col span={24}>
                      <FormItem
                        label="奖励上限"
                        {...formItemLayout}
                        style={{ marginBottom: '0PX' }}>
                        <div className="w100b df">
                          <span className="pt5 mr5">用户最多在周期</span>
                          {/* <FormItem
                            name={[name, 'awardLimitPeriod']}
                            rules={[{ required: true, message: `周期不可为空` }]}
                            className="mr5">
                            <Input disabled={disabled} />
                          </FormItem> */}
                          <FormItem
                            name={[name, 'awardLimitPeriodUnit']}
                            rules={[{ required: isRequired, message: `单位不可为空` }]}
                            className="mr5">
                            <Select
                              defaultValue="请选择单位"
                              options={enumList.LimitPeriod}
                              style={{ width: '100px' }}
                              disabled={disabled}
                            />
                          </FormItem>
                          <span className="pt5 ml5 mr5">获得奖励</span>
                          <FormItem
                            name={[name, 'awardLimit']}
                            rules={[{ required: isRequired, message: `周期不可为空` }]}
                            className="mr5">
                            <Input disabled={disabled} />
                          </FormItem>
                          <FormItem
                            name={[name, 'awardLimitCurrencyType']}
                            rules={[{ required: isRequired, message: `单位不可为空` }]}
                            className="">
                            <Select
                              defaultValue="请选择币种"
                              options={enumList.CurrencyType}
                              style={{ width: '100px' }}
                              disabled={disabled}
                            />
                          </FormItem>
                        </div>
                      </FormItem>
                    </Col>
                  )}
                </Row>
                <Award
                  sceneName={name}
                  activityType={actiType[index]}
                  formRef={formRef}
                  sceneIndex={index}
                />
                {actiType[index] != undefined && !['1', '6'].includes(actiType[index]) && (
                  //1是秒杀，6是签到， 没有奖品， 其它都有
                  <Button
                    type="dashed"
                    className="ml24"
                    disabled={disabled}
                    onClick={() => addAward(index)}>
                    添加奖品
                  </Button>
                )}
              </div>
            )
          })}
        </>
      )}
    </Form.List>
  )
}
