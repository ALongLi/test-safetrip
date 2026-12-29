import { getConfigByName, getAllWideTables, saveWideTable } from '@/services/bwList'
import { translate } from '@/util/shark'
import { useAsyncEffect, useRequest, useSetState } from 'ahooks'
import { Button, Card, Form, Input, message, Modal, Select, Space, Tag } from 'antd'
import { useEffect } from 'react'
import { ExclamationCircleFilled } from '@ant-design/icons'
import { omitBy } from 'lodash-es'

const EVICTION_POLICY_MAP = {
  NEVER: '永久有效',
  CUSTOMIZE: '自定义有效期',
}
const VALID_FIELD_MAP = {
  SYSTEM: '默认',
  CUSTOMIZE: '自定义',
}

const layout = {
  labelCol: { flex: '140px' },
  wrapperCol: { span: 18 },
}

// 站点枚举：界面展示 CN、SG，传参为 CTRIP、TRIP
const SITE_OPTIONS = [
  { label: 'CN-中国', value: 'CTRIP' },
  { label: 'SG-海外', value: 'TRIP' },
]

function mapInputParams(rows = []) {
  return (rows || []).map((p) => ({
    key: p.keyFieldName || p.fieldName || '',
    label: p.desc || p.fieldName || p.keyFieldName || '',
  })).filter((p) => p.key)
}

function mapOutputParams(rows = []) {
  return (rows || []).map((p) => ({
    key: p.dataFieldName || p.fieldName || '',
    label: p.desc || p.fieldName || p.dataFieldName || '',
  })).filter((p) => p.key)
}

export default function WideTableEntry({ goto, query = {} }) {
  const [form] = Form.useForm()
  const [enumState, setEnumState] = useSetState({
    corpList: [],
    tagLibOptions: [],
    tablesList: [],
    configByTable: {}, // 各表 getConfigByName 返回的配置，用于有效期展示
  })
  const { corpList, tagLibOptions, tablesList, configByTable } = enumState

  useAsyncEffect(async () => {
    const tablesRes = await getAllWideTables()
    const { body: tablesBody = [] } = tablesRes
    const list = Array.isArray(tablesBody) ? tablesBody : []
    const options = list.map((t) => {
      const descPart = t.desc ? `（${t.desc}）` : ''
      return { label: `${t.name || ''}${descPart}`, value: t.name }
    })
    setEnumState({
      corpList: SITE_OPTIONS,
      tagLibOptions: options,
      tablesList: list,
    })
  }, [])

  const selectedTagLib = Form.useWatch('tagLib', form) || []
  const selectedTables = (Array.isArray(selectedTagLib) ? selectedTagLib : []).filter(Boolean)

  // 选中标签库后拉取表单配置（含有效期类型等）
  useRequest(
    () => (selectedTables.length ? getConfigByName(selectedTables) : Promise.resolve({ body: [] })),
    {
      refreshDeps: [selectedTables.join(',')],
      onSuccess: (res) => {
        const list = Array.isArray(res?.body) ? res.body : []
        const next = {}
        list.forEach((item) => {
          if (item?.name) next[item.name] = item
        })
        setEnumState((s) => ({ ...s, configByTable: next }))
      },
    }
  )

  // 前置查询页标签库非空时自动带入并选中
  useEffect(() => {
    if (!tagLibOptions.length) return
    const fromQuery = query.tagLibName
    if (fromQuery) {
      const val = Array.isArray(fromQuery) ? fromQuery : (fromQuery ? [fromQuery] : [])
      form.setFieldsValue({ tagLib: val })
    }
  }, [tagLibOptions.length, query.tagLibName])

  const submit = async () => {
    try {
      await form.validateFields()
    } catch {
      return
    }
    const values = form.getFieldsValue(true)
    const toSave = []
    selectedTables.forEach((tableName) => {
      const entry = values.entries?.[tableName]
      if (!entry?.corp?.length) return
      const inputs = omitBy(entry.inputParams || {}, (v) => v === undefined || v === null || String(v).trim() === '')
      const fields = omitBy(entry.outputParams || {}, (v) => v === undefined || v === null || String(v).trim() === '')
      entry.corp.forEach((platform) => {
        toSave.push({
          platform,
          name: tableName,
          updateList: [{ inputs, fields }],
        })
      })
    })

    if (!toSave.length) {
      message.warning('请至少选择一个标签库并填写站点及入参、出参')
      return
    }

    Modal.confirm({
      title: '是否确认提交?',
      icon: <ExclamationCircleFilled />,
      onOk: async () => {
        let allSuccess = true
        for (const one of toSave) {
          const { code, message: msg, body } = await saveWideTable(one)
          if (code !== '0' && code !== 'success') {
            allSuccess = false
            message.error(msg || body?.message || translate('common-operate-fail'))
            break
          }
        }
        if (allSuccess) {
          message.success(translate('common-operate-success'))
          selectedTables.forEach((tableName) => {
            const table = tablesList.find((t) => t.name === tableName)
            if (!table) return
            const inputKeys = mapInputParams(table.inputParams).map((p) => p.key)
            const outputKeys = mapOutputParams(table.outputParams).map((p) => p.key)
            const clearInput = {}
            const clearOutput = {}
            inputKeys.forEach((k) => { clearInput[k] = undefined })
            outputKeys.forEach((k) => { clearOutput[k] = undefined })
            form.setFieldsValue({
              entries: {
                ...form.getFieldValue('entries') || {},
                [tableName]: {
                  ...form.getFieldValue(['entries', tableName]),
                  inputParams: clearInput,
                  outputParams: clearOutput,
                },
              },
            })
          })
        }
      },
    })
  }

  return (
    <>
      <Card title="配置详情" style={{ marginBottom: 16 }}>
        <Form form={form} {...layout}>
          <Form.Item
            name="tagLib"
            label="标签库"
            rules={[{ required: true, message: '请选择标签库' }]}
          >
            <Select
              mode="multiple"
              placeholder="请选择标签库"
              options={tagLibOptions}
              allowClear
              showSearch
              filterOption={(input, opt) => (opt?.label ?? '').toLowerCase().includes((input || '').toLowerCase())}
            />
          </Form.Item>

          <Form.Item
            label="录入信息"
            style={{ marginBottom: 16 }}
            labelCol={layout.labelCol}
            wrapperCol={layout.wrapperCol}
          >
            <Form.Item noStyle shouldUpdate={(prev, cur) => prev.entries !== cur.entries || prev.tagLib !== cur.tagLib}>
              {() => (
                <Space direction="vertical" size={16} style={{ width: '100%' }}>
                  {selectedTables.map((tableName) => {
                    const table = tablesList.find((t) => t.name === tableName)
                    if (!table) return null
                    const inputParams = mapInputParams(table.inputParams)
                    const outputParams = mapOutputParams(table.outputParams)
                    const descPart = table.desc ? `（${table.desc}）` : ''
                    const corpValues = form.getFieldValue(['entries', tableName, 'corp'])
                    return (
                      <Card
                        key={tableName}
                        title={
                          <span>
                            {tableName}
                            {descPart}
                          </span>
                        }
                        extra={
                          corpList.length > 0 && Array.isArray(corpValues) && corpValues.length > 0 && (
                            <Space wrap size="small">
                              {corpValues.map((v) => {
                                const opt = corpList.find((c) => c.value === v)
                                return opt ? <Tag key={v} color={opt.label === 'CN-中国' ? 'green' : 'blue'}>{opt.label}</Tag> : null
                              })}
                            </Space>
                          )
                        }
                      >
                        <Form.Item
                          name={['entries', tableName, 'corp']}
                          label="站点"
                          rules={[{ required: true, message: '请选择站点' }]}
                          labelCol={layout.labelCol}
                          wrapperCol={layout.wrapperCol}
                        >
                          <Select
                            mode="multiple"
                            placeholder="请选择站点"
                            options={corpList}
                            allowClear={false}
                            showSearch
                            filterOption={(input, opt) => (opt?.label ?? '').toLowerCase().includes((input || '').toLowerCase())}
                          />
                        </Form.Item>
                        {inputParams.map((p) => (
                          <Form.Item
                            key={`in-${p.key}`}
                            name={['entries', tableName, 'inputParams', p.key]}
                            label={p.label}
                            rules={[{ required: true, message: '请输入' }]}
                            labelCol={layout.labelCol}
                            wrapperCol={layout.wrapperCol}
                          >
                            <Input placeholder="请输入" />
                          </Form.Item>
                        ))}
                        {outputParams.map((p) => (
                          <Form.Item
                            key={`out-${p.key}`}
                            name={['entries', tableName, 'outputParams', p.key]}
                            label={p.label}
                            rules={[{ required: true, message: '请输入' }]}
                            labelCol={layout.labelCol}
                            wrapperCol={layout.wrapperCol}
                          >
                            <Input placeholder="请输入" />
                          </Form.Item>
                        ))}
                        {(() => {
                          const config = configByTable[tableName]
                          if (!config) return null
                          const policyText = EVICTION_POLICY_MAP[config.evictionPolicy] ?? config.evictionPolicy ?? '—'
                          const isCustomize = config.evictionPolicy === 'CUSTOMIZE'
                          return (
                            <>
                              <Form.Item label="有效期类型" labelCol={layout.labelCol} wrapperCol={layout.wrapperCol}>
                                <span>{policyText}</span>
                              </Form.Item>
                              {isCustomize && config.validPeriods != null && (
                                <Form.Item label="有效期（天数）" labelCol={layout.labelCol} wrapperCol={layout.wrapperCol}>
                                  <span>{config.validPeriods}</span>
                                </Form.Item>
                              )}
                              {isCustomize && config.validField != null && (
                                <Form.Item label="有效期计算字段" labelCol={layout.labelCol} wrapperCol={layout.wrapperCol}>
                                  <span>{VALID_FIELD_MAP[config.validField] ?? config.validField}</span>
                                </Form.Item>
                              )}
                              {isCustomize && config.validField === 'CUSTOMIZE' && config.customField && (
                                <Form.Item label="表定义字段" labelCol={layout.labelCol} wrapperCol={layout.wrapperCol}>
                                  <span>{config.customField}</span>
                                </Form.Item>
                              )}
                            </>
                          )
                        })()}
                      </Card>
                    )
                  })}
                </Space>
              )}
            </Form.Item>
          </Form.Item>

          <Form.Item wrapperCol={{ span: 24 }} style={{ marginBottom: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 24 }}>
              <Space>
                <Button type="primary" onClick={submit}>
                  提交
                </Button>
                <Button
                  onClick={() => {
                    goto('/risk/list-service/tag' + (query.corp || query.tagLibName ? '?' + new URLSearchParams(omitBy(query, (v) => v == null || v === '')).toString() : ''))
                  }}
                >
                  返回列表页
                </Button>
              </Space>
            </div>
          </Form.Item>
        </Form>
      </Card>
    </>
  )
}
