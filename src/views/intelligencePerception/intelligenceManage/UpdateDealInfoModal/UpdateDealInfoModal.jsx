import React, { useState } from 'react'
import { Modal, Form, Radio, Button, Input, Select, message } from 'antd'
import { PlusOutlined, MinusCircleOutlined } from '@ant-design/icons';
import { ProFormTextArea,ProFormRadio } from '@ant-design/pro-form'
import { intelligenceProcess, getDetail } from '@/services/IntelligencePerception'

const { TextArea } = Input
const FormItem = Form.Item

const infoClassEnum = [
  { value: 'analysisNote', label: '分析说明' },
  { value: 'dispositionConclusion', label: '处置结论' },
  { value: 'relationInfo', label: '关联信息' },
]
const UpdateDealInfoModal = ({ initialValue, actionRef, setDetail, no, isModalShow, setIsModalShow }) => {
  const [dealInfoForm] = Form.useForm()
  const [infoClass, setInfoClass] = useState('analysisNote')


  const renderDealInfoFormContent = () => {
    let content
    switch (infoClass) {
      case 'analysisNote':
        content = <>
          <FormItem name="analysisNote" label="分析说明" rules={[{ required: true, message: '请选择信息分类！' }]}>
            <TextArea rows={6} />
          </FormItem>
        </>
        break
      case 'dispositionConclusion':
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
                labelCol={{ flex: '80px' }}
                name="dispositionConclusion"
                label="处置结论"
                placeholder="请输入处置结论"
              />
            }}
          </FormItem>

        </>
        break
      case 'relationInfo':
        content = <>
          <FormItem label='关联信息：' name='relationInfo'>
            <Form.List name={['relationInfo', 'list']} >
              {(fields, opt) => (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    rowGap: 16,
                  }}
                >
                  {fields.map((subField, index) => (
                    <div style={{ display: 'flex', alignItems: 'flex-start' }} key={index}>
                      <Form.Item
                        noStyle
                        name={[subField.name, 'relateKey']}
                        rules={[
                          ({ getFieldValue }) => ({
                            validator() {
                              const relateInfoArr = getFieldValue('relationInfo')?.list
                              const allKeys = relateInfoArr.map(item => {
                                return item?.relateKey
                              })
                              if (allKeys.length > 1 && new Set(allKeys).size !== allKeys.length) { //判断有重复
                                return Promise.reject(new Error('每种类型只可以添加一项'))
                              }
                              return Promise.resolve()
                            }
                          })]}
                      >
                        <Select placeholder="请选择" options={[{ value: 'orderId', label: '订单号' }, { value: 'uid', label: '用户UID' }, { value: 'iqId', label: 'IQ反馈ID' }]} />
                      </Form.Item>
                      <Form.Item noStyle name={[subField.name, 'relateInfo']}>
                        <TextArea placeholder="多个请换行输入" style={{ marginLeft: '4px' }} />
                      </Form.Item>
                      <MinusCircleOutlined
                        className="dynamic-delete-button"
                        onClick={() => {
                          opt.remove(subField.name);
                        }}
                      />
                    </div>
                  ))}
                  <Button type="dashed" onClick={() => opt.add()} block>
                    <PlusOutlined />
                  </Button>
                </div>
              )}
            </Form.List>
          </FormItem>
        </>

        break
    }
    return content
  }

  const updateDealInfo = async () => {
    const values = await dealInfoForm.validateFields()
    const newRelationInfo = {}
    values?.relationInfo?.list?.map(item => {
      newRelationInfo[item?.relateKey] = item?.relateInfo?.split('\n').map(item => item.trim())
    })
    const newValues = {
      ...values,
      no: [no],
      infoClass, //携带类别，去判断请求哪个接口
      ...infoClass == 'relationInfo' ? { 'relationInfo': newRelationInfo } : {}
    }
    const { code, message: msg } = await intelligenceProcess(newValues)
    if (code == '0') {
      message.success(msg || '保存成功')
      setIsModalShow(false)
      actionRef.current.reload() //更新日志信息
      // 重新请求detail数据
      const { code: detailCode, body: detailBody, message: detailMsg } = await getDetail({ no })
      detailCode == '0' ? setDetail({
        ...detailBody,
        latestInfo: {
          ...detailBody.analysisNote ? { analysisNote: detailBody.analysisNote } : {},
          ...detailBody.dispositionConclusion ? { dispositionConclusion: detailBody.dispositionConclusion } : {},
          ...detailBody.relationInfo && Object.keys(detailBody.relationInfo) != 0 ? { relationInfo: detailBody.relationInfo } : {}
        }
      }) : message.info(detailMsg || '请求失败')
    } else {
      message.info(msg || '保存失败')
    }

  }

  const transformInitialValue = (initialValue) => {
    const formattedRelationInfo = Object?.keys(initialValue?.relationInfo || {}).map(item => {
      return {
        relateKey: item,
        relateInfo: initialValue?.relationInfo?.[item].join('\n')
      }
    })
    return {
      ...initialValue,
      relationInfo: {
        list: formattedRelationInfo
      }
    }
  }



  return (
    <div>
      <Modal open={isModalShow} destroyOnClose onCancel={() => { setIsModalShow(false) }} title='处理信息' footer={false}>
        <Form form={dealInfoForm} initialValues={{ infoClass: 'analysisNote', ...transformInitialValue(initialValue) }}>
          <FormItem name="infoClass" label="信息分类" rules={[{ required: true, message: '请选择信息分类！' }]}>
            <Radio.Group defaultValue="analysisNote" onChange={(e) => setInfoClass(e.target.value)} options={infoClassEnum} optionType="button" />
          </FormItem>
          {
            renderDealInfoFormContent()
          }
          <div style={{ width: '100%', margin: '12px 0px', display: 'flex', justifyContent: 'center' }}>
            <Button onClick={updateDealInfo} type='primary' style={{ marginRight: '50px' }}>确认</Button>
            <Button onClick={() => { setIsModalShow(false) }}>取消</Button>
          </div>
        </Form>
      </Modal>
    </div>
  )
}
export default UpdateDealInfoModal
