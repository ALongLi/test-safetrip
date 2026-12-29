import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react'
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
import { UploadOutlined, ExclamationCircleOutlined } from '@ant-design/icons'
import { checkQualified } from '@/util/common'
const { TextArea } = Input
const { confirm } = Modal
import {
  getProdTenant,
  getProdCpPoint,
  getProdRequestNo,
  update,
  syncServiceContract,
  getContractOwner,
} from '@/services/contract'
import EditTableBus from '../../component/EditTable'
import { serviceEnumList } from '@/config/eventConfigEnum'
import './index.ctc.css'
import './index.scss'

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
  const [owenOption, setOwenOption] = useState([]) //负责人下拉框
  const [serviceContractOwner, setSelectOpt] = useState([]) //负责人选中后，提交到后端的结构
  const [isUpdate, setIsUpdate] = useState(false)
  const inputTableRef = useRef()
  const outputTableRef = useRef()
  let timeout

  useEffect(() => {
    const init = async () => {
      if (['tenant_risk', 'risk', 'risk_label'].includes(query.serviceName)) {
        const res = await getProdTenant()
        setTenantList(res.body)
        const res2 = await getProdCpPoint({ tenant: details.tenantCode || 'finance' })
        setEpList(res2.body)

        const syncdataRes = await syncdata({
          serviceName: query.serviceName,
          serviceCode: query.serviceCode,
          ruleVersion: query.ruleVersion,
        })
      }
      if (query.serviceName == 'risk') {
        //如果是反欺诈平台，再调一下接入点列表接口， 复制进来的需要用到
        const res2 = await getProdCpPoint({ tenant: 'finance' })
        setEpList(res2.body)
      }
      if (query.serviceName == 'risk_label') {
        //实时画像标签平台
        const res = await getProdRequestNo()
        setRequestNoList(res.body)

      }

      const newOptionOwner = []
      const newSelectOwner = details.serviceContractOwner?.map((item) => {
        newOptionOwner.push({ label: `${item.name}(${item.empCode})`, value: item.account })
        return `${item.account}`
      })
      form.setFieldValue('serviceContractOwnerVal', newSelectOwner || [])
      setOwenOption(newOptionOwner)
      setSelectOpt(details.serviceContractOwner || [])
    }
    if (['edit', 'copy'].includes(type)) {
      init()
    }
  }, [])
  const syncdata = async ({ serviceName, serviceCode, ruleVersion }) => {
    const syncData = await syncServiceContract({
      serviceName,
      serviceCode,
      ruleVersion,
    })
    const { add, delete: deleteData, update, bizContractIn, bizContractOut } = syncData.body
    if (add.length > 0 || deleteData.length > 0 || update.oldFieldInfo) {
      confirm({
        title: '契约更新提醒',
        icon: <ExclamationCircleOutlined />,
        content: (
          <div>
            <div>检测到{query.serviceCode}原引擎契约有更新</div>

            {bizContractIn.length == 0 && bizContractOut.length == 0 && (
              <div className="cff0000">注:nse中入参和出参皆为空</div>
            )}
            <div className="cff0000">是否确认覆盖内容?</div>
          </div>
        ),
        onOk() {
          inputTableRef.current.update(syncData.body.bizContractIn)
          outputTableRef.current.update(syncData.body.bizContractOut)
        },
        onCancel() {
          console.log('Cancel')
        },
      })
    }
  }
  //新建时调用的
  const syncForAdd = async (val, type) => {
    let res = await syncServiceContract({
      serviceName,
      serviceCode: val,
      ruleVersion: 0,
    })
    const { bizContractIn = [], bizContractOut = [] } = res.body
    confirm({
      title: '契约更新提醒',
      icon: <ExclamationCircleOutlined />,
      content: (
        <div>
          {bizContractIn.length == 0 && bizContractOut.length == 0 && (
            <div className="cff0000">注:nse中入参和出参皆为空</div>
          )}
          <div className="cff0000">是否确认覆盖内容?</div>
        </div>
      ),
      onOk() {
        inputTableRef.current.update(bizContractIn)
        outputTableRef.current.update(bizContractOut)
      },
      onCancel() {
        console.log('Cancel')
      },
    })
  }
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
                  disabled={type == 'edit'}
                  onChange={async (val) => {
                    const res = await getProdCpPoint({ tenant: val })
                    setEpList(res.body)
                    form.setFieldsValue({ serviceCode: '' })
                  }}></Select>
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
                  disabled={type == 'edit'}
                  onChange={async (val) => {
                    syncForAdd(val)
                  }}></Select>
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
                disabled={type == 'edit'}
                onChange={(val) => {
                  syncForAdd(val)
                }}></Select>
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
              rules={[{ required: true, message: '请选择请求编号' }]}>
              <Select
                placeholder="请选择请求编号"
                showSearch
                style={{ width: '100%' }}
                allowClear
                options={requestNoList}
                disabled={type == 'edit'}
                onChange={(val) => {
                  syncForAdd(val, serviceName)
                }}></Select>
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
              rules={[{ required: true, message: '请输入接入点' }, { validator: checkQualified }]}>
              <Input placeholder="请输入接入点" disabled={type == 'edit'} />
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
              rules={[
                { required: true, message: '请输入业务名称' },
                { validator: checkQualified },
              ]}>
              <Input placeholder="请输入业务名称" disabled={type == 'edit'} />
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
              rules={[
                { required: true, message: '请输入业务名称' },
                { validator: checkQualified },
              ]}>
              <Input placeholder="请输入业务名称" disabled={type == 'edit'} />
            </FormItem>
          </Col>
        )
        break
    }
    return view
  }
  const submit = async (values) => {
    await inputTableRef.current.checkForm()
    await outputTableRef.current.checkForm()
    let param = {
      ...values,
      contractsIn: handleParam(values.contractsIn),
      contractsOut: handleParam(values.contractsOut),
      serviceContractOwner,
    }
    if (type == 'edit') {
      param = {
        ...param,
        ruleVersion: query.ruleVersion,
        status: details.status,
        isEnable: details.isEnable,
      }
    }
    const res = await update(param)
    Modal.info({
      title: '保存结果',
      content: res.message,
      onOk: () => {
        if (res.code == '0') {
          goto('/contract/contractService')
        }
      },
    })
    console.log(values)
  }
  const handleParam = (data = []) => {
    const loopData = (data, parent) => {
      return data.map((item) => {
        const path = item.level == 0 ? [item.name] : [...parent.path, item.name]
        if (item.children?.length > 0) {
          const newChildren = loopData(item.children, { ...item, path })
          return {
            ...item,
            path,
            required: item.required == 'Y' ? true : false,
            children: newChildren,
          }
        } else {
          return {
            ...item,
            required: item.required == 'Y' ? true : false,
            path,
          }
        }
      })
    }
    const newparam = loopData(data)
    return newparam
  }
  const getContractoBySearch = (value, callback) => {
    if (timeout) {
      clearTimeout(timeout)
      timeout = null
    }
    const getOwen = async () => {
      const { code, body = {} } = await getContractOwner({ account: value })
      if (code == '0' && Object.keys(body || {}).length > 0) {
        setOwenOption([{ label: `${body.name}(${body.empCode})`, value: body.account }])
      } else {
        setOwenOption([])
      }
    }
    if (value) {
      timeout = setTimeout(getOwen, 300)
    }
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
                label="接入服务:"
                name="serviceName"
                rules={[{ required: true, message: '请选择接入服务' }]}>
                <Select
                  placeholder="请选择接入服务"
                  showSearch
                  style={{ width: '100%' }}
                  allowClear
                  options={serviceEnumList}
                  disabled={type == 'edit'}
                  onChange={async (val) => {
                    if (val == 'tenant_risk') {
                      const res = await getProdTenant()
                      setTenantList(res.body)
                    }
                    if (val == 'risk_label') {
                      //实时画像标签平台
                      const res = await getProdRequestNo()
                      setRequestNoList(res.body)
                    }
                    if (val == 'risk') {
                      const res2 = await getProdCpPoint({ tenant: 'finance' })
                      setEpList(res2.body)
                    }
                    setServiceName(val)

                    form.setFieldsValue({ serviceCode: '', tenantCode: '' })
                    let contractsOut = []
                    if (val == 'infosec') {
                      // 信安
                      contractsOut = [
                        {
                          id: 'add_01744179237684',
                          level: 0,
                          name: 'riskInfos',
                          dataType: 'List<Map>',
                          required: true,
                          desc: 'riskInfos',
                          path: ['riskInfos'],
                        },
                        {
                          id: 'add_01744179112193',
                          level: 0,
                          name: 'scoreInfos',
                          dataType: 'Map',
                          required: true,
                          desc: 'scoreInfos',
                          path: ['scoreInfos'],
                        },
                      ]
                    } else if (['tenant_risk', 'risk', 'hotel'].includes(val)) {
                      //引擎、反欺诈、酒店风控
                      contractsOut = [
                        {
                          id: 'add_01744179237684',
                          level: 0,
                          name: 'results',
                          dataType: 'Map',
                          required: true,
                          desc: 'results',
                          path: ['results'],
                        },
                        {
                          id: 'add_01744179112193',
                          level: 0,
                          name: 'resultsGroupByScene',
                          dataType: 'Map',
                          required: true,
                          desc: 'resultsGroupByScene',
                          path: ['resultsGroupByScene'],
                        },
                      ]
                    }
                    outputTableRef.current.update(contractsOut)
                  }}></Select>
              </FormItem>
            </Col>
            {renderView()}
            <Col span={24}>
              <FormItem
                label="接入服务负责人:"
                name="serviceContractOwnerVal"
                rules={[{ required: true, message: '请输入接入服务负责人域账号' }]}>
                <Select
                  showSearch
                  mode="multiple"
                  placeholder="请输入接入服务负责人域账号"
                  options={owenOption}
                  onSearch={getContractoBySearch}
                  onChange={(val, options) => {
                    console.log(val)
                    const tmp = options.map((item) => {
                      const regList = item.label.match(/(.*)\((\w+)\)/)
                      return {
                        name: regList[1],
                        empCode: regList[2],
                        account: item.value,
                        mail: `${item.value}@trip.com`,
                      }
                    })
                    setSelectOpt(tmp)
                  }}
                />
              </FormItem>
            </Col>
          </Row>
        </Card>

        <Card title={'契约入参'}>
          <Col span={24}>
            <FormItem label="" name="contractsIn" {...formItemLayout}>
              <EditTableBus
                query={query}
                tableRef={inputTableRef}
                parentFormRef={form}
                contractType={'contractService'}
              />
            </FormItem>
          </Col>
        </Card>
        <Card title={'契约出参'}>
          <Col span={24}>
            <FormItem label="" name="contractsOut" {...formItemLayout}>
              <EditTableBus query={query} tableRef={outputTableRef} parentFormRef={form} />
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
                    name="comment"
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
            <Button type="primary" htmlType="submit">
              保存
            </Button>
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
