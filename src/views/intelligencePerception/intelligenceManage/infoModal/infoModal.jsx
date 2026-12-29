import React, { useEffect, useState } from 'react'
import { Modal, Form, Input, Select, message } from 'antd'
import { getTripPalGroupList, sendNotify } from '@/services/IntelligencePerception'

const { TextArea } = Input
const InfoModal = ({ actionRef, no, isModalShow, setIsModalShow }) => {
  const FormItem = Form.Item
  const [infoForm] = Form.useForm()
  const [groupEnum, setGroupEnum] = useState([])


  useEffect(() => {
    ; (async () => {
      const { code, body } = await getTripPalGroupList()
      if (code == '0') {
        const newEnum = body?.map(item => { return { value: item?.groupId, label: item?.groupName } })
        setGroupEnum(newEnum)
      }
    })()
  }, [])

  const sendTpInfo = async () => {
    const values = await infoForm.validateFields()
    const { code, message: msg } = await sendNotify({ ...values, no })
    if (code == '0') {
      message.success('请求成功')
      setIsModalShow(false)
      infoForm.resetFields()
      actionRef ? actionRef.current.reload() : null //详情页需要重新请求日志，列表页不需要
    } else {
      message.info(msg || '请求失败')
    }
  }

  return (
    <Modal
      open={isModalShow}
      onCancel={() => { 
        setIsModalShow(false)
        infoForm.resetFields()
       }}
      title='TP消息通知'
      cancelText='关闭' okText='发送'
      onOk={sendTpInfo}
    >
      <Form form={infoForm} style={{ marginTop: '20px' }}>
        <FormItem
          name="message"
          label="通知内容"
          rules={[{ required: true, message: '请输入通知内容！' }]}>
          <TextArea placeholder='请输入' />
        </FormItem>
        <FormItem
          name="groupId"
          label="TP群通知"
          rules={[{ required: true, message: '请输入通知内容！' }]}>
          <Select placeholder='请选择' options={groupEnum} />
        </FormItem>
      </Form>
    </Modal>
  )
}

export default InfoModal