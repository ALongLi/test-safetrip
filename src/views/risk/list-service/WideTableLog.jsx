import { getAllWideTables, getWideTableDataLog } from '@/services/bwList'
import { QuestionCircleTwoTone } from '@ant-design/icons'
import { Button, Col, DatePicker, Form, Input, message, Row, Select, Table, Tooltip } from 'antd'
import { useAsyncEffect, useSetState } from 'ahooks'
import { useEffect, useMemo, useRef } from 'react'
import { omitBy } from 'lodash-es'
import dayjs from 'dayjs'

const SITE_OPTIONS = [
  { label: 'CN-中国', value: 'CTRIP' },
  { label: 'SG-海外', value: 'TRIP' },
]

// 操作类型：后端已可能直接返回中文，兼容旧英文枚举
const OPERATION_TYPE_MAP = {
  ADD: '录入',
  INSERT: '录入',
  PUT: '写入',
  DELETE: '删除',
  REMOVE: '删除',
}

function mapInputParams(rows = []) {
  return (rows || []).map((p) => ({
    key: p.keyFieldName || p.fieldName || '',
    label: p.desc || p.fieldName || p.keyFieldName || '',
  })).filter((p) => p.key)
}

const layout = {
  labelCol: { flex: '120px' },
  wrapperCol: { span: 18 },
}

export default function WideTableLog({ query = {} }) {
  const [form] = Form.useForm()
  const [state, setState] = useSetState({
    tablesList: [],
    tagLibLabel: '',
    inputParams: [],
    logList: [],
    loading: false,
  })
  const hasAutoSearched = useRef(false)

  const { tablesList, inputParams, logList, loading } = state

  useAsyncEffect(async () => {
    const res = await getAllWideTables()
    const body = res?.body
    const list = Array.isArray(body) ? body : []
    setState({ tablesList: list })
  }, [])

  const tagLibName = Form.useWatch('tagLibName', form) || query.tagLibName

  useEffect(() => {
    if (!tagLibName || !tablesList.length) return
    const table = tablesList.find((t) => t.name === tagLibName)
    if (!table) return
    setState({ inputParams: mapInputParams(table.inputParams) })
  }, [tagLibName, tablesList])

  const tagLibOptions = useMemo(() => tablesList.map((t) => ({
    label: t.desc ? `${t.name || ''}（${t.desc}）` : t.name || '',
    value: t.name,
  })), [tablesList])


  const fetchLog = async () => {
    const tagLibName = form.getFieldValue('tagLibName') || query.tagLibName
    const platform = form.getFieldValue('platform') || query.corp
    const endTime = form.getFieldValue('endTime')
    if (!tagLibName || !platform) {
      message.warning('请选择标签库和站点')
      return
    }
    const inputValues = form.getFieldValue('inputs') || {}
    const inputs = omitBy(inputValues, (v) => v === undefined || v === null || v === '' || (typeof v === 'string' && !v.trim()))
    setState({ loading: true })
    try {
      const res = await getWideTableDataLog({
        tenantId: 'risklabel',
        inputs,
        tableName: tagLibName,
        platform,
        endTime: endTime ? dayjs(endTime).format('YYYY-MM-DD') : '',
      })
      const code = res?.code
      if (code !== '0' && code !== 'success') {
        message.error(res?.message || '获取日志失败')
        setState({ logList: [] })
        return
      }
      const rawList = Array.isArray(res?.body?.data) ? res.body.data : (Array.isArray(res?.body) ? res.body : [])
      setState({ logList: rawList })
    } catch (err) {
      message.error('获取日志失败')
      setState({ logList: [] })
    } finally {
      setState({ loading: false })
    }
  }

  useEffect(() => {
    if (!query.autoSearch || query.autoSearch !== '1') return
    if (!query.tagLibName || !query.corp) return
    if (hasAutoSearched.current) return
    if (!inputParams.length) return
    hasAutoSearched.current = true
    const timer = setTimeout(() => fetchLog(), 300)
    return () => clearTimeout(timer)
  }, [query.autoSearch, query.tagLibName, query.corp, inputParams.length])

  const logColumns = [
    {
      title: '表名',
      dataIndex: 'tableName',
      hideInSearch: true,
      width: 150,
      ellipsis: true,
      render: (v) => v ?? '—',
    },
    {
      title: '操作人',
      dataIndex: 'optUserId',
      hideInSearch: true,
      width: 120,
      render: (v) => v ?? '—',
    },
    {
      title: '操作类型',
      dataIndex: 'optType',
      hideInSearch: true,
      width: 100,
      render: (v) => OPERATION_TYPE_MAP[v] ?? v ?? '—',
    },
    {
      title: '操作时间',
      dataIndex: 'optTime',
      hideInSearch: true,
      width: 180,
      sorter: (a, b) => (a.optTime || '').localeCompare(b.optTime || ''),
      defaultSortOrder: 'descend',
      render: (v) => v ?? '—',
    },
    {
      title: '有效时间起',
      dataIndex: 'detail',
      hideInSearch: true,
      width: 180,
      render: (detail) => {
        if (detail == null || detail === '') return '—'
        try {
          const parsed = typeof detail === 'string' ? JSON.parse(detail) : detail
          const val = parsed?.updateTime ?? parsed?.createdAt
          return val ?? '—'
        } catch {
          return '—'
        }
      },
    },
    {
      title: '有效时间止',
      dataIndex: 'detail',
      hideInSearch: true,
      width: 180,
      render: (detail) => {
        if (detail == null || detail === '') return '—'
        try {
          const parsed = typeof detail === 'string' ? JSON.parse(detail) : detail
          const val = parsed?.expireTime
          return val ?? '—'
        } catch {
          return '—'
        }
      },
    },
    {
      title: '操作内容',
      dataIndex: 'detail',
      hideInSearch: true,
      width: 320,
      render: (text) => {
        if (text == null || text === '') return '—'
        let displayText = String(text)
        try {
          const parsed = typeof text === 'string' ? JSON.parse(text) : text
          displayText = JSON.stringify(parsed, null, 2)
        } catch {
          // 非 JSON 时保持原文
        }
        return (
          <Input.TextArea
            readOnly
            value={displayText}
            autoSize={{ minRows: 2, maxRows: 8 }}
            style={{ cursor: 'default', resize: 'none', background: 'rgba(0,0,0,0.02)' }}
            variant="borderless"
          />
        )
      },
    },
  ]

  const sortedList = useMemo(
    () => [...logList].sort((a, b) => (b.optTime || '').localeCompare(a.optTime || '')),
    [logList],
  )

  const initialFromQuery = useMemo(() => ({
    tagLibName: query.tagLibName,
    platform: query.corp,
    inputs: (() => {
      try {
        if (query.inputs) return typeof query.inputs === 'string' ? JSON.parse(decodeURIComponent(query.inputs)) : query.inputs
      } catch {
        // ignore
      }
      return {}
    })(),
    endTime: query.endTime ? dayjs(query.endTime) : undefined,
  }), [query.tagLibName, query.corp, query.inputs, query.endTime])

  return (
    <div style={{ padding: 0 }}>
      <Form form={form} initialValues={initialFromQuery} {...layout} style={{ marginBottom: 16 }}>
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="tagLibName" label="标签库" {...layout} rules={[{ required: true, message: '请选择标签库' }]}>
              <Select placeholder="请选择标签库" options={tagLibOptions} allowClear showSearch optionFilterProp="label" style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="platform" label="站点" {...layout} rules={[{ required: true, message: '请选择站点' }]}>
              <Select placeholder="请选择站点" options={SITE_OPTIONS} allowClear showSearch optionFilterProp="label" style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="endTime"
              label={
                <span>
                  操作时间止
                  <Tooltip title="仅支持查询 7 天内的操作日志">
                    <QuestionCircleTwoTone
                      twoToneColor="#1890ff"
                      style={{ marginLeft: 4, cursor: 'help', fontSize: 14 }}
                    />
                  </Tooltip>
                </span>
              }
              {...layout}
              rules={[{ required: true, message: '请选择操作时间止' }]}
            >
              <DatePicker style={{ width: '100%' }} placeholder="请选择日期" format="YYYY-MM-DD" />
            </Form.Item>
          </Col>
        </Row>
        {inputParams.length > 0 && (() => {
          const cols = 3
          const rows = []
          for (let i = 0; i < inputParams.length; i += cols) {
            rows.push(inputParams.slice(i, i + cols))
          }
          return rows.map((chunk, rowIdx) => (
            <Row key={rowIdx} gutter={16}>
              {chunk.map((p) => (
                <Col key={p.key} span={8}>
                  <Form.Item
                    name={['inputs', p.key]}
                    label={p.label}
                    {...layout}
                    rules={[{ required: true, message: `请输入${p.label}` }]}
                  >
                    <Input placeholder="请输入" />
                  </Form.Item>
                </Col>
              ))}
            </Row>
          ))
        })()}
        <Form.Item wrapperCol={{ span: 24 }} style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button
              type="primary"
              onClick={async () => {
                try {
                  await form.validateFields()
                  fetchLog()
                } catch {
                  // 表单校验未通过，不发起请求
                }
              }}
              loading={loading}
            >
              查询
            </Button>
          </div>
        </Form.Item>
      </Form>
      <Table
        size="small"
        rowKey={(r, i) => r?.id ?? r?.dataKey ?? `${r?.optTime ?? ''}-${i}`}
        loading={loading}
        columns={logColumns}
        dataSource={sortedList}
        scroll={{ x: 700 }}
        pagination={{
          pageSize: 20,
          showTotal: (t) => `共 ${t} 条`,
          showSizeChanger: true,
          pageSizeOptions: ['10', '20', '50', '100'],
        }}
      />
    </div>
  )
}
