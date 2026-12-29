import React, { useState, useMemo, useEffect, useRef } from 'react'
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
import {
  CaretUpOutlined,
  MinusCircleOutlined,
  PlusCircleOutlined,
  PlusOutlined,
} from '@ant-design/icons'
const CheckboxGroup = Checkbox.Group
const { TextArea } = Input
const FormItem = Form.Item
const { RangePicker } = DatePicker
import { useDispatch, useSelector } from 'react-redux'
import { querystring } from '@ctrip/nfes-util'
import { getCoins } from '@/services/demand-detail'
import './index.ctc.css'
import './index.scss'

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
//sceneName:父一级场景的name
//sceneIndex:父一级场景的索引
//activetyType:父一级场景类型
export default function Award(props) {
  const { sceneName, formRef, sceneIndex, activityType } = props
  const [awardType, setAwardType] = useState(() => {
    let obj = {}
    const activity = formRef.getFieldValue('subActivities')
    activity[sceneIndex]?.awards?.forEach((item, index) => {
      obj[index] = item.type
    })
    return obj
  })
  const type = querystring('type', location.search)
  const detail = formRef.getFieldValue()
  let disabled = false,
    awardDisab = true;
  let isRequired = true
  if(type=='detailFormCampaign' || type=='detailView'){
    disabled = true;
    awardDisab = true
    isRequired = false
  }
  if (type == 'copy') {
    disabled = false
  } else if (
    ['pass', 'review', 'dev', 'test', 'verfy', 'online', 'discard'].includes(detail?.status)
  ) {
    disabled = true
  }
  if (['copy', 'add'].includes(type)) {
    awardDisab = false
  } else if (['draft', 'pass', 'review'].includes(detail?.status)) {
    awardDisab = false
  }
  const { enumList, userInfo } = useSelector(({ enumList, userInfo }) => {
    return { enumList, userInfo }
  })
  const renderAward = (index, name) => {
    let optPlatform = []
    if (awardType[index] == 'coins') {
      optPlatform = [
        {
          value: '1',
          label: 'Zoo Coins',
        },
        {
          value: '3',
          label: '暂未配置',
        },
      ]
    } else if (awardType[index] == 'coupon') {
      optPlatform = [
        {
          value: '2',
          label: '优惠券平台',
        },
        {
          value: '3',
          label: '暂未配置',
        },
      ]
    }
    if (awardType[index] == 'nothing') {
      //无奖品，仅显示中奖概率
      return (
        <Col span={12}>
          <FormItem
            label={
              <>
                <span className="cff4d4f pr5">*</span>
                <span>中奖概率</span>
              </>
            }>
            <Space.Compact className="w100b">
              <FormItem
                name={[name, 'probability']}
                rules={[{ required: isRequired, message: `中奖概率不可为空` }]}>
                <InputNumber disabled={disabled} max={100} min={0} />
              </FormItem>
              <span className="pt5 ml5">%</span>
            </Space.Compact>
          </FormItem>
        </Col>
      )
    }
    return (
      <>
        {!['points', 'cash', 'real', 'other'].includes(awardType[index]) && (
          //积分、现金、实物、其它奖品，去掉配置平台、奖品ID）
          <>
            <Col span={12}>
              <FormItem
                label="奖品配置平台"
                name={[name, 'platform']}
                rules={[{ required: isRequired, message: `奖品配置平台不可为空` }]}>
                <Select
                  disabled={disabled}
                  options={optPlatform}
                  onChange={() => {
                    setAwardType({
                      ...awardType,
                    })
                  }}></Select>
              </FormItem>
            </Col>
            <Col span={12}>
              <FormItem
                label={
                  <>
                    {formRef.getFieldValue('subActivities')[sceneIndex].awards[index].platform ==
                      '1' && <span className="cff4d4f pr5 fs15">*</span>}
                    <span>奖品ID</span>
                  </>
                }
                style={{ marginBottom: '0px' }}>
                <Space.Compact className="w100b">
                  <FormItem
                    name={[name, 'id']}
                    className="w90b"
                    rules={[
                      {
                        //platform=='1' Zoo Coins时奖品ID必填
                        required:
                          formRef.getFieldValue('subActivities')[sceneIndex].awards[index]
                            .platform == '1'
                            ? isRequired
                            : false,
                        message: `奖品ID不可为空`,
                      },
                    ]}>
                    <Input disabled={awardDisab} />
                  </FormItem>
                  {
                    //新建或草稿状态，且奖品类型是coins， 奖品配置平台是Zoo coins显示查询按钮，
                    (['add','copy'].includes(type) || detail['status'] == 'draft') &&
                      awardType[index] == 'coins' &&
                      formRef.getFieldValue('subActivities')[sceneIndex].awards[index].platform ==
                        '1' && (
                        <Button
                          className="ml5"
                          onClick={() => {
                            checkCoins(index)
                          }}>
                          查询
                        </Button>
                      )
                  }
                </Space.Compact>
              </FormItem>
            </Col>
          </>
        )}
        <Col span={12}>
          <FormItem
            label="奖品名称"
            name={[name, 'name']}
            rules={[{ required: isRequired, message: `奖品名称不可为空` }]}>
            <Input disabled={disabled} />
          </FormItem>
        </Col>
        <Col span={12}>
          <FormItem
            label="奖品库存"
            name={[name, 'inventory']}
            rules={[{ required: isRequired, message: `奖品库存不可为空` }]}>
            <Input disabled={disabled} />
          </FormItem>
        </Col>
        <Col span={12}>
          <FormItem label="奖品成本" style={{ marginBottom: '0PX' }}>
            <Space.Compact className="w100b">
              <FormItem
                name={[name, 'value']}
                rules={[{ required: isRequired, message: `奖品成本不可为空` }]}
                className="">
                <InputNumber disabled={disabled} min={0} precision={0} />
              </FormItem>
              <FormItem
                name={[name, 'valueCurrencyType']}
                rules={[{ required: isRequired, message: `预算不可为空` }]}
                className="w30b">
                {/* <Space.Compact className="w100b"> */}
                <Select
                  defaultValue="请选择币种"
                  options={enumList.CurrencyType}
                  className="bgcSelect"
                  disabled={disabled}
                />
              </FormItem>
            </Space.Compact>
          </FormItem>
        </Col>
        {['2'].includes(activityType) && (
          //2：抽奖，营销规则是抽奖的，显示中奖概率字段
          <Col span={12}>
            <FormItem
              label={
                <>
                  <span className="cff4d4f pr5">*</span>
                  <span>中奖概率</span>
                </>
              }>
              <Space.Compact className="w100b">
                <FormItem
                  name={[name, 'probability']}
                  rules={[{ required: isRequired, message: `中奖概率不可为空` }]}>
                  <InputNumber disabled={disabled} max={100} min={0} />
                </FormItem>
                <span className="pt5 ml5">%</span>
              </Space.Compact>
            </FormItem>
          </Col>
        )}

        {/* <Col span={12}>
          <FormItem
            label={
              <>
                <span className="cff4d4f pr5">*</span>
                <span>集团出资占比</span>
              </>
            }
            style={{ marginBottom: '0px' }}>
            <Space.Compact className="w100b">
              <FormItem
                name="investRatio"
                className="w90b"
                rules={[{ required: true, message: `预算不可为空` }]}>
                <InputNumber min={0} max={100} style={{ width: '100%' }} disabled={disabled} />
              </FormItem>
              <span className="pt5 ml5">%</span>
            </Space.Compact>
          </FormItem>
        </Col> */}

        {['7'].includes(activityType) && (
          //7:浏览  营销规则是浏览，显示发放条件
          <Col span={12}>
            <FormItem label="奖品发放条件" style={{ marginBottom: '0px' }}>
              <Form.List name={[name, 'conditions']}>
                {(fields, { add, remove }) => (
                  <>
                    {fields.map((field, index) => {
                      return (
                        <div className="df aic" key={field.key}>
                          <Row gutter={16}>
                            <span className="pt5 mr5">浏览</span>
                            <FormItem
                              label=""
                              name={[field.name, 'count']}
                              rules={[{ required: isRequired, message: `浏览次数不可为空` }]}
                              className="">
                              <InputNumber className="w100 mr5" disabled={disabled} min={0} />
                            </FormItem>
                            <FormItem
                              name={[field.name, 'unit']}
                              rules={[{ required: isRequired, message: `浏览类型不可为空` }]}
                              className="mr5">
                              <Select
                                options={enumList.AwardConditionUnit}
                                style={{ width: '100px' }}
                                disabled={disabled}
                              />
                            </FormItem>
                          </Row>
                        </div>
                      )
                    })}
                  </>
                )}
              </Form.List>
            </FormItem>
          </Col>
        )}

        {['9', '10'].includes(activityType) && (
          //9:订单支付完成，10:订单出行完成  营销规则是9，10的， 显示发放条件
          <Col span={12}>
            <FormItem
              label="奖品发放条件"
              // labelCol={{
              //   xl: { span: 6 },
              //   xxl: { span: 4 },
              // }}
              // wrapperCol={{
              //   xl: { span: 18 },
              //   xxl: { span: 20 },
              // }}
              style={{ marginBottom: '0px' }}>
              <Form.List name={[name, 'conditions']}>
                {(fields, { add, remove }) => (
                  <>
                    {fields.map((field, index) => {
                      return (
                        <div className="df aic" key={field.key}>
                          <Row gutter={16}>
                            <span className="pt5">
                              {activityType == 9 ? '支付完成' : '出行完成'}
                            </span>
                            <FormItem
                              label=""
                              name={[field.name, 'count']}
                              rules={[{ required: isRequired, message: `完成次数不可为空` }]}
                              className="">
                              <InputNumber className="w100 ml5 mr5" disabled={disabled} min={0} />
                            </FormItem>
                            <span className="pt5">笔订单</span>
                          </Row>
                        </div>
                      )
                    })}
                  </>
                )}
              </Form.List>
            </FormItem>
          </Col>
        )}
        {['0'].includes(activityType) && (
          <Col span={12}>
            <FormItem label="奖品发放条件" style={{ marginBottom: '0px' }}>
              <Form.List name={[name, 'conditions']}>
                {(fields, { add, remove }) => (
                  <>
                    {fields.map((field, index) => {
                      return (
                        <FormItem
                          label=""
                          name={[field.name, 'content']}
                          rules={[{ required: isRequired, message: `奖品发放条件不可为空` }]}
                          className="">
                          <Input disabled={disabled} />
                        </FormItem>
                      )
                    })}
                  </>
                )}
              </Form.List>
            </FormItem>
          </Col>
        )}
        <Col span={12}>
          <FormItem
            label="领奖方式"
            name={[name, 'way']}
            rules={[{ required: isRequired, message: `领奖方式不可为空` }]}>
            <Select options={enumList.AwardWay} disabled={disabled}></Select>
          </FormItem>
        </Col>
        {['11'].includes(activityType) && (
          //营销规则是邀请
          <>
            <Col span={12}>
              <FormItem
                label="奖品发放对象"
                name={[name, 'grantObject']}
                rules={[{ required: isRequired, message: `领奖发放对像不可为空` }]}>
                <Select
                  options={enumList.AwardGrantObject}
                  disabled={disabled}
                  onChange={() => {
                    const subActivity = formRef.getFieldValue('subActivities')
                    subActivity[sceneIndex].awards[index].conditions = []
                    formRef.setFieldsValue({ subActivities: subActivity })
                  }}></Select>
              </FormItem>
            </Col>
            <Col span={24}>
              <FormItem
                label="奖品发放条件"
                labelCol={{
                  xl: { span: 3 },
                  xxl: { span: 2 },
                }}
                wrapperCol={{
                  xl: { span: 20 },
                  xxl: { span: 22 },
                }}
                style={{ marginBottom: '0px' }}>
                <Form.List name={[name, 'conditions']}>
                  {(fields, { add, remove }) => (
                    <>
                      {fields.map((field, conditIndex) => {
                        return (
                          <div className="df aic" key={field.key}>
                            <Row gutter={16}>
                              <span className="pt5 mr5">
                                {formRef.getFieldValue('subActivities')[sceneIndex].awards[index][
                                  'grantObject'
                                ] == '0'
                                  ? '邀请'
                                  : '完成'}
                              </span>
                              <FormItem
                                label=""
                                name={[field.name, 'count']}
                                rules={[{ required: isRequired, message: `邀请次数不可为空` }]}
                                className="mr5">
                                <Input disabled={disabled} />
                              </FormItem>
                              <span className="pt5 mr5">
                                {formRef.getFieldValue('subActivities')[sceneIndex].awards[index][
                                  'grantObject'
                                ] == '0'
                                  ? '位用户完成'
                                  : '次'}
                              </span>
                              <FormItem
                                name={[field.name, 'type']}
                                rules={[{ required: isRequired, message: `邀请类型不可为空` }]}
                                className="mr5">
                                <Select
                                  options={enumList.AwardConditionType}
                                  style={{ width: '200px' }}
                                  disabled={disabled}
                                />
                              </FormItem>
                              <MinusCircleOutlined
                                className="fs18 mr5 mb24"
                                onClick={() => remove(field.name)}
                              />
                              <PlusCircleOutlined
                                className="fs18 mb24"
                                onClick={() => add({ count: '', unit: '2', type: '' }, index + 1)}
                              />
                            </Row>
                          </div>
                        )
                      })}
                      <Form.Item>
                        <Button
                          type="dashed"
                          onClick={() => add({ count: '', unit: '2', type: '' })}
                          style={{
                            width: '150px',
                          }}
                          icon={<PlusOutlined />}>
                          新增发放条件
                        </Button>
                      </Form.Item>
                    </>
                  )}
                </Form.List>
              </FormItem>
            </Col>
            <Col span={12}>
              <FormItem
                label="条件"
                name={[name, 'conditionRelation']}
                rules={[{ required: isRequired, message: `邀请条件不可为空` }]}>
                <Select
                  options={enumList.ConditionRelation}
                  style={{ width: '100px' }}
                  disabled={disabled}></Select>
              </FormItem>
            </Col>
          </>
        )}
      </>
    )
  }

  const getAwardOpt = (index) => {
    let opt = []
    if (activityType == '2') {
      //营销规则是抽奖，显示全部奖品类型
      opt = enumList.AwardType
    } else {
      //其它规则 ， 过滤掉奖品
      opt = enumList.AwardType.filter((item) => {
        return item.value != 'nothing'
      })
    }

    return opt
  }
  const checkCoins = async (awardIndex) => {
    const subActivities = formRef.getFieldValue('subActivities')
    const awardId = subActivities[sceneIndex]?.awards[awardIndex]?.['id']
    if (!awardId) {
      message.error('奖品ID不可为空')
      return
    }
    const { code, body } = await getCoins(awardId)
    if (code == '0') {
      subActivities[sceneIndex].awards[awardIndex]['name'] = body.name
      subActivities[sceneIndex].awards[awardIndex]['inventory'] =
        body.inventory > 0 ? body.inventory : ''
      subActivities[sceneIndex].awards[awardIndex]['value'] = body.value > 0 ? body.value : ''
      subActivities[sceneIndex].awards[awardIndex]['valueCurrencyType'] = body.valueCurrencyType
    } else {
      //错误时清空四个输入框
      subActivities[sceneIndex].awards[awardIndex]['name'] = ''
      subActivities[sceneIndex].awards[awardIndex]['inventory'] = ''
      subActivities[sceneIndex].awards[awardIndex]['value'] = ''
      subActivities[sceneIndex].awards[awardIndex]['valueCurrencyType'] = ''
    }
    formRef.setFieldsValue({ subActivities: subActivities })
  }
  return (
    <Form.List name={[sceneName, 'awards']}>
      {(fields, { add, remove }) => (
        <>
          {fields.map(({ key, name, ...restField }, index) => {
            return (
              <div className="pl24 pr24 w100b mb24" key={key}>
                <div className="award-item">
                  <div className="h46 bgc00000005 p5 df aic jcsb">
                    <div>
                      <CaretUpOutlined />
                      <span className="ml5">奖品{index + 1}</span>
                    </div>
                    <Button
                      type="link"
                      onClick={() => {
                        remove(name)
                        let obj = {}
                        const activity = formRef.getFieldValue('subActivities')
                        activity[sceneIndex]?.awards?.forEach((item, index) => {
                          obj[index] = item.type
                        })
                        //删除某一个奖品后，重新把奖品类型索引更新下
                        setAwardType(obj)
                      }}
                      disabled={disabled}>
                      删除
                    </Button>
                  </div>
                  <div className="w100b h1 bgc0000000f mb24"></div>

                  <Row gutter={16}>
                    <Col span={12}>
                      <FormItem
                        label="奖品类型"
                        name={[name, 'type']}
                        rules={[{ required: isRequired, message: `营销规则类型不可为空` }]}>
                        <Select
                          disabled={disabled}
                          options={getAwardOpt(index)}
                          onChange={(value) => {
                            let subActivities = formRef.getFieldValue('subActivities') || []
                            //切换奖品时，把平台和奖品ID清空
                            subActivities[sceneIndex].awards[index]['platform'] = ''
                            subActivities[sceneIndex].awards[index]['id'] = ''
                            formRef.setFieldsValue({
                              subActivities: subActivities,
                            })
                            setAwardType({
                              ...awardType,
                              [index]: value,
                            })
                          }}></Select>
                      </FormItem>
                    </Col>
                    {renderAward(index, name)}
                  </Row>
                </div>
              </div>
            )
          })}
        </>
      )}
    </Form.List>
  )
}
