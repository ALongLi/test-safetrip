//情报处理所有弹框--无需处理、处理完毕、内部分配、外部协查
import React, { useState } from 'react'
import { Modal, Form, Radio, Button, Row, Col, Input, Space, Checkbox, message } from 'antd'
import {
  ProFormTextArea,
  ProFormRadio,
  ProFormSelect,
} from '@ant-design/pro-form'
import { dealTypeEnum } from '@/config/enum'
import { iqAssistRecord, batchInfoProcess, batchProcessComplete, batchDistribute, getDetail } from '@/services/IntelligencePerception'
import './IntelligenceDealModal.scss'

const { TextArea } = Input
const FormItem = Form.Item

const toolContainerEnum = [
  {
    iconText: 'IQ',
    title: '占房协查',
    desc: 'IQ：酒店/申请协作/风控/无法预定（蹭住/占房/频繁取消/入住人姓名有误）',
    isLink: false,
    type: 'iq',
    linkUrl: 'https://iquality.ctripcorp.com/feedback/submit?pid=9&typeId=11402'
  },
  {
    iconText: 'IQ',
    title: '虚假酒店协查',
    desc: 'IQ：酒店/申请协作/风控/疑似问题虚假酒店核查',
    isLink: false,
    type: 'iq',
    linkUrl: 'https://iquality.ctripcorp.com/feedback/submit?pid=9&typeId=16287'
  },
  {
    iconText: 'IQ',
    title: '酒店骗赔协查',
    desc: 'IQ：酒店/申请协作/风控/赔偿风控（骗赔高风险/羊毛党）',
    isLink: false,
    type: 'iq',
    linkUrl: 'https://iquality.ctripcorp.com/feedback/submit?pid=9&typeId=11401'
  },
  {
    iconText: '名单',
    title: '异常退订排查',
    desc: '名单库：L0001N074-异常退款拒绝名单',
    isLink: false,
    type: ' list',
    linkUrl: 'http://counter.infosec.ctripcorp.com/listRepo/data/list?repoNo=L0001N074'
  },
  {
    iconText: 'IQ',
    title: '酒店虚假交易协查',
    desc: 'IQ：酒店/申请协作/风控/虚假交易风控举报',
    isLink: false,
    type: 'iq',
    linkUrl: 'http://iquality.ctripcorp.com/feedback/submit?pid=9&typeId=20518'
  },
  {
    iconText: 'IQ',
    title: '旅游协查',
    desc: 'IQ：旅游/团队游/商户治理/处罚咨询',
    isLink: false,
    type: 'iq',
    linkUrl: 'http://iquality.ctripcorp.com/feedback/submit?pid=9&typeId=18917'
  },
  {
    iconText: 'IQ',
    title: '机票问题协查（非IBU）',
    desc: 'IQ：机票/风控/非IBU',
    isLink: false,
    type: 'iq',
    linkUrl: 'http://iquality.ctripcorp.com/feedback/submit?pid=9&typeId=19043'
  },
  {
    iconText: 'IQ',
    title: '机票问题协查（IBU）',
    desc: 'IQ：机票/风控/IBU',
    isLink: false,
    type: 'iq',
    linkUrl: 'http://iquality.ctripcorp.com/feedback/submit?pid=9&typeId=19041'
  },
  {
    iconText: 'IQ',
    title: '门票问题协查',
    desc: 'IQ：旅游/景点玩乐/订单风控问题',
    isLink: false,
    type: 'iq',
    linkUrl: 'http://iquality.ctripcorp.com/feedback/submit?pid=9&typeId=16123'
  },
  {
    iconText: 'TP通知',
    title: '协查通知(TP消息)',
    desc: '发送TP消息通知给相关协查成员',
    isLink: false,
    type: 'info',
  },
  {
    iconText: 'IQ',
    title: '疑似搬单用户核实',
    desc: 'IQ： 酒店 / 申请协作 / 风控 / 疑似搬单用户核实',
    isLink: false,
    type: 'iq',
    linkUrl: 'https://iquality.ctripcorp.com/feedback/submit?typeId=35946&pid=9'
  },
]

const IntelligenceDealModal = ({
  reloadType = 'list', //列表/详情刷新
  dealNos,
  dealModalShow,
  intelligenceDealForm,
  type,
  categoryListByScene,
  batchFormClueType,
  allEnums, //所有枚举
  filterDetail,
  allSetOption, //列表页、详情页各自特有的操作
  setIsInfoModalView,
  setDealModalShow
}) => {

  const [iqForm] = Form.useForm()
  const [iqModalShow, setIqModalShow] = useState(false) //  IQModal

  const renderContent = () => {
    let content
    switch (type) {
      case 'noNeed':
        content = <>是否确认当前情报无需处理？</>
        break
      case 'noNeedBatch': //批量无需处理
        content = <>
          <div style={{ fontSize: '16px', margin: '10px' }}>是否确认当前情报无需处理？</div>
          <FormItem name='actualCategory' label='实际类别' rules={[{ required: true, message: '请选择实际类别！' }]}>
            <Radio.Group
              buttonStyle="solid"
              className="my-radio-group"
              style={{ width: '100%' }}
            >
              <Row gutter={[8, 8]}>
                {
                  categoryListByScene[batchFormClueType]?.map((item, index) => (
                    <Col key={index}><Radio.Button value={item.key} style={{ marginRight: '8px', borderRadius: '8px' }}>{item.value}</Radio.Button></Col>
                  ))
                }
              </Row>
            </Radio.Group>
          </FormItem>
        </>
        break
      case 'finish'://处理完毕
        content = <>
          <ProFormRadio.Group name='validStatus' label='有效情报' rules={[{ required: true }]} options={[{ label: '标记有效', value: 1 }, { label: '不标记', value: 0 }]} />
          <div style={{ marginLeft: '80px', marginTop: '-12px', marginBottom: '12px' }}>注意：有效情报是指进行了相应风控处置（如录名单、冻结等）、策略调整、业务调整</div>
          <FormItem dependencies={['validStatus']}>
            {({ getFieldValue }) => {
              return getFieldValue('validStatus') == 1 ? <ProFormTextArea
                name="dispositionConclusion"
                label="处置结论"
                placeholder="请输入处置结论(标记有效时必填)"
                rules={[{ required: true }]}
              /> : <ProFormTextArea
                name="dispositionConclusion"
                label="处置结论"
                placeholder="请输入处置结论"
              />
            }}
          </FormItem>
        </>
        break
      case 'finishBatch'://批量处理完毕
        content = <>
          <FormItem name='actualCategory' label='实际类别' rules={[{ required: true, message: '请选择实际类别！' }]}>
            <Radio.Group
              buttonStyle="solid"
              className="my-radio-group"
              style={{ width: '100%' }}
            >
              <Row gutter={[8, 8]}>
                {
                  categoryListByScene[batchFormClueType]?.map((item, index) => (
                    <Col key={index}><Radio.Button value={item.key} style={{ marginRight: '8px', borderRadius: '8px' }}>{item.value}</Radio.Button></Col>
                  ))
                }
              </Row>
            </Radio.Group>
          </FormItem>
          <ProFormRadio.Group name='validStatus' label='有效情报' rules={[{ required: true }]} options={[{ label: '标记有效', value: 1 }, { label: '不标记', value: 0 }]} />
          <div style={{ marginLeft: '80px', marginTop: '-12px', marginBottom: '12px' }}>注意：有效情报是指进行了相应风控处置（如录名单、冻结等）、策略调整、业务调整</div>
          <FormItem dependencies={['validStatus']}>
            {({ getFieldValue }) => {
              return getFieldValue('validStatus') == 1 ? <ProFormTextArea
                name="dispositionConclusion"
                label="处置结论"
                placeholder="请输入处置结论(标记有效时必填)"
                rules={[{ required: true }]}
              /> : <ProFormTextArea
                name="dispositionConclusion"
                label="处置结论"
                placeholder="请输入处置结论"
              />
            }}
          </FormItem>
        </>
        break
      case 'mark'://批量情报标记(提交表单)
        content = <>
          <FormItem name='actualCategory' label='实际类别' rules={[{ required: true, message: '请选择实际类别！' }]}>
            <Radio.Group
              buttonStyle="solid"
              className="my-radio-group"
              style={{ width: '100%' }}
            >
              <Row gutter={[8, 8]}>
                {
                  categoryListByScene[batchFormClueType]?.map((item, index) => (
                    <Col key={index}><Radio.Button value={item.key} style={{ marginRight: '8px', borderRadius: '8px' }}>{item.value}</Radio.Button></Col>
                  ))
                }
              </Row>
            </Radio.Group>
          </FormItem>
        </>
        break
      case 'allocate'://内部分配
        content = <>
          <ProFormSelect name='distributeToUserId' label='处理人' rules={[{ required: true, message: '请分配处理人！' }]} showSearch options={allEnums?.arrEnum?.distributeToList} placeholder="请选择处理人" />
          <Space>
            <Form.Item name="sendTripPal" label="分配提醒" valuePropName="checked" initialValue={true}>
              <Checkbox >发送TP消息</Checkbox>
            </Form.Item>
            <Form.Item name="addFollower" label="关注" valuePropName="checked" initialValue={true}>
              <Checkbox >添加至我的关注</Checkbox>
            </Form.Item>
          </Space>
          <ProFormSelect name='follower' label='添加关注人' placeholder="请选择处理人" mode='multiple' showSearch options={allEnums?.arrEnum?.distributeToList} />
          <ProFormTextArea name="analysisNote" label="分析说明" placeholder="请输入" />
        </>
        break
      case 'assist': //
        content = <div style={{ width: '100%', margin: 'auto' }}>
          <div className='outer-container'>
            {toolContainerEnum.map((item, index) => {
              return <div
                className='tool-container'
                key={index}
                onClick={() => {
                  if (item?.linkUrl) {
                    if (item?.type == 'iq') {
                      setDealModalShow(false) //关闭当前Modal
                      setIqModalShow(true)
                    }
                    window.open(item?.linkUrl)
                  } else {
                    setDealModalShow(false) //关闭当前Modal
                    setIsInfoModalView(true)  //TP通知
                  }
                }}>
                <div
                  className='left-icon'
                >{item.iconText}</div>
                <div className='right-content'>
                  <div className='right-title'>{item.title}</div>
                  <div className='right-desc'>{item.desc}</div>
                </div>
              </div>
            })}
          </div>
        </div>
        break
    }
    return content

  }



  /**
   * 无需处理、处理完毕、内部分配 modal保存
   */
  const handleOk = async () => {
    const values = await intelligenceDealForm.validateFields()
    let res
    switch (type) {
      case 'noNeed': //无需处理 --用原来接口
        res = await batchInfoProcess({ no: dealNos, assessStatus: 1 })
        break
      case 'noNeedBatch':
        res = await batchInfoProcess({ no: dealNos, assessStatus: 1, ...values })
        break
      case 'finish': //处理完毕
        res = await batchProcessComplete({ no: dealNos, ...values })
        break
      case 'finishBatch'://批量处理完毕
        res = await batchProcessComplete({ no: dealNos, ...values })
        break
      case 'allocate': //内部分配
        res = await batchDistribute({ no: dealNos, ...values })
        break
      case 'mark'://批量情报标记(提交表单)
        res = await batchInfoProcess({ no: dealNos, ...values })
        break

    }

    if (res.code == '0') {
      message.success(res.message || '操作成功')
      setDealModalShow(false)
      intelligenceDealForm.resetFields()
      if (reloadType == 'list') {
        const { formRef, pageNo, pageSize, createdTimeRange, intelligenceFocus } = filterDetail
        const { setSelectedRowKeys, getIntelInfoListData } = allSetOption
        // 如果是列表页传过来的，重新请求数据；
        setSelectedRowKeys([])
        const params = await formRef.current.validateFields()
        const newParams = {
          ...params,
          ...createdTimeRange,
          page: pageNo - 1,
          size: pageSize,
          ...params.source ? { clueTypeGroup: params?.source?.[0], clueType: params?.source?.[1] || [] } : {},
          ...intelligenceFocus == 'myFollower' || intelligenceFocus == 'myParticipant' ? { [intelligenceFocus]: true } : {}
        }
        delete newParams?.createTime
        delete newParams?.source
        getIntelInfoListData(newParams)
      } else {
        const { actionRef, setDetail } = allSetOption
        // 如果是详情页，新请求log
        actionRef.current.reload()
        // 重新请求detail
        const { code: detailCode, body: detailBody, message: detailMsg } = await getDetail({ no: dealNos[0] })
        detailCode == '0' ? setDetail({
          ...detailBody,
          latestInfo: {
            ...detailBody.analysisNote ? { analysisNote: detailBody.analysisNote } : {},
            ...detailBody.dispositionConclusion ? { dispositionConclusion: detailBody.dispositionConclusion } : {},
            ...detailBody.relationInfo && Object.keys(detailBody.relationInfo) != 0 ? { relationInfo: detailBody.relationInfo } : {}
          }
        }) : null

      }

    } else {
      message.info(res.message || '操作失败')
      setDealModalShow(false)
    }

  }


  /**
   * IQ协查记录--保存
   */
  const handleIqAssist = async () => {
    const values = await iqForm.validateFields()
    const { code, message: msg } = await iqAssistRecord({ no: dealNos, ...values })
    if (code == '0') {
      message.success(msg || '保存成功')
      setIqModalShow(false)
      iqForm.resetFields()
    } else {
      message.info(msg || '保存失败')
    }
  }


  return (
    <div>
      <Modal open={dealModalShow} title={dealTypeEnum.map[type]} footer={null} width={type == 'assist' ? 1050 : 550}
        onCancel={() => {
          setDealModalShow(false)
          intelligenceDealForm.resetFields()
        }}
      >
        <Form form={intelligenceDealForm} style={{ marginTop: '16px' }}>
          {renderContent()}
          {type != 'assist' && <div style={{ width: '100%', margin: '12px 0px', display: 'flex', justifyContent: 'center' }}>
            <Button style={{ marginRight: '14px' }}
              onClick={() => {
                setDealModalShow(false)
                intelligenceDealForm.resetFields()
              }}>取消</Button>
            <Button onClick={handleOk} type='primary' style={{ marginLeft: '14px' }}>确认</Button>
          </div>
          }
        </Form>
      </Modal>
      {/* IQModal--受上面的Modal控制 */}
      <Modal open={iqModalShow} onCancel={() => setIqModalShow(false)} title='IQ协查记录' onOk={handleIqAssist}>
        <Form form={iqForm}>
          <FormItem name='iqId' label='IQ反馈ID' rules={[{ required: true, message: '请输入！' }]}>
            <Input placeholder='请输入' />
          </FormItem>
          <FormItem label='提醒关注人'>
            <ProFormSelect name='notifyUserId' mode='multiple' placeholder='请输入' valueEnum={allEnums?.mapEnum?.distributeToList} showSearch />
            <div>说明: TP消息提醒对应成员关注该情报，关注人也可在其关注中查看对应情报</div>
          </FormItem>
          <FormItem name='analysisNote' label='分析说明'>
            <TextArea placeholder='请输入' rows={6} />
          </FormItem>
        </Form>
      </Modal>
    </div>
  )
}

export default IntelligenceDealModal