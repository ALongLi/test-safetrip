import React, { useState,  useEffect } from 'react'
import {
  Form,
  Card,
  Row,
  Col,
  Select,
  Input,
  Space,
  Button,
  Modal,
} from 'antd'
const { TextArea } = Input
import { getAllEnum } from '@/services/eventConfig'
import { update } from '@/services/accessContract'
import EditTableBus from '../../component/EditTable'
import EditTableBusOut from '../../component/EditTableOut'
import AuthWrapper from '@/components/AuthWrapper'
import './index.ctc.css'

const FormItem = Form.Item
const layout = {
  labelCol: {
    xs: { span: 8 },
    sm: { span: 2 },
  },
  wrapperCol: {
    xs: { span: 16 },
    sm: { span: 10 },
  },
}
const formItemLayout = {
  // labelCol: {
  //   xs: { span: 3 },
  //   sm: { span: 3 },
  // },
  wrapperCol: {
    xs: { span: 24 },
    sm: { span: 24 },
  },
}
const columns = [
  {
    title: '字段名称',
    dataIndex: 'name',
    key: 'name',
  },
  {
    title: '类型',
    dataIndex: 'type',
  },
  {
    title: '是否必填',
    dataIndex: 'required',
  },
  {
    title: '字段描述',
    dataIndex: 'desc',
  },
]
const data = [
  {
    name: 'risklevel',
    type: 'int',
    required: '是',
    desc: '风险等级',
  },
  {
    name: 'risklabel',
    type: 'string',
    required: '是',
    desc: '风险标签',
  },
  {
    name: 'riskDetail',
    type: 'string',
    required: '是',
    desc: '风险详情',
  },
]
const Details = (props) => {
  const { query, goto } = props
  const { type, epNo = '' } = query
  const [eventEnum, setEventEnum] = useState([])
  const [form] = Form.useForm()
  const [details, setDetail] = useState(props.details)

  useEffect(() => {
    ; (async () => {
      const { code, body, message: msg } = await getAllEnum()
      const eventNameEnum = {}
      const newEvent = body?.map((item) => {
        return {
          label: item,
          value: item,
        }
      })
      setEventEnum(newEvent)
    })()
  }, [])

  const submit = async (values) => {
    const param = {
      ...values,
      contracts: handleParam(values.contracts),
      contractsOut: handleParam(values.contractsOut,'output'),
      ruleVersion: query.ruleVersion,
      status: details.status,
    }
    const res = await update(param)
    Modal.info({
      title: '保存结果',
      content: res.message,
      onOk: () => {
        if (res.code == '0') {
          location.href=`/contract/accessManage/detailsView?eventName=${query.eventName}&ruleVersion=${query.ruleVersion}&type=view`
        }
      },
    })
  }
  const handleParam = (data = [],type) => {
    const loopData = (data, parent) => {
      return data.map((item) => {
        const path = item.level == 0 ? [item.name] : [...parent.path, item.name]
        if (item.children?.length > 0) {
          const newChildren = loopData(item.children, { ...item, path })
          const obj= {
            ...item,
            path,
            required: item.required == 'Y' ? true : false,
            children: newChildren,
          }
          if(type=='output'){
            obj['mergeValue']=item.mergeValue?JSON.stringify(item.mergeValue):""  //出参传给后端转成字符串
          }
          return obj
        } else {
          const obj= {
            ...item,
            required: item.required == 'Y' ? true : false,
            path,
          }
          if(type=='output'){
            obj['mergeValue']=item.mergeValue?JSON.stringify(item.mergeValue):""  //出参传给后端转成字符串
          }
          return obj
        }
      })
    }
    const newparam = loopData(data)
    return newparam
  }
  return (
    <div>
      <Form
        layout="horizontal"
        labelAlign="right"
        submitter={false}
        form={form}
        {...layout}
        initialValues={{
          ...details,
        }}
        onFinish={submit}>
        <Card title="基础信息">
          <Row gutter={16}>
            <Col span={24}>
              <FormItem
                label="事件名称:"
                name="eventName"
                rules={[{ required: true, message: '请选择事件名称' }]}>
                <Select
                  placeholder="请选择事件名称"
                  showSearch
                  style={{ width: '100%' }}
                  allowClear
                  options={eventEnum}
                  disabled={type == 'edit'}
                  onChange={(val) => { }}></Select>
              </FormItem>
            </Col>
          </Row>
        </Card>

        <Card title={'契约入参'}>
          <Col span={24}>
            <FormItem label="" name="contracts" {...formItemLayout}>
              <EditTableBus query={query} contractType={'accessManage'} />
            </FormItem>
          </Col>
        </Card>
        <Card title={'契约出参'}>
          <Col span={24}>
            {/* <Table columns={columns} dataSource={data} /> */}
            <FormItem label="" name="contractsOut" {...formItemLayout}>
              <EditTableBusOut query={query} />
            </FormItem>
          </Col>
        </Card>
        {type === 'edit' && (
          <>
            <Card>
              <Row gutter={16}>
                <Col span={24}>
                  <FormItem
                    label="变更描述:"
                    name="remark"
                    rules={[{ required: true, message: '请输入变更描述' }]}>
                    <TextArea placeholder="请输入备注" rows={4} maxLength={256} />
                  </FormItem>
                </Col>
              </Row>
            </Card>
          </>
        )}
        <div className={'tar mt20'}>
          <Space size={'large'}>
            <AuthWrapper auth={['FP37123','FP37122']}>
              <Button type="primary" htmlType="submit">
                保存
              </Button>
            </AuthWrapper>
            <Button
              type="primary"
              onClick={() => {
                goto('/riskin/eventConfig')
              }}>
              返回列表页
            </Button>
          </Space>
        </div>
      </Form>
    </div>
  )
}

export default Details
