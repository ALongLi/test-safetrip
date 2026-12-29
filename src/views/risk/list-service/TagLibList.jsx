import { getAllWideTables, queryWideTable } from '@/services/bwList'
import { useAsyncEffect, useSetState } from 'ahooks'
import ProTable from 'csr!@ant-design/pro-table'
import { useRef, useEffect, useState } from 'react'
import { Button } from 'antd'
import { omitBy } from 'lodash-es'
import AuthWrapper from '@/components/AuthWrapper'
import BatchImportModal from './BatchImportModal'
import WideTableDeleteModal from './WideTableDeleteModal'

// 将宽表接口的 inputParams 转为表格列配置 { key, label }
function mapInputParams(rows = []) {
  return (rows || []).map((p) => ({
    key: p.keyFieldName || p.fieldName || '',
    label: p.desc || p.fieldName || p.keyFieldName || '',
  })).filter((p) => p.key)
}

// 将宽表接口的 outputParams 转为表格列配置 { key, label }
function mapOutputParams(rows = []) {
  return (rows || []).map((p) => ({
    key: p.dataFieldName || p.fieldName || '',
    label: p.desc || p.fieldName || p.dataFieldName || '',
  })).filter((p) => p.key)
}

// 未选择标签库时的默认入参/出参列（有效时间起/止在下方固定列中已定义）
const DEFAULT_INPUT_PARAMS = []
const DEFAULT_OUTPUT_PARAMS = []

// 站点枚举：界面展示 CN、SG，传参为 CTRIP、TRIP
const SITE_OPTIONS = [
  { label: 'CN-中国', value: 'CTRIP' },
  { label: 'SG-海外', value: 'TRIP' },
]

// 接口返回的每条数据为 { inputs, fields, createAt, ... }，展平为表格行（inputs/fields 摊到顶层）
function flattenDataItem(item) {
  if (!item || typeof item !== 'object') return item
  return {
    ...item,
    ...(item.inputs || {}),
    ...(item.fields || {}),
  }
}

export default function TagLibList(props) {
  const { goto, query: initialQuery = {} } = props

  const actionRef = useRef()
  const formRef = useRef()
  // 切换标签库后等列更新完再触发一次请求（不重挂载整表，减少视觉跳动）
  const needReloadAfterTagLibChange = useRef(false)
  const [batchImportOpen, setBatchImportOpen] = useState(false)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [deleteRecord, setDeleteRecord] = useState(null)
  const [deleteContext, setDeleteContext] = useState(null) // { tagLibName, platform, corpLabel }
  const [enumState, setEnumState] = useSetState({
    tagLibOptions: [],   // 标签库下拉选项，来自 /safeTrip/widetable/getAllTables
    tablesList: [],      // 宽表完整列表，用于根据选中表 id 取 inputParams/outputParams
    inputParams: DEFAULT_INPUT_PARAMS,  // 当前标签库的入参，未选时用默认
    outputParams: DEFAULT_OUTPUT_PARAMS, // 当前标签库的出参，未选时用默认
  })
  const { tagLibOptions, tablesList, inputParams, outputParams } = enumState
  const defaultCorp = initialQuery.corp || 'CTRIP'
  const initialValues = {
    listType: '标签库',
    ...initialQuery,
    corp: initialQuery.corp || defaultCorp,
  }

  // 根据选中的标签库表 id 从 tablesList 中取入参/出参并更新表格列
  const fetchTagLibParams = (tablesList, tagLibId) => {
    if (!tagLibId || !tablesList?.length) {
      setEnumState({ inputParams: DEFAULT_INPUT_PARAMS, outputParams: DEFAULT_OUTPUT_PARAMS })
      return
    }
    const table = tablesList.find((t) => t.name === tagLibId)
    if (!table) {
      setEnumState({ inputParams: DEFAULT_INPUT_PARAMS, outputParams: DEFAULT_OUTPUT_PARAMS })
      return
    }
    const nextInput = mapInputParams(table.inputParams)
    const nextOutput = mapOutputParams(table.outputParams)
    setEnumState({
      inputParams: nextInput.length ? nextInput : DEFAULT_INPUT_PARAMS,
      outputParams: nextOutput.length ? nextOutput : DEFAULT_OUTPUT_PARAMS,
    })
  }

  useAsyncEffect(async () => {
    const tablesRes = await getAllWideTables()
    const { body: tablesBody = [] } = tablesRes
    const tablesList = Array.isArray(tablesBody) ? tablesBody : []
    const tagLibOptions = tablesList.map((t) => {
      const descPart = t.desc ? `（${t.desc}）` : ''
      return { label: `${t.name || ''}${descPart}`, value: t.name }
    })

    setEnumState((s) => ({
      ...s,
      tagLibOptions,
      tablesList,
    }))
    if (initialValues.tagLibName && tablesList.length) {
      fetchTagLibParams(tablesList, initialValues.tagLibName)
    }
  }, [])

  useEffect(() => {
    if (!initialValues.corp && !initialValues.tagLibName) return
    formRef?.current?.setFieldsValue(initialValues)
    if (initialValues.tagLibName && tablesList?.length) {
      fetchTagLibParams(tablesList, initialValues.tagLibName)
    }
  }, [initialQuery.corp, initialQuery.tagLibName, tablesList?.length])

  // 标签库切换后：列更新完成时用当前表单参数触发一次请求（不重挂载，仅刷新数据）
  useEffect(() => {
    if (!needReloadAfterTagLibChange.current) return
    needReloadAfterTagLibChange.current = false
    // 延迟一帧确保表单项已渲染、表单值已同步后再触发请求
    const t = setTimeout(() => {
      try {
        if (typeof formRef?.current?.submit === 'function') {
          formRef.current.submit()
        } else {
          actionRef?.current?.reload?.()
        }
      } catch (_) {
        actionRef?.current?.reload?.()
      }
    }, 50)
    return () => clearTimeout(t)
  }, [inputParams, outputParams])

  const columns = [
    {
      title: '名单类型',
      dataIndex: 'listType',
      valueType: 'select',
      fieldProps: {
        options: [
          { label: '名单库', value: '名单库' },
          { label: '标签库', value: '标签库' },
        ],
        onChange: (value) => {
          if (value === '名单库') {
            goto('/risk/list-service')
          }
        },
      },
      formItemProps: { rules: [{ required: true, message: '此项为必选项' }] },
      hideInTable: true,
      initialValue: '标签库',
    },
    {
      title: '站点',
      dataIndex: 'corp',
      valueType: 'select',
      fieldProps: {
        options: SITE_OPTIONS,
        allowClear: false,
        showSearch: true,
        onChange: (val) => {
          const tagLibName = formRef?.current?.getFieldValue('tagLibName')
          if (tagLibName && tablesList?.length) fetchTagLibParams(tablesList, tagLibName)
          formRef?.current?.setFieldsValue({ corp: val })
          setTimeout(() => actionRef?.current?.reload(), 0)
        },
      },
      formItemProps: { rules: [{ required: true, message: '此项为必选项' }] },
      hideInTable: true,
    },
    {
      title: '站点',
      dataIndex: 'corpLabel',
      width: 100,
      hideInSearch: true,
      render: (_, row) => row.corpLabel ?? '—',
    },
    {
      title: '标签库',
      dataIndex: 'tagLibName',
      valueType: 'select',
      fieldProps: {
        options: tagLibOptions,
        placeholder: '请选择标签库',
        allowClear: true,
        showSearch: true,
        onChange: (val) => {
          needReloadAfterTagLibChange.current = true
          if (tablesList?.length) fetchTagLibParams(tablesList, val)
          const clearInputs = inputParams.reduce((acc, p) => {
            acc[p.key] = undefined
            return acc
          }, {})
          formRef?.current?.setFieldsValue({ tagLibName: val, ...clearInputs })
        },
      },
      formItemProps: { rules: [{ required: true, message: '此项为必选项' }] },
      render: (_, row) => row.tagLibLabel ?? '-',
    },
    // 动态入参：作为查询条件 + 表头
    ...inputParams.map((p) => ({
      title: p.label,
      dataIndex: p.key,
      valueType: p.valueType || 'text',
      width: 120,
      fieldProps: { placeholder: '请输入' },
    })),
    // 动态出参：仅表头
    ...outputParams.map((p) => ({
      title: p.label,
      dataIndex: p.key,
      width: 120,
      hideInSearch: true,
    })),
    // 接口固定字段：全部展示
    { title: '创建时间', dataIndex: 'createAt', width: 170, hideInSearch: true },
    { title: '操作人', dataIndex: 'updateUserId', width: 100, hideInSearch: true },
    { title: '有效时间起', dataIndex: 'updateAt', width: 170, hideInSearch: true },
    { title: '有效时间止', dataIndex: 'expireAt', width: 170, hideInSearch: true },
    {
      title: '操作',
      key: 'action',
      width: 120,
      fixed: 'right',
      hideInSearch: true,
      render: (_, row) => (
        <AuthWrapper auth={['FP29936']}>
          <Button
            type="link"
            size="small"
            onClick={() => {
              const corp = row?.corp
              const tagLibName = row?.tagLibName
              const params = new URLSearchParams()
              params.set('corp', corp)
              params.set('tagLibName', tagLibName)
              if (row?.inputs && Object.keys(row.inputs).length) {
                params.set('inputs', encodeURIComponent(JSON.stringify(row.inputs)))
              }
              // 把列表的「有效时间起」带入日志页，作为「操作时间止」的默认值
              if (row?.updateAt) {
                params.set('endTime', row.updateAt)
              }
              params.set('autoSearch', '1')
              window.open('/risk/list-service/tag-log?' + params.toString(), '_blank')
            }}
          >
            日志
          </Button>
          <Button
            type="link"
            danger
            size="small"
            onClick={() => {
              const corp = row?.corp
              const tagLibName = row?.tagLibName
              setDeleteRecord(row)
              setDeleteContext({
                tagLibName,
                platform: corp,
                corpLabel: SITE_OPTIONS.find((c) => c.value === corp)?.label,
              })
              setDeleteModalOpen(true)
            }}
          >
            删除
          </Button>
        </AuthWrapper>
      ),
    },
  ]

  return (
    <div>
      <ProTable
        className="customTable"
        headerTitle=""
        rowKey={(record, index) => record?.id ?? index}
        actionRef={actionRef}
        formRef={formRef}
        form={{
          ignoreRules: false,
          initialValues,
        }}
        request={async (params) => {
          const { corp, tagLibName, current, pageSize = 20, ascendBy, descendBy, ...rest } = params
          if (!corp || !tagLibName) return { data: [], total: 0, success: true }

          const inputKeys = inputParams.map((p) => p.key)
          const inputParamsPayload = omitBy(
            Object.fromEntries(Object.entries(rest).filter(([k]) => inputKeys.includes(k))),
            (v) => v === '' || v == null
          )

          const relParams = {
            pageNo: current || 1,
            pageSize: pageSize || 20,
            name: tagLibName,
            platform: corp,
            inputParams: inputParamsPayload,
          }
          if (ascendBy) relParams.ascendBy = ascendBy
          if (descendBy) relParams.descendBy = descendBy

          const { body, code } = await queryWideTable(relParams)
          if (code !== '0' && code !== 'success') {
            return { data: [], total: 0, success: true }
          }
          const rawList = Array.isArray(body?.data) ? body.data : (Array.isArray(body) ? body : [])
          const tagLibLabel = tagLibOptions.find((o) => o.value === tagLibName)?.label ?? tagLibName
          const corpLabel = SITE_OPTIONS.find((c) => c.value === corp)?.label ?? corp
          const list = rawList.map((item) => ({ ...flattenDataItem(item), tagLibLabel, corpLabel, corp, tagLibName }))
          // 后端不返回总数：用「是否满页」推断是否有下一页，不展示总条数
          const page = current || 1
          const size = pageSize || 20
          const isLastPage = list.length < size
          const total = isLastPage
            ? (page - 1) * size + list.length
            : page * size + 1
          return { data: list, total, success: true }
        }}
        pagination={{
          showTotal: () => null,
          showSizeChanger: true,
          pageSizeOptions: ['10', '20', '50', '100'],
        }}
        columns={columns}
        toolBarRender={() => [
          <AuthWrapper key="batchImport" auth={['FP29936']}>
            <Button onClick={() => setBatchImportOpen(true)} style={{ marginRight: 8 }}>
              批量导入
            </Button>
          </AuthWrapper>,
          <AuthWrapper key="entry" auth={['FP29936']}>
            <Button
              type="primary"
              onClick={() => {
                const vals = formRef?.current?.getFieldsValue() || {}
                const params = new URLSearchParams()
                if (vals.corp) params.set('corp', vals.corp)
                if (vals.tagLibName) params.set('tagLibName', vals.tagLibName)
                const path = '/risk/list-service/tag-entry' + (params.toString() ? '?' + params.toString() : '')
                window.open(path, '_blank')
              }}
            >
              录入
            </Button>
          </AuthWrapper>,
        ]}
        search={{
          defaultCollapsed: false,
          labelWidth: 120,
          optionRender: (searchConfig, formProps, dom) => [
            ...dom,
            <AuthWrapper key="logQuery" auth={['FP29936']}>
              <Button
                key="logQuery"
                onClick={() => {
                  const vals = formRef?.current?.getFieldsValue() || {}
                  const params = new URLSearchParams()
                  params.set('autoSearch', '0')
                  if (vals.corp) params.set('corp', vals.corp)
                  if (vals.tagLibName) params.set('tagLibName', vals.tagLibName)
                  const inputKeys = inputParams.map((p) => p.key)
                  const inputs = omitBy(
                    Object.fromEntries(Object.entries(vals).filter(([k]) => inputKeys.includes(k))),
                    (v) => v === '' || v == null
                  )
                  if (Object.keys(inputs).length) {
                    params.set('inputs', encodeURIComponent(JSON.stringify(inputs)))
                  }
                  window.open('/risk/list-service/tag-log?' + params.toString(), '_blank')
                }}
              >
                日志查询
              </Button>
            </AuthWrapper>,
          ],
        }}
        manualRequest={false}
      />
      <BatchImportModal
        open={batchImportOpen}
        onClose={() => setBatchImportOpen(false)}
        tagLibOptions={tagLibOptions}
        onSuccess={() => actionRef?.current?.reload()}
      />
      <WideTableDeleteModal
        open={deleteModalOpen}
        onClose={() => {
          setDeleteModalOpen(false)
          setDeleteRecord(null)
          setDeleteContext(null)
        }}
        onSuccess={() => actionRef?.current?.reload()}
        record={deleteRecord}
        tagLibName={deleteContext?.tagLibName}
        tagLibLabel={deleteRecord?.tagLibLabel}
        platform={deleteContext?.platform}
        corpLabel={deleteContext?.corpLabel}
        inputParams={inputParams}
        outputParams={outputParams}
      />
    </div>
  )
}
