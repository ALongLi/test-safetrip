import React, { useState, useCallback, useEffect, useRef } from 'react'
import { useSelector } from 'react-redux'
import {
  Form,
  Card,
  Row,
  Col,
  Select,
  Input,
  Space,
  Button,
  message,
  notification,
  TreeSelect,
  Modal,
  Upload,
} from 'antd'
import { UploadOutlined } from '@ant-design/icons'
const { TextArea } = Input
import { getProdTenant, getProdCpPoint, getProdRequestNo,update } from '@/services/contract'
import { serviceEnumList } from '@/config/eventConfigEnum'
import EditTableBus from '../../component/EditTable'
import History from '../../component/History'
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

const Details = (props) => {
  const { query, goto } = props
  const { type, epNo = '' } = query
  const [serviceName, setServiceName] = useState(query.serviceName || '')
  const [tenantList, setTenantList] = useState([])
  const [epList, setEpList] = useState([])
  const [requestNoList, setRequestNoList] = useState([])
  const [form] = Form.useForm()
  const [details, setDetail] = useState(props.details)

  useEffect(() => {
    const init = async () => {
      if (query.serviceName == 'tenant_risk') {
        const res = await getProdTenant()
        setTenantList(res.body)
        const res2 = await getProdCpPoint({ tenant: details.tenantCode })
        setEpList(res2.body)
      }
      if (query.serviceName == 'risk') {
        const res2 = await getProdCpPoint({ tenant: 'finance' })
        setEpList(res2.body)
      }
      if (query.serviceName == 'risk_label') {
        const res2 = await getProdRequestNo()
        setRequestNoList(res2.body)
      }
      const newOwner = details.serviceContractOwner?.map((item) => {
        return `${item.name}(${item.empCode})`
      })
      form.setFieldValue('serviceContractOwner', newOwner || [])
    }
    init()
  }, [])
  const renderView = () => {
    let view = <></>
    switch (serviceName) {
      case 'tenant_risk':
        view = (
          <>
            <Col span={24}>
              <FormItem
                label="租户编码:"
                name="tenantCode"
                rules={[{ required: true, message: '请选择租户编码' }]}>
                <Select
                  placeholder="请选择租户编码"
                  showSearch
                  style={{ width: '100%' }}
                  allowClear
                  options={tenantList}
                  disabled={true}></Select>
              </FormItem>
            </Col>
            <Col span={24}>
              <FormItem
                label="接入点:"
                name="serviceCode"
                rules={[{ required: true, message: '请选择接入点' }]}>
                <Select
                  placeholder="请选择接入点"
                  showSearch
                  style={{ width: '100%' }}
                  allowClear
                  options={epList}
                  disabled={true}></Select>
              </FormItem>
            </Col>
          </>
        )
        break
      case 'risk':
        view = (
          <Col span={24}>
            <FormItem
              label="接入点:"
              name="serviceCode"
              rules={[{ required: true, message: '请选择接入点' }]}>
              <Select
                placeholder="请选择接入点"
                showSearch
                style={{ width: '100%' }}
                allowClear
                options={epList}
                disabled={true}></Select>
            </FormItem>
          </Col>
        )
        break
      case 'risk_label':
          view = (
            <Col span={24}>
              <FormItem
                label="请求编号:"
                name="serviceCode"
                rules={[{ required: true, message: '请求编号' }]}>
                <Select
                  placeholder="请选择请求编号"
                  showSearch
                  style={{ width: '100%' }}
                  allowClear
                  options={requestNoList}
                  disabled={true}></Select>
              </FormItem>
            </Col>
          )
          break
      case 'hotel':
        view = (
          <Col span={24}>
            <FormItem
              label="接入点:"
              name="serviceCode"
              rules={[{ required: true, message: '请输入接入点' }]}>
              <Input placeholder="请输入接入点" disabled={true} />
            </FormItem>
          </Col>
        )
        break
      case 'infosec':
        view = (
          <Col span={24}>
            <FormItem
              label="业务名称:"
              name="serviceCode"
              rules={[{ required: true, message: '请输入业务名称' }]}>
              <Input placeholder="请输入业务名称" disabled={true} />
            </FormItem>
          </Col>
        )
        break
        case 'userprofile':
          view = (
            <Col span={24}>
              <FormItem
                label="业务名称:"
                name="serviceCode"
                rules={[{ required: true, message: '请输入业务名称' }]}>
                <Input placeholder="请输入业务名称" disabled={true} />
              </FormItem>
            </Col>
          )
          break
    }
    return view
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
        }}>
        <Card title="基础信息">
          <Row gutter={16}>
            <Col span={24}>
              <FormItem
                label="接入服务:"
                name="serviceName"
                rules={[{ required: true, message: '请选择接入服务' }]}>
                <Select
                  placeholder="请选择接入服务"
                  showSearch
                  style={{ width: '100%' }}
                  allowClear
                  options={serviceEnumList}
                  disabled={true}></Select>
              </FormItem>
            </Col>
            {renderView()}
            <Col span={24}>
              <FormItem
                label="接入服务负责人:"
                name="serviceContractOwner"
                rules={[{ required: true, message: '请输入服务负责人' }]}>
                <Select
                  showSearch
                  mode="multiple"
                  placeholder="请输入接入服务负责人"
                  disabled={true}
                />
              </FormItem>
            </Col>
          </Row>
        </Card>
        <Card title={'契约入参'}>
          <Col span={24}>
            <FormItem label="" name="contractsIn" {...formItemLayout}>
              <EditTableBus query={query} />
            </FormItem>
          </Col>
        </Card>
        <Card title={'契约出参'}>
          <Col span={24}>
            <FormItem label="" name="contractsOut" {...formItemLayout}>
              <EditTableBus query={query} />
            </FormItem>
          </Col>
        </Card>
        <History goto={goto} query={query} />
        <div className={'tar mt20'}>
          <Space size={'large'}>
            <Button
              type="primary"
              onClick={() => {
                goto('/contract/contractService')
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
