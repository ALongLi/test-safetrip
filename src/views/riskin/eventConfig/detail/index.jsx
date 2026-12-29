import React, { useEffect, useRef, useState } from 'react'
import { Button, message, Card, Modal, Tag, Form, Input, Space, Drawer, Select, Table } from 'antd'
import ProForm, {
  ProFormText,
  ProFormSelect,
  ProFormTextArea,
  ProFormRadio,
  ProFormList,
  ProFormDependency,
  ProFormDigit,
} from '@ant-design/pro-form'
import ProTable from 'csr!@ant-design/pro-table'
import { CloseCircleOutlined, SmileOutlined } from '@ant-design/icons'
import RiskInCard from '../riskInCard/riskInCard'
import FlowDescView from '../flowDescView'
import { Expression } from '@/components/Expression'
import FlowChart from '@/components/FlowChart'
import { FLOW_TYPE } from '@/components/FlowChart/config/flows'
import { NODE_TYPE } from '@/components/FlowChart/config/nodes'
import { NODE_NAME_TYPE } from '@/util/flow'
import {
  createEventConfig,
  getTenant,
  getCpList,
  getOriginCpList,
  getDetail,
  updateEventConfig,
  getHistoryVersion,
  getBizLineList,
  createBizLine,
} from '@/services/eventConfig'
import { getContractOwner } from '@/services/contract'
import { convertExpressionToStr } from '@/util/expression'
import { statusEnum, serviceEnum, tempTypeToFlowType } from '@/config/eventConfigEnum'
import { convertStrToExpression } from '@/util/expression'
import { initValue } from '@/components/Expression/service'
import AuthWrapper from '@/components/AuthWrapper'
import AbilityStatus from '@/components/AbilityStatus'
import './index.scss'
import './index.ctc.css'

const layout = {
  labelCol: {
    flex: '144px',
  },
}
const flowErrMsg = {
  '000': '校验通过',
  '001': '服务节点中使用了未配置的服务',
  '002': '服务节点中重复使用了配置服务',
  '003': '接入服务配置至少存在一条',
  '004': '同一路由节点下接入服务不能重复，请检查',
}
const FormItem = Form.Item
function Details({ goto, query }) {
  const { type, eventName, version, isHistory } = query
  const [form] = Form.useForm()
  const formRef = useRef()
  const actionRef = useRef()
  const drawerFormRef = useRef()
  const [tenantEnum, setTenantEnum] = useState({}) //所有租户列表
  const [allCpListEnum, setAllCpListEnum] = useState([]) //所有cp点枚举
  const [details, setDetails] = useState({})
  const [historyVersionData, setHistoryVersionData] = useState([])
  const [routeModalVisible, setRouteModalVisible] = useState(false)
  const [serviceModalVisible, setServiceModalVisible] = useState(false)
  const [flowChart, setFlow] = useState({}) //保存流图信息
  const [currentNode, setCurrentNode] = useState({
    //保存当前节点信息
    nodeId: '',
    data: { busiData: { name: '', desc: '', recogniList: [] } },
  })
  const [currentServicesEnum, setCurrentServicesEnum] = useState({}) //保存当前已经配置过的服务，便于后续节点编辑时使用
  const [ownerOption, setOwnerOption] = useState([]) //下拉框用到的用户
  const [selectOpt, setSelectOpt] = useState([]) //选中后提交给服务端用的格式
  const [bizLineOptions, setBizLineOptions] = useState([])
  const [bizLineModalOpen, setBizLineModalOpen] = useState(false)
  const [bizLineForm] = Form.useForm()
  const [bizLineSaving, setBizLineSaving] = useState(false)
  let timeout

  const normalizeBizLineOptions = (list = []) =>
    (list || []).filter(Boolean).map((name) => ({ label: name, value: name }))

  const loadBizLineOptions = async () => {
    const { code, body } = await getBizLineList()
    if (code == '0') {
      const options = normalizeBizLineOptions(body)
      setBizLineOptions(options)
      return options
    }
    return []
  }

  const historyVersionTableCols = [
    {
      title: 'id',
      dataIndex: 'id',
      hideInTable: true,
    },
    {
      title: '事件名称',
      dataIndex: 'eventName',
    },
    {
      title: '版本',
      dataIndex: 'ruleVersion',
    },
    {
      title: '运行状态',
      dataIndex: 'status',
      width: 200,
      valueEnum: {
        DRAFT: { text: '草稿版本', status: 'Warning' },
        GRAY: { text: '灰度版本', status: 'Processing' },
        ONLINE: { text: '线上版本', status: 'Processing' },
        HISTORY: { text: '历史版本', status: 'Default' },
      },
    },
    {
      title: '接入服务',
      dataIndex: 'service',
      render: (_, { services }) => {
        return (
          <>
            {services ? (
              <>
                {services.map((serviceItem) => {
                  const { serviceName, serviceEncode, extParams } = serviceItem
                  const serviceText = extParams
                    ? serviceEnum[serviceName].text +
                    '-' +
                    extParams?.['tenantId'] +
                    '-' +
                    serviceEncode
                    : serviceEnum[serviceName].text + '-' + serviceEncode
                  return <Tag style={{ marginBottom: '4px' }}>{serviceText}</Tag>
                })}
              </>
            ) : (
              <>-</>
            )}
          </>
        )
      },
    },
    {
      title: '创建人',
      dataIndex: 'createUserName',
    },
    {
      title: '创建时间',
      dataIndex: 'createAt',
    },
    {
      title: '更新人',
      dataIndex: 'updateUserName',
    },
    {
      title: '更新时间',
      dataIndex: 'updateAt',
    },
    {
      title: '描述',
      dataIndex: 'desc',
      ellipsis: true,
    },
    {
      title: '操作',
      width: 80,
      valueType: 'option',
      fixed: 'right',
      align: 'center',
      render: (_, record) => [
        <AuthWrapper auth={['FP37124']}>
          <a
            key="view"
            onClick={() => {
              goto(
                `/riskin/eventConfig/detail?type=view&isHistory=true&eventName=${eventName}&version=${record?.ruleVersion}`
              )
            }}>
            查看
          </a>
        </AuthWrapper>,
        <AuthWrapper auth={['FP37122', 'FP37123']}>
          <a
            key="edit"
            onClick={() => {
              goto(
                `/riskin/eventConfig/detail?type=edit&eventName=${eventName}&version=${record?.ruleVersion}`
              )
            }}>
            编辑
          </a>
        </AuthWrapper>,
      ],
    },
  ]

  useEffect(() => {
    (async () => {
      let details
      // 获取金融租户列表枚举
      const { code: tenantCode, body: tenantBody, message: tanantMsg } = await getTenant()
      tenantCode == '0' ? setTenantEnum(tenantBody) : message.info(tanantMsg)

      // 获取CP点列表枚举
      const { code: cplistCode, body: cplistBody, message: cplistMsg } = await getOriginCpList()
      cplistCode == '0' ? setAllCpListEnum(cplistBody) : message.info(cplistMsg)

      // 业务线下拉
      await loadBizLineOptions()

      //获取事件配置详情
      if (type != 'add') {
        const {
          code: detailCode,
          body: detailBody,
          message: detailMsg,
        } = await getDetail({ eventName, version })
        if (detailCode == '0') {
          detailBody?.services.map((item) => {
            item.serviceContractOwnerValue = item.serviceContractOwner.map((owenItem) => {
              return owenItem.label
            })
            item.extParams ? (item.extParams = item?.extParams?.['tenantId']) : null
            item.__isInitial = true  // 添加初始标记
          })
          const tmpSelectOpt = []
          detailBody.eventConfigOwnerVal = detailBody.eventConfigOwner?.map((item) => {
            tmpSelectOpt.push({ label: `${item.name}(${item.empCode})`, value: item.account })
            return item.account
          })
          setDetails(detailBody)
          setOwnerOption(tmpSelectOpt)
          setSelectOpt(detailBody.eventConfigOwner || [])
          details = detailBody
          formRef.current.setFieldsValue(detailBody)
        }
      }

      //获取事件配置版本列表
      if (type == 'view' && !isHistory) {
        //不是从历史版本-查看进入的，才展示历史版本信息
        const {
          code: historyCode,
          body: historyBody,
          message: historyMsg,
        } = await getHistoryVersion({ eventName })
        historyCode == '0' ? setHistoryVersionData(historyBody) : message.info(historyMsg)
      }

      //创建流图
      const flow = new FlowChart({
        containerId: 'flow-strategy',
        type:
          type == 'add'
            ? FLOW_TYPE.SERVICE_PARALLEL
            : tempTypeToFlowType[details?.tempType] || FLOW_TYPE.SERVICE_PARALLEL,
        graphData:
          (details?.flowConfig?.graphJson && JSON.parse(details?.flowConfig?.graphJson)) || {}, //mockData
        maxServiceNodesNum: details?.services.length || 1,
        onNodeClick: (nodeId, data, event) => {
          type == 'view' ? nodeDbClick(nodeId, data, flow) : null
        },
        onNodeDbClick: (nodeId, data, event) => {
          type != 'view' ? nodeDbClick(nodeId, data, flow) : null
        },
        onNodeEdit: (nodeId, data) => {
          nodeDbClick(nodeId, data, flow)
        },
        renderNodeContent: (nodeId, data) => {
          let content
          if (NODE_TYPE.SERVICE == data.nodeData.type) {
            content = data.busiData.desc || '服务'
          } else if (NODE_TYPE.ROUTE == data.nodeData.type) {
            content = data.busiData.desc || '路由'
          } else if (NODE_TYPE.ROUTE_DEFAULT == data.nodeData.type) {
            content = data.busiData.desc || 'default'
          }
          // 添加 asyncResult 标签逻辑
          return (
            <div >
              {content}
              {data?.busiData?.asyncResult === 'false' && (
                <Tag
                  color="blue"
                  style={{
                    marginLeft: 8,

                    fontSize: 12,
                    verticalAlign: 'middle'
                  }}>
                  异步
                </Tag>
              )}
            </div>
          )
        },
      })
      setFlow(flow)
    })()
  }, [])

  //改变接入服务类型
  const changeServiceType = (val) => {
    flowChart.options.type = FLOW_TYPE[tempTypeToFlowType[val]]
    flowChart.options.graphData = {}
    flowChart.reInit()
  }

  /**
   * 改变流图的maxServiceNodesNum，便于在当前服务节点超过服务数量时，限制新增
   */
  const changeFlowServiceNum = (maxCount) => {
    flowChart.changeServiceNum(maxCount)
  }

  // 双击节点
  const nodeDbClick = async (nodeId, data, flow, nodeItemId) => {
    flow.unHighlight()
    switch (data.nodeData.type) {
      case NODE_TYPE.ROUTE:
        setCurrentNode({ nodeId, data })

        setRouteModalVisible(true)
        break
      case NODE_TYPE.SERVICE:
        //如果点击的是服务节点，先校验接入服务配置中是否填写完整
        const servicesArr = formRef.current.getFieldValue('services')
        const serviceMapEnum = {} //存放节点双击时，配置的服务可选项
        let isWhole = true
        for (const service of servicesArr) {
          if (!service.serviceName || !service.serviceCode || !service.serviceEncode) {
            isWhole = false
            break
          }
          if (service.serviceName === 'tenant_risk' && !service.extParams) {
            //tenant_risk有租户码
            isWhole = false
            break
          }
          let text =
            service?.serviceName == 'tenant_risk'
              ? serviceEnum[service?.serviceName].text +
              '-' +
              service?.extParams +
              '-' +
              service?.serviceEncode
              : (text = serviceEnum[service?.serviceName].text + '-' + service?.serviceEncode)
          let value =
            service?.serviceName == 'tenant_risk'
              ? service?.serviceName + '-' + service?.extParams + '-' + service?.serviceEncode
              : service?.serviceName + '-' + service?.serviceEncode
          serviceMapEnum[value] = text
        }

        if (!isWhole) {
          Modal.info({ content: '服务配置内容存在为空，请先完善接入服务配置' })
        } else {
          setCurrentServicesEnum(serviceMapEnum)
          setCurrentNode({ nodeId, data })
          setServiceModalVisible(true)
        }
        break
      case NODE_TYPE.ROUTE_DEFAULT:
        setCurrentNode({ nodeId, data })
        // setRouteModalVisible(true)
        break
    }
  }

  /**
   * drawer-确定--保存信息
   */
  const saveNodeInfo = () => {
    const param = drawerFormRef.current.getFieldValue()
    const {
      nodeId,
      data: { busiData, nodeData },
    } = currentNode

    if (nodeData.type == NODE_TYPE.SERVICE) {
      const serviceName = param?.serviceNameAndCode.split('-')[0]
      const isTenantRisk = serviceName === 'tenant_risk'
      const serviceEncode = isTenantRisk
        ? param?.serviceNameAndCode.split('-')[2]
        : param?.serviceNameAndCode.split('-')[1]
      const tenantId = isTenantRisk ? param?.serviceNameAndCode.split('-')[1] : null
      const services = formRef.current.getFieldValue('services')
      let serviceCode = ''
      if (services) {
        const matchedService = services.find(service => {
          if (isTenantRisk) {
            return service.serviceName === serviceName &&
              service.extParams === tenantId &&
              service.serviceEncode === serviceEncode
          } else {
            return service.serviceName === serviceName &&
              service.serviceEncode === serviceEncode
          }
        })
        serviceCode = matchedService?.serviceCode || '' // 提取 serviceCode
      }

      flowChart.updateNodeData(nodeId, {
        ...param,
        name: param.name ? param.name : `${NODE_NAME_TYPE.SERVICE}_${Date.now()}`,
        serviceName,
        serviceCode,
        serviceEncode:
          serviceName == 'tenant_risk'
            ? param?.serviceNameAndCode.split('-')[2]
            : param?.serviceNameAndCode.split('-')[1],
        desc: currentServicesEnum[param?.serviceNameAndCode],
        ...(serviceName === 'tenant_risk'
          ? {
            extParams: {
              tenantId: param?.serviceNameAndCode.split('-')[1],
            },
          }
          : {}),
      })
      setServiceModalVisible(false)
    } else if (nodeData.type == NODE_TYPE.ROUTE) {
      const formattedExpression = convertExpressionToStr(param?.identifyCondition)
      flowChart.updateNodeData(nodeId, {
        name: param.name ? param.name : `${NODE_NAME_TYPE.ROUTE}_${Date.now()}`,
        desc: param.nodeDesc,
        nodeDesc: param.nodeDesc,
        conditions: formattedExpression,
        region: param.region,
      })
      setRouteModalVisible(false)
    }
  }

  /**
   * 保存前的流图校验
   *  1.校验配置的服务是否都被使用了
   *  2.非条件路由下，校验多个服务节点使用同一个服务配置
   *  3.校验是否服务节点中使用的是未配置的服务(如：服务配置改了，但节点中未改)
   *  services: 配置服务
   *  serviceFlowNodes: 服务节点
   */
  const checkServices = (services, serviceFlowNodes) => {
    let servicesMap = {}
    services.map((item) => {
      let keyName =
        item?.serviceName == 'tenant_risk'
          ? item?.serviceName + '-' + item?.extParams + '-' + item?.serviceEncode
          : item?.serviceName + '-' + item?.serviceEncode
      servicesMap[keyName] = 0
    })
    for (const serviceNode of serviceFlowNodes) {
      const { serviceName, serviceEncode, extParams } = serviceNode
      let serviceDesc =
        serviceName == 'tenant_risk'
          ? serviceName + '-' + extParams['tenantId'] + '-' + serviceEncode
          : serviceName + '-' + serviceEncode
      if (!Object.keys(servicesMap).includes(serviceDesc)) {
        return '001' //服务节点中使用了未配置的服务
      }
      servicesMap[serviceDesc] += 1
    }

    for (let keyName of Object.keys(servicesMap)) {
      if (servicesMap[keyName] > 1) {
        return '002' //服务节点中重复使用了配置服务
      }
    }
    return '000' //校验通过
  }

  /**
   * 保存提交
   *  2.非条件路由下，当服务节点数目达到最大值时，不可添加服务节点；不同服务节点 配置 接入服务不能重复
      3.条件路由下，同一路由节点下接入服务可添加多个,最大值为所有的配置服务数目；
                  同一路由节点下接入服务不能重复；
                  同一路由节点下接入服务至少有一个；
   */
  const submit = async (values) => {
    if (values?.services.length < 1) {
      Modal.info({ content: `保存失败！${flowErrMsg['003']}!` })
      return
    }
    let flowData = flowChart.getGraphData()
    // 校验节点(流图)：是否存在未编辑的节点，校验叶子节点(只能是服务节点), 校验游离节点
    const checkResultArr = flowChart.verifyGraph()
    if (checkResultArr.length != 0) {
      Modal.info({ content: `保存失败！${checkResultArr[0].errMsg}` })
      return
    }
    // 给default节点加上唯一标识
    flowData.nodes.forEach((item, index) => {
      if (NODE_TYPE.ROUTE_DEFAULT == item.data.nodeData.type) {
        //default节点因不能点击，给它赋予一些默认值
        const name = item.data.busiData.id
        flowChart.updateNodeData(item.id, {
          name: name ? name : `${NODE_NAME_TYPE.ROUTE_DEFAULT}_${Date.now()}_${index}`,
          nodeDesc: 'default',
        })
      }
    })

    let flowConfig = {
      graphJson: JSON.stringify(flowData),
      startNode: '',
      edges: [],
      serviceNodes: [],
      routeNodes: [], //按照优先级排序--level从小到大
      defaultRoute: [], //default节点
      region: values.region || null,
    }
    flowData = flowChart.getGraphData() //因上面给efault节点加上唯一标识，所以重新获取最新的GraphData
    flowData.nodes.forEach((item, index) => {
      const {
        data: { busiData, nodeData },
      } = item
      switch (nodeData.type) {
        case NODE_TYPE.START:
          flowConfig['startNode'] = JSON.stringify({
            id: nodeData.type,
          })
          break
        case NODE_TYPE.SERVICE:
          //接入服务节点
          const { name: serviceId, serviceName, serviceCode, serviceEncode, asyncResult, extParams } = busiData
          flowConfig.serviceNodes.push({
            id: serviceId,
            serviceName,
            serviceCode,
            serviceEncode,
            asyncResult: JSON.parse(asyncResult),
            //租户码extParams
            ...(serviceName === 'tenant_risk' ? { extParams } : {}),
          })
          break
        case NODE_TYPE.ROUTE:
          //路由节点
          const { name: routeId, nodeDesc, conditions, region } = busiData
          flowConfig.routeNodes.push({
            id: routeId,
            nodeDesc,
            conditions,
            region,
          })
          break
        case NODE_TYPE.ROUTE_DEFAULT:
          //路由节点
          const { name: defaultId } = busiData
          flowConfig.defaultRoute.push({
            id: defaultId,
            nodeDesc: 'default',
          })
          break
      }
    })
    flowData.edges.forEach((item) => {
      const { id, data, source, target } = item
      const sourceData = flowChart.getNodeData(source.cell)
      const targetData = flowChart.getNodeData(target.cell)
      flowConfig.edges.push({
        id,
        ...(data.level ? { instruct: data.level } : {}),
        source: sourceData.nodeData.type == 'START' ? NODE_TYPE.START : sourceData.busiData.name, //source如果是开始节点的话，因为没有busiData,直接写死start
        target: targetData.busiData.name,
      })
    })

    //校验节点(业务)
    // 1、非条件路由下，校验服务节点的个数 和 接入服务配置 的数目是否一致；校验是否配置的所有接入服务都在流图中被用到
    if (values.tempType != 'condition') {
      if (flowConfig.serviceNodes.length != values?.services.length) {
        Modal.info({ content: '保存失败！服务节点数目和接入服务配置不一致，请检查!' })
        return
      }
      let checkCode = checkServices(values?.services, flowConfig.serviceNodes)
      if (checkCode != '000') {
        // 校验是否配置的所有接入服务都在流图中被用到；使用的服务不能重复
        Modal.info({ content: `保存失败！${flowErrMsg[checkCode]}!` })
        return
      }
    } else {
      // 2.条件路由下，校验同一路由节点下接入服务不能重复
      // 如果过了流图校验，说明所有的叶子结点，已经是服务节点了，此时我们遍历所有的叶子结点=》父节点 =>子节点们 使用的service是否相同
      const allLeafNodes = flowChart.getLeafNodes()
      for (let leafNode of allLeafNodes) {
        const leafParentNode = flowChart.getParentNodes(leafNode.id) //叶子结点的父节点
        const siblingNodes = flowChart.getChildNodes(leafParentNode[0].id) //兄弟节点
        let usingServices = []
        for (let childNode of siblingNodes) {
          const childNodeData = flowChart.getNodeData(childNode.id)
          const { busiData } = childNodeData
          const { serviceName, serviceEncode, extParams } = busiData
          usingServices.push(
            serviceName == 'tenant_risk'
              ? serviceName + '-' + extParams?.['tenantId'] + '-' + serviceEncode
              : serviceName + '-' + serviceEncode
          )
        }

        if ([...new Set(usingServices)].length < siblingNodes.length) {
          Modal.info({ content: `保存失败！${flowErrMsg['004']}!` })
          return
        }
      }
      //  条件路由下，验是否配置的所有接入服务都在流图中被用到；校验是否使用了未配置的服务
      let checkCode = checkServices(values?.services, flowConfig.serviceNodes)
      if (checkCode == '001') {
        // 校验是否配置的所有接入服务都在流图中被用到
        Modal.info({ content: `保存失败！${flowErrMsg[checkCode]}!` })
        return
      }
    }

    // services格式化
    values.services = values.services.map((item) => {
      return item?.extParams ? { ...item, extParams: { tenantId: item?.extParams } } : item
    })
    // --保存/更新---
    let res
    if (type == 'add') {
      res = await createEventConfig({ ...values, eventConfigOwner: selectOpt, flowConfig })
    } else {
      values['status'] = details.status
      res = await updateEventConfig({ ...values, eventConfigOwner: selectOpt, flowConfig, version })
    }

    if (res?.code == '0') {
      message.success(res?.message || '保存成功')
      goto('/riskin/eventConfig')
    } else {
      message.info(res?.message || '保存失败')
    }
  }

  /**
   * 关闭节点详情的Drawer
   */
  const onClose = () => {
    setRouteModalVisible(false)
    setServiceModalVisible(false)
  }

  const handleSearch = (value, callback) => {
    if (timeout) {
      clearTimeout(timeout)
      timeout = null
    }
    const getOwen = async () => {
      const { code, body = {} } = await getContractOwner({ account: value })
      if (code == '0' && Object.keys(body || {}).length > 0) {
        setOwnerOption([{ label: `${body.name}(${body.empCode})`, value: body.account }])
      } else {
        setOwnerOption([])
      }
    }
    if (value) {
      timeout = setTimeout(getOwen, 300)
    }
  }

  const handleCreateBizLine = async () => {
    try {
      const values = await bizLineForm.validateFields()
      const name = (values?.name || '').trim()
      if (!name) {
        message.info('请输入业务线名称')
        return
      }
      setBizLineSaving(true)
      const res = await createBizLine({ name })
      if (res?.code == '0') {
        message.success(res?.message || '新增成功')
        const options = await loadBizLineOptions()
        const created = name || res?.body
        if (created && !options.find((item) => item.value === created)) {
          setBizLineOptions([...options, { label: created, value: created }])
        }
        form.setFieldsValue({ bizLine: created })
        setBizLineModalOpen(false)
        bizLineForm.resetFields()
      }
    } finally {
      setBizLineSaving(false)
    }
  }

  return (
    <div className="eventConfig-detail-container">
      <ProForm
        form={form}
        formRef={formRef}
        layout="horizontal"
        labelAlign="right"
        submitter={false}
        onFinish={submit}
        readonly={type == 'view' ? true : false}
        {...layout}
        initialValues={
          type == 'add'
            ? {
              timeout: 500,
              fromRiskEvent: false,
              tempType: 'parallel',
              bizLine: '金融',
            }
            : null
        }>
        <Card title="基础信息">
          <ProFormText
            name="eventName"
            width="lg"
            label="事件名称"
            disabled={type == 'edit' ? true : false}
            placeholder="请输入事件名称"
            rules={[
              { required: true, message: '请输入主决策流名称' },
              () => ({
                validator(_, value) {
                  if (!/^[a-z][a-z0-9_]*$/.test(value)) {
                    return Promise.reject(
                      new Error('首字母必须为英文小写，且只能包含小写字母、数字和下划线')
                    )
                  }
                  return Promise.resolve()
                },
              }),
            ]}
          />
          <ProFormDigit
            name="timeout"
            width="md"
            label="超时时间"
            addonAfter="ms"
            rules={[{ required: true, message: '请输入' }]}
          />
          <ProFormRadio.Group
            name="fromRiskEvent"
            label="原始CP点请求"
            disabled={type == 'edit' ? true : false}
            rules={[{ required: true, message: '请选择' }]}
            options={[
              { label: '否', value: false },
              { label: '是', value: true },
            ]}
          />
          <ProFormDependency name={['fromRiskEvent']}>
            {({ fromRiskEvent }) => {
              return fromRiskEvent == true ? (
                <ProFormSelect
                  options={allCpListEnum}
                  name="refRiskEvent"
                  label="CP点"
                  width="lg"
                  showSearch
                />
              ) : (
                <></>
              )
            }}
          </ProFormDependency>
          <ProFormSelect
            name="eventConfigOwnerVal"
            label="业务负责人"
            width="lg"
            rules={[{ required: true, message: '请输入业务负责人域账号' }]}
            onChange={(val, options) => {
              const tmp = options.map((item) => {
                const regList = item.title.match(/(.*)\((\w+)\)/)
                return {
                  name: regList[1],
                  empCode: regList[2],
                  account: item.value,
                  mail: `${item.value}@trip.com`,
                }
              })
              setSelectOpt(tmp)
            }}
            fieldProps={{
              mode: 'multiple',
              placeholder: "请输入业务负责人域账号",
              showSearch: true, // 必须开启
              options: ownerOption,
              filterOption: false, // 禁用本地过滤
              onSearch: handleSearch,
            }}
          />
          <ProFormSelect
            name="bizLine"
            label="业务线"
            width="lg"
            options={bizLineOptions}
            rules={[{ required: true, message: '请选择业务线' }]}
            showSearch
            fieldProps={{
              allowClear: false,
              optionFilterProp: 'label',
              placeholder: '请选择业务线',
            }}
            addonAfter={
              type != 'view' ? (
                <Button
                  type="link"
                  onClick={() => {
                    bizLineForm.resetFields()
                    setBizLineModalOpen(true)
                  }}>
                  新增业务线
                </Button>
              ) : null
            }
          />
          <ProFormTextArea width="lg" name="desc" label="备注信息" />
        </Card>

        <Card title="接入服务配置">
          <ProFormList
            name="services"
            {...layout}
            creatorButtonProps={{
              creatorButtonText: '添加一条',
              type: 'dashed',
            }}
            onAfterAdd={(defaultValue, insertIndex, count) => changeFlowServiceNum(count)}
            onAfterRemove={(index, count) => changeFlowServiceNum(count)}
            copyIconProps={false}
            deleteIconProps={{ tooltipText: '删除' }}
            initialValue={[{}]} //至少有一项
            min={1}
            itemRender={({ listDom, action, ...rest }) => (
              <>
                <div style={{ display: 'flex' }}>
                  {listDom}
                  {action}
                </div>
              </>
            )}>
            {(f, index, action) => {
              return <RiskInCard key={index} action={action} tenantEnum={tenantEnum} />
            }}
          </ProFormList>

          <ProFormSelect
            name="tempType"
            label="接入流程"
            width="lg"
            valueEnum={{ parallel: '并行', serial: '串行', condition: '条件路由' }}
            rules={[{ required: true }]}
            onChange={(val) => changeServiceType(val)}
          />
        </Card>

        <Card title="接入流程配置" extra={<FlowDescView />}>
          <div
            style={{
              width: '100%',
              height: '500px',
              flex: 1,
              display: 'flex',
              border: '1px solid #eaeaea',
            }}>
            <div id="flow-strategy" style={{ flex: 1 }}></div>
          </div>
        </Card>

        {type == 'view' && !isHistory && (
          <Card title="历史版本">
            <ProTable
              headerTitle=""
              rowKey="id"
              columnsState={{
                defaultValue: {
                  // 初始列状态, 隐藏
                  createUserName: { show: false },
                  createAt: { show: false },
                },
              }}
              actionRef={actionRef}
              columns={historyVersionTableCols}
              search={false}
              scroll={{ x: 1800 }}
              dataSource={historyVersionData}
              options={{
                reload: false,
              }}
              pagination={{
                pageSizeOptions: ['10', '20', '50', '100', '500', '1000'],
              }}
            />
          </Card>
        )}

        <div className="fmDetails_footer">
          <div className="fmDetails_footer_left"></div>
          <Space size={'large'}>
            {type != 'view' && (
              <AuthWrapper auth={['FP37122', 'FP37123']}>
                <Button type="primary" htmlType="submit">
                  保存
                </Button>
              </AuthWrapper>
            )}
            <Button
              onClick={() => {
                goto('/riskin/eventConfig')
              }}>
              返回列表页
            </Button>
          </Space>
        </div>
      </ProForm>

      <Drawer
        title="路由节点详情"
        width={'70%'}
        destroyOnClose={true}
        onClose={onClose}
        open={routeModalVisible}>
        <Form
          ref={drawerFormRef}
          onFinish={saveNodeInfo}
          initialValues={{
            ...currentNode?.data?.busiData,
            ...(currentNode?.data?.nodeData?.type == 'ROUTE_DEFAULT'
              ? { nodeDesc: 'default' }
              : {}),
            region: currentNode?.data?.busiData?.region ?? '',
            identifyCondition: convertStrToExpression(currentNode?.data?.busiData?.conditions),
          }}>
          <div style={{ fontWeight: 'bold', marginBottom: '10px', fontSize: '15px' }}>基本信息</div>
          <FormItem
            label="节点描述"
            name="nodeDesc"
            rules={[{ required: true, message: '请输入节点描述' }]}>
            <Input placeholder="请输入节点描述" />
          </FormItem>

          {currentNode?.data?.nodeData?.type != 'ROUTE_DEFAULT' && (
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <FormItem 
                label="请求站点"
                name="region"

                style={{ marginBottom: 0, width: '300px' }}>
                <Select
                  placeholder="请选择请求站点"
                  allowClear={true}
                  options={[
                    { label: 'TRIP', value: 'TRIP' },
                    { label: 'CTRIP', value: 'CTRIP' },
                  ]}
                />
              </FormItem>
              <span style={{ color: '#999', fontSize: '12px', marginLeft: '8px' }}>
                不选即全部站点
              </span>
            </div>
          )}

          <div style={{ fontWeight: 'bold', marginBottom: '10px', fontSize: '15px' }}>
            路由节点条件
          </div>
          <FormItem name="identifyCondition">
            <Expression title="" name="identifyCondition" type={type} />
          </FormItem>

          <div className="jcfe mt10 df pa b5 r15">
            <Button className="mr15" onClick={onClose}>
              取消
            </Button>
            {type != 'view' && currentNode?.data?.nodeData?.type != 'ROUTE_DEFAULT' && (
              <Button type="primary" htmlType="submit">
                确定
              </Button>
            )}
          </div>
        </Form>
      </Drawer>

      <Drawer
        title="接入服务节点详情"
        width={'70%'}
        destroyOnClose={true}
        onClose={onClose}
        open={serviceModalVisible}>
        <Form
          ref={drawerFormRef}
          onFinish={saveNodeInfo}
          initialValues={{
            ...currentNode.data.busiData,
          }}>
          <FormItem
            label="接入服务"
            name="serviceNameAndCode"
            rules={[{ required: true, message: '请选择接入服务' }]}>
            <ProFormSelect placeholder="请选择接入服务" valueEnum={currentServicesEnum} />
          </FormItem>
          <FormItem
            label="是否等待结果返回"
            name="asyncResult"
            rules={[{ required: true, message: '请选择述' }]}>
            <ProFormSelect placeholder="请选择" valueEnum={{ true: '是', false: '否' }} />
          </FormItem>

          <div className="jcfe mt10 df pa b5 r15">
            <Button className="mr15" onClick={onClose}>
              取消
            </Button>
            {type != 'view' && (
              <Button type="primary" htmlType="submit">
                确定
              </Button>
            )}
          </div>
        </Form>
      </Drawer>

      <Modal
        title="业务线管理"
        open={bizLineModalOpen}
        confirmLoading={bizLineSaving}
        onCancel={() => {
          setBizLineModalOpen(false)
          bizLineForm.resetFields()
        }}
        onOk={handleCreateBizLine}
        okText="保存"
        cancelText="取消"
        destroyOnClose>
        <Form form={bizLineForm} layout="horizontal" labelCol={{ flex: '80px' }}>
          <FormItem
            name="name"
            label="业务线"
            rules={[
              { required: true, message: '请输入业务线名称' },
              { max: 32, message: '业务线名称不能超过32个字符' },
            ]}>
            <Input placeholder="请输入业务线名称" maxLength={32} allowClear showCount />
          </FormItem>
        </Form>
      </Modal>
    </div>
  )
}
export default Details
