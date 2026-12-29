import AuthWrapper from '@/components/AuthWrapper'
import { translate } from '@/util/shark'
import { QuestionCircleOutlined } from '@ant-design/icons'
import { useAsyncEffect, useSetState } from 'ahooks'
import { Button, message, Space, Tag, Tooltip } from 'antd'
import ProTable from 'csr!@ant-design/pro-table'
import { useRef, useState } from 'react'

import {
  batchGetBwList,
  disableBwlist,
  getCorps,
  getDimensions,
  getLibs,
  getScenes,
} from '@/services/bwList'
import { omitBy } from 'lodash-es'
import DisableForm from './DisableForm'
import RskMultiText from './RskMultiText'

// 复合名单库的组合查询项字段名前缀，值为各子维度的数组
const MULTI_FIELD_PREFIX = '__multi__'
const multiFieldName = (listNo) => `${MULTI_FIELD_PREFIX}${listNo}`
const toArray = (value) => {
  if (value == null || value === '') return []
  if (Array.isArray(value)) return value.filter((v) => v != null && v !== '')
  return String(value).split(',').filter(Boolean)
}

// 录入页回跳时 URL 里的条件都是字符串，名单库还原为数组，复合条件按位还原
const restoreQuery = (query = {}) => {
  const next = { ...query }
  if (next.listNo != null) next.listNo = toArray(next.listNo)
  Object.keys(next).forEach((key) => {
    if (key.startsWith(MULTI_FIELD_PREFIX) && !Array.isArray(next[key])) {
      next[key] = String(next[key] ?? '').split(',')
    }
  })
  return next
}

function Index(props) {
  const { goto, query: initialQuery = {} } = props
  const actionRef = useRef()
  const formRef = useRef()
  // 选中名单库对应的动态查询项：
  // plain 为非复合名单库维度去重平铺，multiGroups 为各复合名单库的组合条件
  const [dimQuery, setDimQuery] = useState({ plain: [], multiGroups: [] })
  // ProTable 的 request 闭包可能拿到旧的 state，查询时统一从 ref 读最新维度
  const dimQueryRef = useRef(dimQuery)
  dimQueryRef.current = dimQuery
  const [open, setOpen] = useState(false)
  const [currentRecord, setCurrentRecord] = useState({})

  const [enumState, setEnumState] = useSetState({
    scenesEnum: {},
    allListNo: [],
    listNos: [],
    alllistNoEnum: {},
    epNoList: [],
    categoryList: [],
    mappingTypeList: [],
  })

  const getScenesByCorp = async (corp) => {
    const { body, code } = await getScenes({
      corp,
    })
    if (code == '0') {
      const scenesEnum = body.reduce((obj, item) => {
        // 假设每个item都是一个包含键和值的数组或对象
        // 如果item是对象，则直接使用它
        // 如果item是数组，则假设第一个元素是键，第二个元素是值
        const { scenesNo, scenesName } = item
        obj[scenesNo] = {
          text: scenesNo + '-' + scenesName,
          ...item,
        }
        return obj
      }, {})
      setEnumState({
        scenesEnum,
      })
    }
  }

  const getLibsByCorp = async (corp) => {
    const { body, code } = await getLibs({
      corp,
    })
    if (code == '0') {
      const alllistNoEnum = body.reduce((obj, item) => {
        // 假设每个item都是一个包含键和值的数组或对象
        // 如果item是对象，则直接使用它
        // 如果item是数组，则假设第一个元素是键，第二个元素是值
        const { listNo, listDesc, corp } = item
        // item.label = listNo + `(${listDesc})` + `[${corpDesc}]`
        item.label = listNo + `(${listDesc})`
        // item.value = listNo + '-' + corp
        item.value = listNo
        obj[item.value] = {
          // text: listNo + `(${listDesc})` + `[${corpDesc}]`,
          text: listNo + `(${listDesc})`,
          ...item,
        }
        return obj
      }, {})
      setEnumState({
        // alllistNoEnum,
        allListNo: body,
        listNos: body,
      })
    }
  }

  /**
   * 按选中的名单库拉取可查询维度，组装动态查询项
   * getDimensions 返回 { [listNo]: { true: [复合维度], false: [普通维度] } }，
   * 一个名单库要么复合要么非复合，复合维度的 keyType / desc 用 && 连接多个子字段
   */
  const loadDimensions = async (listNos) => {
    const libs = toArray(listNos)
    if (!libs.length) {
      setDimQuery({ plain: [], multiGroups: [] })
      return
    }
    const { body, code } = await getDimensions(libs)
    if (code == '-1' || !body) {
      setDimQuery({ plain: [], multiGroups: [] })
      return
    }
    const plainMap = {}
    const multiGroups = []
    libs.forEach((listNo) => {
      const multiDims = body[listNo]?.true || []
      const plainDims = body[listNo]?.false || []
      if (multiDims.length) {
        // 复合名单库：整组条件需全部填写或全部不填
        multiDims.forEach((dim) => multiGroups.push({ listNo, ...dim }))
      } else {
        // 非复合名单库：维度去重后平铺，各自非必填
        plainDims.forEach((dim) => {
          if (dim?.keyType && !plainMap[dim.keyType]) plainMap[dim.keyType] = dim
        })
      }
    })
    setDimQuery({ plain: Object.values(plainMap), multiGroups })
  }

  /**
   * 录入 / 批量录入 跳转地址：带上当前全部筛选条件，
   * 录入页提交成功或返回列表页时按原条件回到列表
   */
  const getEntryUrl = (extra = {}) => {
    const values = formRef?.current?.getFieldsValue() || {}
    // 只读名单库不能录入，跳转前过滤掉
    const listNo = toArray(values.listNo)
      .map((no) => String(no).split('-')[0])
      .filter((no) => enumState.alllistNoEnum[no]?.canWrite === true)
      .join(',')
    const params = omitBy({ ...values, ...extra, listNo }, (v) => v == null || v === '')
    const search = new URLSearchParams(params).toString()
    return '/risk/list-service/detail' + (search ? `?${search}` : '')
  }

  const LIST_TYPE_ENUM = {
    名单库: { text: '名单库' },
    标签库: { text: '标签库' },
  }

  const columns = [
    {
      title: '名单类型',
      dataIndex: 'listType',
      valueType: 'select',
      valueEnum: LIST_TYPE_ENUM,
      fieldProps: {
        options: [
          { label: '名单库', value: '名单库' },
          { label: '标签库', value: '标签库' },
        ],
        onChange: (value) => {
          if (value === '标签库') {
            const vals = formRef?.current?.getFieldsValue() || {}
            const params = new URLSearchParams()
            params.set('corp', 'CTRIP')
            if (vals.tagLibName) params.set('tagLibName', vals.tagLibName)
            goto('/risk/list-service/tag?' + params.toString())
            return
          }
          setTimeout(() => actionRef?.current?.reload(), 0)
        },
      },
      formItemProps: {
        rules: [{ required: true, message: '此项为必选项' }],
      },
      hideInTable: true,
      initialValue: '名单库',
    },
    {
      title: '站点',
      dataIndex: 'corp',
      valueType: 'select',
      fieldProps: {
        options: enumState.corpList,
        allowClear: false,
        showSearch: true,
        onChange: async (value) => {
          if (value) {
            getLibsByCorp(value)
            getScenesByCorp(value)
            formRef?.current?.setFieldsValue({
              listNo: undefined,
              scenes: undefined,
            })
            loadDimensions([])
          }
        },
      },
      formItemProps: {
        rules: [
          {
            required: true,
            message: '此项为必选项',
          },
        ],
      },
      hideInTable: true,
    },
    {
      title: '名单场景',
      dataIndex: 'scenes',
      valueType: 'select',
      valueEnum: enumState.scenesEnum,
      fieldProps: {
        // options: epNoList,
        showSearch: true,
        onChange: async (value) => {
          if (value) {
            const { listNos } = enumState.scenesEnum[value]
            const formatListNos = listNos.map((item) => ({
              label: item.listNo + `(${item.listDesc})`,
              value: item.listNo,
            }))
            setEnumState({
              listNos: formatListNos,
            })
            // 场景下的名单库默认全部选中
            const allListNos = formatListNos.map((item) => item.value)
            formRef?.current?.setFieldsValue({ listNo: allListNos })
            await loadDimensions(allListNos)
          } else {
            setEnumState({
              listNos: enumState.allListNo,
            })
            formRef?.current?.setFieldsValue({ listNo: undefined })
            await loadDimensions([])
          }
        },
      },
      hideInTable: true,
    },
    {
      title: '名单库',
      dataIndex: 'listNo',
      valueType: 'select',
      fieldProps: {
        options: enumState.listNos,
        mode: 'multiple',
        showSearch: true,
        maxTagCount: 'responsive',
        onChange: async (value) => {
          await loadDimensions(value)
        },
      },
      formItemProps: {
        rules: [{ required: true, message: '此项为必选项' }],
      },
      render: (_, record) => {
        if (enumState.alllistNoEnum[record.listNo]?.label) {
          return enumState.alllistNoEnum[record.listNo].label
        }
        return record.listDesc ? `${record.listNo}(${record.listDesc})` : record.listNo
      },
    },
    {
      title: '参数类型',
      dataIndex: 'zhType',
      width: 100,
      hideInSearch: true,
    },
    {
      title: '参数值',
      // title: translate('interventionExpressionDesc'),
      dataIndex: 'value',
      hideInSearch: true,
      render: (_, record) => {
        const splitSybol = record?.split || '|&|'
        const typeList = record?.type?.split('&&')
        const valueList = record?.value?.split(splitSybol)
        console.log('valueList', valueList, typeList)
        const result = typeList.map((type, index) => ({ key: type, value: valueList[index] }))
        return result?.map(({ key, value }) => {
          return (
            <>
              <Tag
                style={{
                  marginBottom: '5px',
                  maxWidth: '100%',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                }}>
                <span>{key}</span>
                <span>{'    :      '}</span>
                <span style={{ color: 'blue' }} title={value}>
                  {value}
                </span>
              </Tag>

              <br />
            </>
          )
        })
      },
    },
    {
      title: '名单性质',
      dataIndex: 'flag',
      width: 80,
      // valueType: 'select',
      // valueEnum: {
      //   1: { text: '干预事件' },
      //   2: { text: '非干预事件' },
      // },
      hideInSearch: true,
    },
    {
      title: '是否有效',
      dataIndex: 'status',
      // title: translate('showScope'),
      valueType: 'select',
      width: 100,
      valueEnum: {
        1: {
          text: '无效',
          status: 'Error',
        },
        0: {
          text: '有效',
          status: 'Success',
        },
        2: {
          text: (
            <>
              有效
              <Tooltip title="已过期,状态待更新,每天凌晨0点刷新一次">
                <QuestionCircleOutlined
                  style={{
                    marginLeft: '5px',
                  }}
                />
              </Tooltip>
            </>
          ),
          status: 'Success',
        },
        3: {
          text: '未启用',
          status: 'Warning',
        },
      },
      hideInSearch: true,
    },
    {
      title: '有效时间起',
      // title: translate('eventDesc'),
      dataIndex: 'startTime',
      hideInSearch: true,
    },
    {
      title: '有效时间止',
      // title: translate('eventDesc'),
      dataIndex: 'endTime',
      hideInSearch: true,
    },
    {
      title: '操作人',
      // title: translate('updatedByName'),

      dataIndex: 'updateUserName',
      hideInSearch: true,
    },
    {
      title: '更新时间',
      dataIndex: 'updateTime',
      // title: translate('updatedTime'),
      hideInSearch: true,
    },

    {
      title: '关联订单号',
      dataIndex: 'orderId',
      hideInSearch: true,
    },
    {
      title: '录入描述',
      dataIndex: 'desc',
      hideInSearch: true,
    },
    {
      title: translate('common-option'),
      key: 'option',
      width: 100,
      valueType: 'option',
      fixed: 'right',
      align: 'center',
      render: (_, record) => [
        <AuthWrapper key="look" auth={['FP29936']}>
          {(record.status == '0' || record.status == '3') &&
            enumState.alllistNoEnum[record.listNo]?.canWrite === true && (
            <a
              onClick={() => {
                record.operType = 'disable'
                setCurrentRecord(record)
                setOpen(true)
              }}>
              禁用
            </a>
          )}
        </AuthWrapper>,
        <AuthWrapper key="edit" auth={['FP29936']}>
          <a
            onClick={() => {
              record.operType = 'log'
              setCurrentRecord(record)
              setOpen(true)
            }}>
            日志
          </a>
        </AuthWrapper>,
      ],
    },
  ]

  // 类型1：非复合名单库的维度去重平铺，非必填
  const plainQueryColumns = dimQuery.plain.map(({ keyType, desc }) => ({
    title: desc,
    dataIndex: keyType,
    hideInTable: true,
  }))

  // 类型2：复合名单库的组合条件单独放在最后，需全部填写或全部不填
  const multiQueryColumns = dimQuery.multiGroups.map((group) => {
    const keys = String(group.keyType || '').split('&&')
    const descs = String(group.desc || group.keyType || '').split('&&')
    const libLabel = enumState.alllistNoEnum[group.listNo]?.label || group.listNo
    return {
      title: '复合条件',
      dataIndex: multiFieldName(group.listNo),
      hideInTable: true,
      colSize: 3,
      renderFormItem: () => <RskMultiText record={group} />,
      formItemProps: {
        extra: `仅用于${libLabel}复合名单库，需全部填写或全部不填`,
        rules: [
          () => ({
            validator(_, value) {
              const filled = (value || []).filter((v) => v != null && String(v).trim() !== '')
              if (filled.length === 0 || filled.length === keys.length) {
                return Promise.resolve()
              }
              return Promise.reject(new Error(`请输入完整查询条件（${descs.join('&&')}）！`))
            },
          }),
        ],
      },
    }
  })

  let initColumns = [...columns, ...plainQueryColumns, ...multiQueryColumns].filter(Boolean)

  useAsyncEffect(async () => {
    const { body: corpBody, code: corpCode } = await getCorps()
    if (corpCode == '0') {
      setEnumState({ corpList: corpBody })
      const fromUrl = initialQuery?.corp
      const defaultCorp = fromUrl || corpBody[0]?.value
      if (defaultCorp) {
        formRef?.current?.setFieldsValue({
          corp: fromUrl != null ? fromUrl : corpBody[0].value,
          ...(initialQuery?.scenes != null && { scenes: initialQuery.scenes }),
          ...(initialQuery?.listNo != null && { listNo: toArray(initialQuery.listNo) }),
        })
        getLibsByCorp(fromUrl || corpBody[0].value)
        getScenesByCorp(fromUrl || corpBody[0].value)
      }
    }
    // 从录入页按原筛选条件返回时，还原名单维度的动态查询项
    const restoredLibs = toArray(initialQuery?.listNo)
    if (restoredLibs.length) {
      await loadDimensions(restoredLibs)
      // 动态查询项挂载后才会带上维度参数，URL 里带了维度条件时重新查询一次
      const hasDimensionValue = Object.keys(initialQuery).some(
        (key) =>
          key.startsWith(MULTI_FIELD_PREFIX) ||
          (!['listType', 'corp', 'scenes', 'listNo', 'type'].includes(key) &&
            initialQuery[key] != null &&
            initialQuery[key] !== '')
      )
      if (hasDimensionValue) {
        setTimeout(() => actionRef?.current?.reload(), 0)
      }
    }
  }, [])

  useAsyncEffect(async () => {
    const { body, code } = await getLibs()
    if (code == '0') {
      const alllistNoEnum = body.reduce((obj, item) => {
        // 假设每个item都是一个包含键和值的数组或对象
        // 如果item是对象，则直接使用它
        // 如果item是数组，则假设第一个元素是键，第二个元素是值
        const { listNo, listDesc, corp } = item
        // item.label = listNo + `(${listDesc})` + `[${corpDesc}]`
        item.label = listNo + `(${listDesc})`
        // item.value = listNo + '-' + corp
        item.value = listNo
        obj[item.value] = {
          // text: listNo + `(${listDesc})` + `[${corpDesc}]`,
          text: listNo + `(${listDesc})`,
          ...item,
        }
        return obj
      }, {})
      setEnumState({
        alllistNoEnum,
        // allListNo: body,
        // listNos: body,
      })
    }
  }, [])

  return (
    <div>
      {/* <div className="fs20 mb20">需求列表</div> */}
      <ProTable
        className="customTable"
        headerTitle=""
        rowKey="id"
        actionRef={actionRef}
        formRef={formRef}
        form={{
          ignoreRules: false,
          initialValues: {
            listType: '名单库',
            ...restoreQuery(initialQuery),
          },
        }}
        request={async ({ listNo, current, corp, ...rest }) => {
          const libs = toArray(listNo)
          if (!libs.length) return { data: [], total: 0, success: true }
          // 所有名单库共用同一份 param：把已填的查询条件全部带上，未填的不传；
          // 每个名单库都要带 param，否则后端会把没有查询条件的名单库整库返回
          const param = {}
          dimQueryRef.current.plain.forEach(({ keyType }) => {
            const value = String(rest[keyType] ?? '').trim()
            if (keyType && value) param[keyType] = value
          })
          dimQueryRef.current.multiGroups.forEach((group) => {
            // 复合条件按 && 拆开后逐个传，位置与输入框一一对应
            const groupValues = rest[multiFieldName(group.listNo)] || []
            String(group.keyType || '')
              .split('&&')
              .filter(Boolean)
              .forEach((key, i) => {
                const value = String(groupValues[i] ?? '').trim()
                if (value) param[key] = value
              })
          })
          const queries = libs.map((no) => ({ listNo: no, param }))
          const { body } = await batchGetBwList({
            corp,
            page: (current || 1) - 1,
            size: 1000,
            queries,
          })
          return {
            data: body || [],
            total: body?.length || 0,
            success: true,
          }
        }}
        columns={initColumns}
        toolBarRender={() => [
          <Space key={'add'}>
            <AuthWrapper auth={['FP29936']}>
              <Button
                type="primary"
                onClick={() => {
                  goto(getEntryUrl())
                }}>
                录入
              </Button>
            </AuthWrapper>
            <AuthWrapper auth={['FP29936']}>
              <Button
                type="primary"
                onClick={() => {
                  goto(getEntryUrl({ type: 'batch' }))
                }}>
                批量录入
              </Button>
            </AuthWrapper>
          </Space>,
        ]}
        search={{
          defaultCollapsed: false,
          labelWidth: 120,
          optionRender: (searchConfig, formProps, dom) => [...dom.reverse()],
        }}
        manualRequest={false}
      />
      <DisableForm
        open={open}
        setOpen={setOpen}
        record={currentRecord}
        alllistNoEnum={enumState.alllistNoEnum}
        handleDisableEvent={async (record) => {
          console.log(record)

          const { body, code } = await disableBwlist(record)
          if (code == 0) {
            setOpen(false)
            message.success('禁用成功')
            actionRef?.current?.reload()
          } else {
            message.error(body.message)
          }
        }}
      />
    </div>
  )
}
export default Index
