import React, { useState, useEffect } from 'react'
import { Form, Card, Row, Col, Select, Input, Space, Button, Table } from 'antd'
import { getAllEnum } from '@/services/eventConfig'
import { contractList } from '@/services/accessContract'
import EditTableBus from '../../component/EditTable'
import EditTableBusOut from '../../component/EditTableOut'
import History from '../../component/HistoryService'
import { serviceEnum } from '@/config/eventConfigEnum'
import AuthWrapper from '@/components/AuthWrapper'
import { t } from '../locale'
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
// 表格列改为组件内按需构造，避免在模块加载（SSR 收集页面数据）阶段调用 translate 触发无请求上下文错误
const getColumns = () => [
  {
    title: t('accessManage.column.fieldName'),
    dataIndex: 'name',
    key: 'name',
  },
  {
    title: t('accessManage.column.type'),
    dataIndex: 'type',
  },
  {
    title: t('accessManage.column.required'),
    dataIndex: 'required',
  },
  {
    title: t('accessManage.column.fieldDesc'),
    dataIndex: 'desc',
    width: 350,
  },
]
const Details = (props) => {
  const { query, goto } = props
  const { type, epNo = '' } = query
  const [eventEnum, setEventEnum] = useState([])
  const [form] = Form.useForm()
  const [details, setDetail] = useState(props.details)
  const [contractData, setContractData] = useState(null)

  useEffect(() => {
    ;(async () => {
      const { code, body, message: msg } = await getAllEnum()
      const eventNameEnum = {}
      const newEvent = body?.map((item) => {
        return {
          label: item,
          value: item,
        }
      })
      const res = await contractList({
        pageNo: 1,
        pageSize: 1000,
        eventName: query.eventName,
        eventVersion: props.details.ruleVersion,
      })
      setContractData(res.body.data)
      setEventEnum(newEvent)
    })()
  }, [])

  const renderHistory = () => {
    if (query.from == '0') {
      return <></>
    }
    return (
      <>
        {contractData && <History goto={goto} query={query} contractData={contractData} />}
        <div className={'tar mt20'}>
          <Space size={'large'}>
            <Button
              type="primary"
              onClick={() => {
                goto('/riskin/eventConfig')
              }}>
              {t('accessManage.action.backToList')}
            </Button>
          </Space>
        </div>
      </>
    )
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
        <Card title={t('accessManage.section.basicInfo')}>
          <Row gutter={16}>
            <Col span={24}>
              <FormItem
                label={t('accessManage.field.eventName')}
                name="eventName"
                rules={[{ required: true, message: t('accessManage.validate.eventNameRequired') }]}>
                <Select
                  placeholder={t('accessManage.placeholder.eventName')}
                  showSearch
                  style={{ width: '100%' }}
                  allowClear
                  options={eventEnum}
                  disabled={true}
                  onChange={(val) => {}}></Select>
              </FormItem>
            </Col>
          </Row>
        </Card>

        <Card title={t('accessManage.section.requestParams')}>
          <Col span={24}>
            <FormItem label="" name="contracts" {...formItemLayout}>
              <EditTableBus query={query} />
            </FormItem>
          </Col>
        </Card>
        <Card title={t('accessManage.section.responseParams')}>
          <Col span={24}>
            {/* <Table columns={columns} dataSource={data} /> */}
            <FormItem label="" name="contractsOut" {...formItemLayout}>
              <EditTableBusOut query={query} />
            </FormItem>
          </Col>
        </Card>
      </Form>
      {renderHistory()}
    </div>
  )
}

export default Details
