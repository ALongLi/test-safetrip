import AuthWrapper from '@/components/AuthWrapper'
import { serviceEnumList } from '@/config/eventConfigEnum'
import { autoMapping, contractEdit, updatedecision, updatedetail } from '@/services/accessContract'
import { getProdTenant } from '@/services/contract'
import { ExclamationCircleOutlined } from '@ant-design/icons'
import { Button, Card, Col, Form, Input, Modal, Row, Select, Space } from 'antd'
import { useEffect, useRef, useState } from 'react'
import EditTableService from '../../component/EditTableService'
import EditTableServiceOut from '../../component/EditTableServiceOut'
import './index.ctc.css'
import './index.scss'
const { TextArea } = Input
const { confirm } = Modal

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
  const [form] = Form.useForm()
  const [details, setDetail] = useState(props.details)
  const [tenantList, setTenantList] = useState([])
  const [needUpdateObj, setNeedUpdate] = useState({ isUpdate: false, serviceConfigVersion: '' })

  const inputTableRef = useRef()
  const outputTableRef = useRef()
  useEffect(() => {
    ; (async function () {
      if (query.serviceName == 'tenant_risk') {
        const res = await getProdTenant()
        setTenantList(res.body)
      }
      if (type == 'edit' && details.serviceName) {
        const resDecision = await updatedecision({
          serviceContractId: query.serviceContractId,
          serviceName: details.serviceName,
          serviceCode: details.serviceCode,
          serviceVersion: details.serviceVersion,
        })
        if (resDecision.body.needUpdate == true) {
          //等于true，说明需要更新
          const res = await updatedetail({
            serviceContractId: query.serviceContractId,
            serviceName: details.serviceName,
            serviceCode: details.serviceCode,
            serviceVersion: details.serviceVersion,
          })
          confirm({
            title: '契约更新提醒',
            icon: <ExclamationCircleOutlined />,
            content: (
              <div>
                <div>检测到{details.serviceCode}契约有更新</div>

                {res.body.inputParams?.length == 0 && res.body.outputParams.length == 0 && (
                  <div className="cff0000">注:nse中入参和出参皆为空</div>
                )}
                <div className="cff0000">是否确认覆盖内容?</div>
              </div>
            ),
            onOk: () => {
              inputTableRef.current.update(res.body.inputParams)
              outputTableRef.current.update(res.body.outputParams)
              setNeedUpdate({
                isUpdate: true,
                serviceConfigVersion: resDecision.body.serviceConfigVersion,
              })
            },
            onCancel() {
              console.log('Cancel')
            },
          })
        }
      }
    })()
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
                disabled={true}></Select>
            </FormItem>
          </Col>
        )
        break
      case 'risk_label':
          view = (
            <Col span={24}>
              <FormItem
                label="接入编号:"
                name="serviceCode"
                rules={[{ required: true, message: '请选择接入编号' }]}>
                <Select
                  placeholder="请选择接入编号"
                  showSearch
                  style={{ width: '100%' }}
                  allowClear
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
  const submit = async (values) => {
    const inputMapData = inputTableRef.current.getMapp()
    const ouputMapData = outputTableRef.current.getMapp()
    if (ouputMapData.code == '-1') {
      Modal.info({ title: "校验出错", content: ouputMapData.msg })
      return
    }
    const param = {
      ...values,
      inputParams: handleParam(values.inputParams, inputMapData, 'input'),
      outputParams: handleParam(values.outputParams, ouputMapData, 'output'),
      eventName: details.eventName,
      eventVersion: details.eventVersion,
      //如果需要更新，传更新的版本号，否则取当前版本号，zbb这么搞的，写的真绕
      serviceVersion: needUpdateObj.isUpdate
        ? needUpdateObj.serviceConfigVersion
        : details.serviceVersion,
      serviceContractId: query.serviceContractId,
      status: details.status,
    }
    const res = await contractEdit(param)
    Modal.info({
      title: '保存结果',
      content: res.message,
      onOk: () => {
        if (res.code == '0') {
          location.href = `/contract/accessManage/detailsView?eventName=${details.eventName}&ruleVersion=${details.eventVersion}&type=view`
        }
      },
    })
    console.log(values)
  }
  const handleParam = (data = [], mappingData, type) => {
    const loopData = (data, parent) => {
      return data.map((item) => {
        const path = item.level == 0 ? [item.name] : [...parent.path, item.name]
        const mappingKey = type == 'input' ? 'mappingConfig' : 'mappingConfigs'
        if (item.children?.length > 0) {
          const newChildren = loopData(item.children, { ...item, path })
          return {
            ...item,
            [mappingKey]: mappingData[item.id],
            path,
            required: item.required == 'Y' ? true : false,
            children: newChildren,
          }
        } else {
          return {
            ...item,
            [mappingKey]: mappingData[item.id],
            required: item.required == 'Y' ? true : false,
            path,
          }
        }
      })
    }
    const newparam = loopData(data)
    return newparam
  }

  const handleMapping = async () => {
    Modal.confirm({
      title: '确认一键匹配吗？',
      icon: <ExclamationCircleOutlined />,
      content: '匹配结果将覆盖现有映射',
      okText: '确认',
      cancelText: '取消',
      onOk: async (close) => {
        //切换风险域时重新调下接口
        // showLoading()
        // 事件名称，版本，inputParams，
        const { eventName, eventVersion, inputParams } = details
        const res = await autoMapping({
          eventName,
          eventVersion,
          inputParams,
        })
        // hideLoading()
        // 更新数据
        inputTableRef.current.update(res.body)
        close()
      },
    })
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
                rules={[{ required: true, message: '请选择接入服务' }]}>
                <Input disabled={true} />
              </FormItem>
            </Col>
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
                label="服务编码:"
                name="serviceEncode"
                rules={[{ required: true, message: '请选择服务编码' }]}>
                <Select
                  placeholder="请选择服务编码"
                  showSearch
                  style={{ width: '100%' }}
                  allowClear
                  disabled={true}></Select>
              </FormItem>
            </Col>
          </Row>
        </Card>

        <Card title={'契约入参'} extra={<a onClick={handleMapping}>一键匹配</a>}>
          <Col span={24}>
            <FormItem label="" name="inputParams" {...formItemLayout}>
              <EditTableService query={query} tableRef={inputTableRef} details={details} />
            </FormItem>
          </Col>
        </Card>
        <Card title={'契约出参'}>
          <Col span={24}>
            <FormItem label="" name="outputParams" {...formItemLayout}>
              <EditTableServiceOut query={query} tableRef={outputTableRef} />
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
            {type == 'edit' && (
              <AuthWrapper auth={['FP37123', 'FP37122']}>
                <Button type="primary" htmlType="submit">
                  保存
                </Button>
              </AuthWrapper>
            )}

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
