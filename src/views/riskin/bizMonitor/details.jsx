import React, { useEffect, useRef, useState } from 'react'
import {
  Button,
  Card,
  Col,
  Form,
  Input,
  Modal,
  Radio,
  Row,
  Select,
  Space,
  Tooltip,
  message,
} from 'antd'
import { QuestionCircleOutlined } from '@ant-design/icons'
import { Metric } from '@/components/FactMonitor/Metric'
import { Expression } from '@/components/Expression'
import {
  saveBizMonitor,
  getBizMonitorEnums,
  queryFeiShuGroupList,
} from '@/services/monitor'
import { getAllEnum } from '@/services/eventConfig'
import { convertExpressionToStr, convertStrToExpression } from '@/util/expression'
import AuthWrapper from '@/components/AuthWrapper'

const { warning } = Modal
const FormItem = Form.Item

const layout = {
  labelCol: {
    xs: { span: 8 },
    sm: { span: 3 },
  },
  wrapperCol: {
    xs: { span: 16 },
    sm: { span: 12 },
  },
}
const formItemLayout = {
  labelCol: {
    xs: { span: 3 },
    sm: { span: 1 },
  },
  wrapperCol: {
    xs: { span: 21 },
    sm: { span: 23 },
  },
}

/** 详情 items → Metric（tpGroups 兼容为 chatGroups 展示） */
function normalizeItemsForForm(items = []) {
  return items.map((item) => ({
    ...item,
    alertConfigs: (item.alertConfigs || []).map((cfg) => ({
      ...cfg,
      chatGroups: cfg.chatGroups || cfg.tpGroups || [],
      owner: cfg.owner || '',
    })),
  }))
}

/** Metric items → 保存契约（chatGroups → tpGroups） */
function normalizeItemsForSave(items = []) {
  return items.map((item) => {
    const { alertConfigs = [], ...rest } = item
    return {
      ...rest,
      alertConfigs: alertConfigs.map((cfg) => {
        const { chatGroups, owner, tpGroups, ...alertRest } = cfg
        return {
          ...alertRest,
          owner: owner || '',
          accounts: cfg.accounts || [],
          alertConditions: cfg.alertConditions || [],
          frequency: cfg.frequency,
          level: cfg.level,
          timeRange: cfg.timeRange || [],
          // 以表单 chatGroups 为准；空数组也要覆盖旧 tpGroups
          tpGroups: Array.isArray(chatGroups) ? chatGroups : tpGroups || [],
        }
      }),
    }
  })
}

/** 枚举项转为 Select options */
function toSelectOptions(list = []) {
  return list.map((item) => ({
    value: item.value ?? item.key,
    label: item.label ?? item.value ?? item.key,
  }))
}

/** 规范化业务监控枚举，供 Metric / Form 使用 */
function normalizeBizMonitorEnums(body = {}) {
  const alertConditionType = toSelectOptions(body.alertConditionType)
  const alertFrequency = toSelectOptions(body.alertFrequency)
  const alertLevel = toSelectOptions(body.alertLevel)
  const alertTimeRange = toSelectOptions(body.alertTimeRange)
  return {
    ...body,
    alertConditionType,
    alertFrequency,
    alertLevel,
    alertTimeRange,
  }
}

/** 飞书群列表 → Metric 群通知 options */
function toFeiShuGroupOptions(list = []) {
  return (list || []).map((g) => ({
    value: g.groupId,
    label: g.groupName || g.groupId,
  }))
}

const Details = (props) => {
  const { details = {}, goto, type = 'add', id } = props
  const readOnly = type === 'view'
  const [enumData, setEnumData] = useState({})
  const [eventOptions, setEventOptions] = useState([])
  const [form] = Form.useForm()
  const metricRef = useRef(null)

  useEffect(() => {
    ;(async () => {
      const [monitorEnumRes, eventRes, groupRes] = await Promise.all([
        getBizMonitorEnums(),
        getAllEnum(),
        queryFeiShuGroupList(),
      ])
      setEnumData({
        ...normalizeBizMonitorEnums(monitorEnumRes?.body || {}),
        allFSGroup: toFeiShuGroupOptions(groupRes?.body || []),
      })

      const list = eventRes?.body || []
      setEventOptions(
        list.map((item) => ({
          value: item,
          label: item,
        }))
      )
    })()
  }, [])

  const submit = async (values) => {
    const condition = convertExpressionToStr(values.identifyCondition)
    const rawItems = metricRef.current?.getData?.() || []
    const items = normalizeItemsForSave(rawItems)
    const param = {
      sceneCode: values.sceneCode,
      enabled: values.enabled,
      desc: values.desc,
      name: values.name,
      condition,
      items,
    }

    let alertFlag = false
    items.forEach(({ alertConfigs = [], name }) => {
      if (!name) {
        alertFlag = true
      }
      alertConfigs.forEach(({ alertConditions = [] }) => {
        alertConditions.forEach(({ nparam, xparam }) => {
          if (!(String(nparam ?? '') !== '' && String(xparam ?? '') !== '')) {
            alertFlag = true
          }
        })
      })
    })
    if (alertFlag) {
      warning({
        title: '请检查报警条件参数',
        content: '名称，报警条件 N 和 X 参数不能为空',
      })
      return
    }
    if (type == 'edit') {
      param.id = id
    }
    const result = await saveBizMonitor(param)
    if (result?.code == '0') {
      message.success(result?.message || '操作成功')
      goto('/riskin/bizMonitor')
    }
  }

  const initialValues = {
    sceneCode: details.sceneCode,
    name: details.name,
    enabled: typeof details.enabled === 'boolean' ? details.enabled : true,
    desc: details.desc || '',
    identifyCondition: convertStrToExpression(details?.condition),
  }

  const metricValue = normalizeItemsForForm(details?.items || [])

  return (
    <div>
      <Form form={form} {...layout} onFinish={submit} initialValues={initialValues} disabled={readOnly}>
        <Card title="基础信息">
          <Row gutter={16}>
            <Col span={24}>
              <FormItem
                label="事件名称"
                name="sceneCode"
                rules={[{ required: true, message: '请选择事件名称' }]}>
                <Select
                  placeholder="请选择事件名称"
                  showSearch
                  allowClear
                  optionFilterProp="label"
                  options={eventOptions}
                  disabled={readOnly || type === 'edit'}
                />
              </FormItem>
            </Col>
            <Col span={24}>
              <FormItem
                label="业务监控名称"
                name="name"
                rules={[{ required: true, message: '请输入业务监控名称' }]}>
                <Input placeholder="请输入业务监控名称" />
              </FormItem>
            </Col>
            <Col span={24}>
              <FormItem label="状态" name="enabled" rules={[{ required: true, message: '请选择状态' }]}>
                <Radio.Group>
                  <Radio value={true}>启用</Radio>
                  <Radio value={false}>禁用</Radio>
                </Radio.Group>
              </FormItem>
            </Col>
            <Col span={24}>
              <FormItem label="描述" name="desc">
                <Input.TextArea placeholder="请输入描述" rows={3} />
              </FormItem>
            </Col>
          </Row>
        </Card>
        <Card title="监控条件" style={{ marginTop: 16 }}>
          <FormItem name="identifyCondition" {...formItemLayout}>
            <Expression title="" name="condit" type={readOnly ? 'view' : type} />
          </FormItem>
        </Card>
        <Card
          style={{ marginTop: 16, marginBottom: 80 }}
          title={
            <>
              统计指标
              <QuestionCircleOutlined
                style={{ marginLeft: 10, cursor: 'pointer' }}
                onClick={() => {
                  window.open('https://trip.larkenterprise.com/wiki/Ke9bwGUleixxnGkEA8ycVkADnNc')
                }}
              />
            </>
          }>
          <Metric
            value={metricValue}
            enumData={enumData}
            metricRef={metricRef}
            type={readOnly ? 'view' : type}
          />
        </Card>
        <div className="fmDetails_footer">
          <div className="fmDetails_footer_left"></div>
          <Space size="large">
            {!readOnly && (
              <AuthWrapper auth={['FP37122', 'FP37123']}>
                <Button type="primary" htmlType="submit">
                  保存
                </Button>
              </AuthWrapper>
            )}
            <Button
              onClick={() => {
                goto('/riskin/bizMonitor')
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
