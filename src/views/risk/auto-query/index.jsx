import { getByConfigList } from '@/services/InterventionConfig'
import { QuestionCircleOutlined } from '@ant-design/icons'
import { ProFormDateTimeRangePicker, ProFormText, QueryFilter } from '@ant-design/pro-form'
import {
  Alert,
  Card,
  Checkbox,
  Col,
  Descriptions,
  Empty,
  Pagination,
  Radio,
  Row,
  Segmented,
  Select,
  Table,
  Tag,
  Timeline,
  Tooltip,
  Typography,
  Menu,
} from 'antd'
import dayjs from 'dayjs'
import { useRef, useState, useTransition } from 'react'

import { isCanOption } from '@/components/AuthWrapper'
import { getItemCache } from '@/services/sys-dict'
import { getEnv, isEnUS } from '@/util'
import { getFrontUrl } from '@/config/serviceUrl'
import { translate } from '@/util/shark'
import { useAsyncEffect, useLocalStorageState, useSetState } from 'ahooks'
import { cloneDeep, groupBy, unionBy } from 'lodash-es'
import { useSelector } from 'react-redux'
import './index.scss'
import RskQuerytem from './RskQuerytem'
import RskTextTip from './RskTextTip'
import { regionEnum, region } from '@/util/env'
const env = getEnv()

// const waitTime = (time = 100) => {
//   return new Promise((resolve) => {
//     setTimeout(() => {
//       resolve({ body: [], code: '0' })
//     }, time)
//   })
// }

const mockRes = {}

export default function Index(props) {
  const { goto, query } = props
  const { isShaDataNone, isSgpDataNone, type } = query
  const allTypeDataRef = useRef({})
  const allTypeDataTableRef = useRef({})
  const formRef = useRef({})
  const paramsRef = useRef({})
  const [initPage, setInitPage] = useState(true)
  const [dataSource, setDataSource] = useState([])
  const [originData, setOriginData] = useState([])
  const [summaryData, setSummaryData] = useState({})
  const [orderInfo, setOrderInfo] = useState(null)
  const [categoryEnum, setCategoryEnum] = useState({})
  const [orderTypeEnum, setOrderTypeEnum] = useState({})
  const [categoryData, setCategoryData] = useState([])
  const [isPending, startTransition] = useTransition()
  const [viewType, setViewType] = useLocalStorageState('use-local-storage-state-demo1', {
    defaultValue: 'timeline',
  })
  const [similarFold, setSimilarFold] = useLocalStorageState(
    'use-local-storage-state-similarFold',
    {
      defaultValue: true,
    }
  )
  // 仅看干预
  const [onlyIntervene, setOnlyIntervene] = useLocalStorageState(
    'use-local-storage-state-onlyIntervene',
    {
      defaultValue: true,
    }
  )
  //记录国内还是SGP
  const [selectedEnv, setSelectedEnv] = useState(region == regionEnum.SGP ? 'sgp' : 'sha')
  const [queryNum, setQueryNum] = useState({
    intervenedNum: null, //干预数量
    noIntervenedNum: null, //未干预数量
  })
  const [isEnvTabShow, setIsEnvTabShow] = useState(true) //是否展示环境切换的tab--当前环境有数据且没有另一个环境无数据的标识时，展示
  const isInitialLoadRef = useRef(true) // 添加一个ref来跟踪是否是初始加载

  const roles = useSelector(({ userInfo }) => userInfo.permissions || [])
  const [expandedRowKeys, setExpandedRowKeys] = useState([])

  const [params, setParams] = useState({})
  const rangePresets = [
    {
      label: translate('lastNumDays', [7]),
      value: [dayjs().startOf('day').add(-7, 'd'), dayjs().endOf('day')],
    },
    {
      label: translate('lastNumDays', [14]),
      value: [dayjs().startOf('day').add(-14, 'd'), dayjs().endOf('day')],
    },
    {
      label: translate('lastNumDays', [30]),
      value: [dayjs().startOf('day').add(-30, 'd'), dayjs().endOf('day')],
    },
  ]
  if (isCanOption(roles, 'FP57045')) {
    rangePresets.push({
      label: translate('lastNumDays', [365]),
      value: [dayjs().startOf('day').add(-365, 'd'), dayjs().endOf('day')],
    })
  }
  const [pageState, setPageState] = useSetState({
    pageNumber: 1,
    pageSize: 10,
  })
  const onChange = (pageNumber, pageSize) => {
    console.log('Page: ', pageNumber, pageSize)
    setPageState({
      pageNumber,
      pageSize,
    })
    // （pageNumber-1）*pageSize-1,pageNumber*pageSize-1
  }
  useAsyncEffect(async () => {
    const { body, code } = await getItemCache({ category: 'INTERVENTION_CATEGORY' })
    let currentCategoryEnum = {}
    let currentOrderTypeEnum = {}
    if (code == '0') {
      // isEnUS ? 'nameEn' : 'nameZh', value: 'code'
      currentCategoryEnum = Object.fromEntries(
        body.map((item) => [item.code, isEnUS ? item.nameEn : item.nameZh])
      )
      setCategoryEnum(currentCategoryEnum)
    }
    const { body: orderTypeEnumBody, code: orderTypeEnumCode } = await getItemCache({
      category: 'ORDER_TYPE',
    })
    if (orderTypeEnumCode == '0') {
      // isEnUS ? 'nameEn' : 'nameZh', value: 'code'
      currentOrderTypeEnum = Object.fromEntries(
        orderTypeEnumBody.map((item) => [item.code, isEnUS ? item.nameEn : item.nameZh])
      )
      setOrderTypeEnum(currentOrderTypeEnum)
    }

    setTimeout(async () => {
      if (props.orderId || props.userId || props.accountId || props.corpId) {
        await queryData(props, type, currentCategoryEnum, currentOrderTypeEnum)
      }
    }, 0)
  }, [])

  const formatData = (
    data,
    params,
    currentCategoryEnum = categoryEnum,
    currentOrderTypeEnum = orderTypeEnum
  ) => {
    const { orderId, userId, corpId, accountId } = params
    const mapData = new Map()
    if ((userId || corpId || accountId) && !orderId) {
      // 根据userId查询数据
      data?.forEach((item) => {
        const { orderId, eventPoint, category, riskLevel, orderType, eventDesc, intervened } = item
        item.categoryLabel = currentCategoryEnum[category]
        item.children = []
        item.orderTypeLabel = currentOrderTypeEnum[orderType] || ''
        if (orderId) {
          item.merge = true
          const mapItem = mapData.get(orderId)
          if (!mapItem) {
            item.receiveTime = [item.receiveTime].filter(Boolean)
            item.eventDesc = [item.eventDesc].filter(Boolean)
            mapData.set(orderId, item)
          } else {
            if (!mapItem.riskType) {
              mapItem.riskType = []
            }
            if (!mapItem.orderType) {
              mapItem.orderType = orderType
              mapItem.orderTypeLabel = currentOrderTypeEnum[orderType] || ''
            }
            if (item.riskType?.length > 0) {
              mapItem.riskType.push(...item.riskType)
              mapItem.riskType = Array.from(new Set(mapItem.riskType))
            }
            mapItem.receiveTime.unshift(item.receiveTime)
            if (item.intervened) {
              //对，只要有一个干预，就属于干预
              mapItem.intervened = true
            }
            if (item.contactPerson?.length > 0) {
              mapItem.contactPerson.push(...item.contactPerson)
            }

            // 后端区分中英文
            if (!mapItem.handleTip) {
              mapItem.handleTip = []
            }
            if (item.handleTip?.length > 0) {
              mapItem.handleTip.push(...item.handleTip)
              mapItem.handleTip = Array.from(new Set(mapItem.handleTip)).filter(Boolean)
            }

            if (item.eventDesc?.length > 0) {
              mapItem.eventDesc.push(item.eventDesc)
              mapItem.eventDesc = Array.from(new Set(mapItem.eventDesc)).filter(Boolean)
            }
            // if (!mapItem.handleTipZh) {
            //   mapItem.handleTipZh = []
            // }
            // if (item.handleTipZh?.length > 0) {
            //   mapItem.handleTipZh.push(...item.handleTipZh)
            //   mapItem.handleTipZh = Array.from(new Set(mapItem.handleTipZh))
            // }
            // if (!mapItem.handleTipEn) {
            //   mapItem.handleTipEn = []
            // }
            // if (item.handleTipEn?.length > 0) {
            //   mapItem.handleTipEn.push(...item.handleTipEn)
            // } else if (item.handleTipZh?.length > 0) {
            //   // 英文不存在，加中文
            //   mapItem.handleTipEn.push(...item.handleTipZh)
            // }
            // mapItem.handleTipEn = Array.from(new Set(mapItem.handleTipEn))

            // mapItem.handleTipEn.push(item.handleTipEn)
            if (!mapItem.riskRemark) {
              mapItem.riskRemark = []
            }
            if (item.riskRemark?.length > 0) {
              mapItem.riskRemark.push(...item.riskRemark)
              mapItem.riskRemark = unionBy(mapItem.riskRemark, 'message')
            }
            mapItem.merge = true
          }
        } else {
          // 订单号➕风险分  相似折叠
          // const uuidKey = Symbol(`${eventPoint}-${riskLevel}`)
          // const mapItem = [...mapData.values()].at(-1) //取最后一个

          // // CP点和分数相同折叠进去 直接添加到children
          // if (mapItem && mapItem.eventPoint == eventPoint && mapItem.riskLevel == riskLevel) {
          //   if (!Array.isArray(mapItem?.children)) {
          //     mapItem.children = []
          //   }
          //   mapItem.children.push(item)
          // } else {
          //   // [...map][map.size-1][1]  [...mapData.keys()].at(-1)
          //   // 与上一个不相似，直接追加

          //   item.children = []
          //   item.defautExpanded = false
          //   mapData.set(uuidKey, item)
          // }

          const uuidKey = Symbol(`${eventDesc} + ${intervened}+${riskLevel}`)
          const mapItem = [...mapData.values()].at(-1) //取最后一个
          // 事件描述一样 直接添加到children
          if (
            mapItem &&
            mapItem.eventDesc == eventDesc &&
            mapItem.intervened == intervened &&
            mapItem.riskLevel == riskLevel
          ) {
            mapItem.children.push(item)
          } else {
            // [...map][map.size-1][1]  [...mapData.keys()].at(-1)
            // 与上一个不相似，直接追加
            item.children = []
            item.defautExpanded = false
            mapData.set(uuidKey, item)
          }
        }
      })
    }
    // 根据orderId查询数据
    // 订单号➕风险分  相似折叠
    if (orderId) {
      data?.forEach((item) => {
        const { intervened, eventPoint, category, riskLevel, orderType, eventDesc } = item
        item.categoryLabel = currentCategoryEnum[category]
        item.orderTypeLabel = currentOrderTypeEnum[orderType] || ''

        // 订单号➕风险分  相似折叠
        // if (eventPoint) {
        //   const uuidKey = Symbol(`${eventPoint}-${riskLevel}`)
        //   const mapItem = [...mapData.values()].at(-1) //取最后一个
        //   // CP点和分数相同折叠进去 直接添加到children
        //   if (mapItem && mapItem.eventPoint == eventPoint && mapItem.riskLevel == riskLevel) {
        //     mapItem.children.push(item)
        //   } else {
        //     // [...map][map.size-1][1]  [...mapData.keys()].at(-1)
        //     // 与上一个不相似，直接追加

        //     item.children = []
        //     item.defautExpanded = !similarFold
        //     mapData.set(uuidKey, item)
        //   }
        // } else {
        //   const uuidKey = Symbol(`${eventDesc}`)
        //   const mapItem = [...mapData.values()].at(-1) //取最后一个
        //   // CP点和分数相同折叠进去 直接添加到children
        //   if (mapItem && mapItem.eventDesc == eventDesc) {
        //     mapItem.children.push(item)
        //   } else {
        //     // [...map][map.size-1][1]  [...mapData.keys()].at(-1)
        //     // 与上一个不相似，直接追加
        //     item.children = []
        //     item.defautExpanded = false
        //     mapData.set(uuidKey, item)
        //   }
        // }

        const uuidKey = Symbol(`${eventDesc} + ${intervened}+${riskLevel}`)
        const mapItem = [...mapData.values()].at(-1) //取最后一个
        // 事件描述一样 直接添加到children
        if (
          mapItem &&
          mapItem.eventDesc == eventDesc &&
          mapItem.intervened == intervened &&
          mapItem.riskLevel == riskLevel
        ) {
          mapItem.children.push(item)
        } else {
          // [...map][map.size-1][1]  [...mapData.keys()].at(-1)
          // 与上一个不相似，直接追加
          item.children = []
          item.defautExpanded = false
          mapData.set(uuidKey, item)
        }
      })
    }

    // const finalData = [...mapData.values()]
    const finalData = []
    mapData.forEach((item) => {
      finalData.push(item)
      // 小于折叠数目的，展开一下
      if (item.children && item.children.length < 2) {
        finalData.push(...item.children)
        item.children.length = 0
      }
    })
    return finalData
  }

  const formatDataByTable = (
    data,
    params,
    currentCategoryEnum = categoryEnum,
    currentOrderTypeEnum = orderTypeEnum
  ) => {
    const mapData = new Map()

    data?.forEach((item) => {
      const { category, orderType, eventDesc, intervened, riskLevel } = item
      item.categoryLabel = currentCategoryEnum[category]
      item.orderTypeLabel = currentOrderTypeEnum[orderType] || ''
      // item.children = []

      const uuidKey = Symbol(`${eventDesc} + ${intervened}+${riskLevel}`)
      const mapItem = [...mapData.values()].at(-1) //取最后一个
      // 事件描述一样 直接添加到children
      if (
        mapItem &&
        mapItem.eventDesc == eventDesc &&
        mapItem.intervened == intervened &&
        mapItem.riskLevel == riskLevel
      ) {
        mapItem.children.push(item)
      } else {
        // [...map][map.size-1][1]  [...mapData.keys()].at(-1)
        // 与上一个不相似，直接追加
        item.children = []
        item.defautExpanded = false
        mapData.set(uuidKey, item)
      }
    })

    const finalData = []
    mapData.forEach((item) => {
      finalData.push(item)
      // 小于折叠数目的，展开一下
      if (item.children && item.children.length < 2) {
        finalData.push(...item.children)
        item.children.length = 0
        delete item.children
      }
    })
    return finalData
  }
  // Disabled 3 days from the selected date
  const disabled3DaysDate = (current, { from }) => {
    if (from) {
      if (isCanOption(roles, 'FP57045')) {
        return Math.abs(current.diff(from, 'days')) > 365
      }
      return Math.abs(current.diff(from, 'days')) > 30
    }

    return false
  }

  const viewTypeChange = ({ target: { value } }) => {
    setViewType(value)
    if (value === 'table') {
      setDataSource(cloneDeep(allTypeDataTableRef.current.all))
    } else {
      setDataSource(cloneDeep(allTypeDataRef.current.all))
    }
  }

  const columns = [
    {
      title: translate('common-type'),
      dataIndex: 'categoryLabel',
      width: '160px',

      render: (text, record) => {
        return <Tag color={record.intervened ? 'blue' : ''}>{text}</Tag>
      },
    },
    {
      title: translate('common-time'),
      dataIndex: 'receiveTime',
      width: '200px',
    },
    {
      title: translate('eventDesc'),
      dataIndex: 'eventDesc',
      render: (text, { eventPoint, eventPointDesc, eventId }) => {
        let oldLink = 'http://nse.fat78.qa.nt.ctripcorp.com/event-query/detailsView?eventId='

        if (env == 'pro') {
          oldLink = 'http://nse.risk.ctripcorp.com/event-query/detailsView?eventId='
        }
        return (
          <>
            <span>{text}</span>
            {isCanOption(roles, 'FP31578') && eventPoint && (
              <Typography.Link href={oldLink + eventId} target="_blank">
                [{eventPoint + '-' + eventPointDesc}]
              </Typography.Link>
            )}
          </>
        )
      },
    },
    {
      title: translate('handleTip'),
      dataIndex: 'handleTip',
      render: (text, { handleTip }) => {
        const formatHandleTip = handleTip?.filter(Boolean) || []

        return <RskTextTip text={formatHandleTip} />
      },
    },
    {
      title: translate('riskRemark'),
      dataIndex: 'riskRemark',
      render: (text, { riskRemark }) => {
        const textArr = riskRemark.map((item) => item.message).filter(Boolean) || []
        return <RskTextTip text={textArr} />
      },
    },
  ]
  // useAsyncEimport('antd/es/table').ffect(async () => {}, [])

  // 自定义 URL 同步函数
  const syncFormToUrl = (values) => {
    const url = new URL(window.location)
    const searchParams = url.searchParams

    // 保留特殊参数--国内环境时，看看有无国外数据参数isSgpDataNone
    const preservedParams =
      selectedEnv == regionEnum.SHA ? ['isSgpDataNone', 'type'] : ['isShaDataNone', 'type']
    const preserved = {}
    preservedParams.forEach((param) => {
      if (searchParams.has(param)) {
        preserved[param] = searchParams.get(param)
      }
    })

    // 清空现有参数
    url.search = ''

    // 添加表单参数
    Object.keys(values).forEach((key) => {
      if (values[key] !== undefined && values[key] !== null && values[key] !== '') {
        if (Array.isArray(values[key])) {
          values[key].forEach((item) => {
            url.searchParams.append(key, item)
          })
        } else {
          url.searchParams.set(key, values[key])
        }
      }
    })

    // 进页面初始查询时恢复保留的参数,其余情况下标识type、isShaDataNone、isSgpDataNone不再需要
    if (isInitialLoadRef.current == true) {
      Object.keys(preserved).forEach((key) => {
        url.searchParams.set(key, preserved[key])
      })
    } else {
      url.searchParams.delete('isSgpDataNone')
      url.searchParams.delete('isShaDataNone')
    }

    // 更新 URL
    window.history.replaceState({}, '', url.toString())
  }

  /**
   * 查询数据
   * @param {*} values  查询条件
   * @param {*} queryType 查询类型 - 1:点击查询按钮 2:从menu点击
   */
  const queryData = async (
    values,
    queryType,
    currentCategoryEnum = categoryEnum,
    currentOrderTypeEnum = orderTypeEnum
  ) => {
    const { orderId, userId, dataRange, corpId, accountId } = values
    if (!orderId && (userId || corpId || accountId) && !dataRange) {
      const startTime = dayjs().subtract(2, 'days').startOf('day').format('YYYY-MM-DD HH:mm:ss') // 当天0点的时间格式
      const endTime = dayjs().endOf('day').format('YYYY-MM-DD HH:mm:ss') //当天24点的时间格式
      formRef?.current?.setFieldsValue({
        dataRange: [startTime, endTime],
      })
    }
    //统一去除空格
    const newValues = {
      orderId: orderId || '',
      userId: userId || '',
      corpId: corpId || '',
      accountId: accountId || '',
      dataRange,
    }
    for (const item of Object.keys(newValues)) {
      if (typeof newValues[item] === 'string') {
        newValues[item] = newValues[item].trim()
      }
    }
    // 自定义 URL 同步
    syncFormToUrl(newValues)
    const { code, body } = await getByConfigList({
      ...newValues,
      startTime: (dataRange && dataRange?.[0]) || '',
      endTime: (dataRange && dataRange?.[1]) || '',
    })

    let filterData = body.details //看全部
    let onlyInterveneData = body.details.filter((item) => item.intervened)
    // 1.当前环境无数据
    if (onlyInterveneData?.length == 0) {
      setIsEnvTabShow(queryType == '2' ? true : false) //点击查询按钮时有一个环境无数据，就不展示环境切换的tab；从Menu点击来的，一直展示tab
      // case1:两个环境都无数据--只在初始加载时，使用URL中的参数判断
      if (
        isInitialLoadRef.current &&
        ((selectedEnv == regionEnum.SHA && isSgpDataNone == 'true') ||
          (selectedEnv == regionEnum.SGP && isShaDataNone == 'true'))
      ) {
        //两个环境都无数据，展示未找到
        setInitPage(false)
        setDataSource([])
        setQueryNum({
          noIntervenedNum: 0, //未干预数量
          intervenedNum: 0, //干预数量
        })
        setOrderInfo(body.offlineOrderInfo)
      } else {
        //case2:非初始加载时，当前环境无数据(另一个环境不考虑)
        if (queryType != '2') {
          //case2.1：查询按钮点击查询，主动到另一个环境，并携带当前环境无数据的标识
          const params = new URLSearchParams(window.location.search)
          params.set(selectedEnv == regionEnum.SHA ? 'isShaDataNone' : 'isSgpDataNone', 'true')
          params.set('type', '1')
          const baseUrl = getFrontUrl(
            env,
            '/risk/auto-query?' + params.toString(),
            selectedEnv == 'sha' ? 'sgp' : 'sha'
          )
          // debugger
          goto(baseUrl)
        } else {
          //case2.2：从menu点击进来的，不切环境、展示Tab
          // debugger
          setInitPage(false)
          setDataSource([])
          setQueryNum({
            noIntervenedNum: 0, //未干预数量
            intervenedNum: 0, //干预数量
          })
          setOrderInfo(body.offlineOrderInfo)
        }
      }
    } else {
      let newIsEnvTabShow = true
      // 2.当前环境有数据
      //case1:初始加载时--当前环境有数据时，也要看有无另一个环境无数据的标识，如果有Tab不展示
      if (
        isInitialLoadRef.current && // 只在初始加载时使用URL中的参数判断
        ((selectedEnv == regionEnum.SHA && isSgpDataNone == 'true') ||
          (selectedEnv == regionEnum.SGP && isShaDataNone == 'true'))
      ) {
        newIsEnvTabShow = false
      }
      //case2:非初始加载时/初始加载但无其他环境标识--展示tab，展示当前数据
      setIsEnvTabShow(newIsEnvTabShow)
      // debugger
      setQueryNum({
        noIntervenedNum: body.details.length, //未干预数量
        intervenedNum: onlyInterveneData.length, //干预数量
      })
      if (onlyIntervene) {
        // 仅看干预
        filterData = onlyInterveneData
      }
      setOriginData(filterData)
      const data = formatData(
        cloneDeep(filterData),
        values,
        currentCategoryEnum,
        currentOrderTypeEnum
      )
      const dataTable = formatDataByTable(
        cloneDeep(filterData),
        values,
        currentCategoryEnum,
        currentOrderTypeEnum
      )

      setInitPage(false)
      if (viewType === 'table') {
        if (!similarFold) {
          const eventIds = dataTable.map((item) => item.eventId)
          setExpandedRowKeys(eventIds)
        }
        setDataSource(dataTable || [])
      } else {
        setDataSource(data || [])
      }
      setOrderInfo(body.offlineOrderInfo)
      if (body?.summary?.orderType) {
        body.summary.orderTypeLabel = currentOrderTypeEnum[body.summary.orderType]
      }
      setSummaryData(body.summary || {})

      // 使用了并发特性，开启并发更新
      startTransition(() => {
        const dataGourpByCategory = groupBy(filterData, ({ category }) => category)
        const dataByCategory = [
          {
            label: isEnUS ? 'all' + `(${filterData.length})` : '全部' + `(${filterData.length})`,
            value: 'all',
          },
        ]
        const dataGourpByCategoryTable = cloneDeep(dataGourpByCategory)
        for (const key in dataGourpByCategory) {
          if (Object.hasOwnProperty.call(dataGourpByCategory, key)) {
            const element = dataGourpByCategory[key]

            dataByCategory.push({
              label: currentCategoryEnum[key] + `(${element.length})`,
              value: key,
            })
            // 合并，折叠
            const data = formatData(
              cloneDeep(element),
              values,
              currentCategoryEnum,
              currentOrderTypeEnum
            )
            dataGourpByCategory[key] = data

            const dataTable = formatDataByTable(
              cloneDeep(element),
              values,
              currentCategoryEnum,
              currentOrderTypeEnum
            )
            dataGourpByCategoryTable[key] = dataTable
          }
        }
        dataGourpByCategory.all = data
        dataGourpByCategoryTable.all = dataTable
        setCategoryData(dataByCategory)
        allTypeDataRef.current = dataGourpByCategory
        allTypeDataTableRef.current = dataGourpByCategoryTable
      })
    }
    isInitialLoadRef.current = false // 标记初始加载已完成
  }

  return (
    <>
      <div
        className="query-container"
        style={{
          // backgroundColor: '#fff',
          marginBlockStart: 16,
        }}>
        <QueryFilter
          defaultCollapsed
          defaultColsNumber={5}
          split
          // labelWidth={'auto'}
          initialValues={{
            userId: props.userId,
            orderId: props.orderId || '',
            corpId: props.corpId || '',
            accountId: props.accountId || '',
            dataRange: props.dataRange,
          }}
          // syncToUrl  // 移除 syncToUrl，自己写一个
          // form={{
          //   ignoreRules: false,
          //   // syncToUrl: true,
          // }}
          formRef={formRef}
          submitter={{
            render: (props, doms) => {
              return doms.reverse()
            },
          }}
          onFinish={async (values) => {
            queryData(values, 1)
          }}>
          <ProFormText name="orderId" label="订单号" label={translate('common-orderId')} />
          <ProFormText name="userId" label="用户UID" label={translate('common-userId')} />
          <ProFormDateTimeRangePicker
            name="dataRange"
            label="验证时间"
            label={translate('checkTime')}
            fieldProps={{
              disabledDate: disabled3DaysDate,
              presets: rangePresets,
              minDate: dayjs()
                .startOf('day')
                .add(isCanOption(roles, 'FP57045') ? -365 : -90, 'd'),
              //正常能查 3个月  2.有FP57045 权限 则可以查365天
              // showTime: {
              //   defaultOpenValue: [dayjs('00:00:00', 'HH:mm:ss'), dayjs('23:59:59', 'HH:mm:ss')],
              // },
            }}
            disabledDate={disabled3DaysDate}
          />

          <ProFormText name="corpId" label={translate('common-corpId')} />
          <ProFormText name="accountId" label={translate('common-accountId')} />
        </QueryFilter>

        <div style={{ padding: '24px', backgroundColor: '#fff' }}>
          {isEnvTabShow && initPage == false && (
            <Menu
              style={{ marginBottom: '14px' }}
              onClick={(e) => {
                //携带参数切换到另一个环境
                const params = new URLSearchParams(window.location.search)
                params.set('type', '2')
                const baseUrl = getFrontUrl(
                  env,
                  '/risk/auto-query?' + params.toString(),
                  selectedEnv == 'sha' ? 'sgp' : 'sha'
                )
                goto(baseUrl)
              }}
              selectedKeys={[selectedEnv]}
              mode="horizontal"
              items={[
                {
                  key: 'sha',
                  label: (
                    <>
                      {translate('shaEnv')}{' '}
                      {selectedEnv == 'sha' ? `(${queryNum.intervenedNum})` : ''}{' '}
                    </>
                  ),
                },
                {
                  key: 'sgp',
                  label: (
                    <>
                      {translate('sgpEnv')}{' '}
                      {selectedEnv == 'sgp' ? `(${queryNum.intervenedNum})` : ''}{' '}
                    </>
                  ),
                },
              ]}
            />
          )}
          {/* 有订单信息展示订单信息 */}
          {orderInfo && (
            <Row
              style={{
                alignItems: 'baseline',
                marginBottom: '20px',
              }}>
              <Col flex="80px">{translate('orderInfo')}:</Col>
              <Col flex="auto">
                <div className="order-info-container">
                  <Descriptions>
                    <Descriptions.Item label={translate('common-orderType')}>
                      {orderInfo.orderType}
                    </Descriptions.Item>

                    <Descriptions.Item label={translate('common-userId')}>
                      {orderInfo.uid}
                    </Descriptions.Item>
                    <Descriptions.Item label={translate('riskCheckTime')}>
                      {orderInfo.time}
                    </Descriptions.Item>
                  </Descriptions>
                </div>
              </Col>
            </Row>
          )}
          {initPage && (
            <div style={{ background: 'rgba(0, 0, 0, 0.02)', padding: '24px' }}>
              <p style={{ fontSize: 16, color: '#000000', marginBottom: '8px' }}>
                {translate('queryTip1')}
              </p>
              <p style={{ color: 'rgba(0, 0, 0, 0.68)', lineHeight: 1.6 }}>
                • {translate('queryTip0')} <br />• {translate('queryTip2')} <br />•{' '}
                {translate('queryTip3')}
              </p>
            </div>
          )}
          {/* 未查询到数据 和未查询到干预数据用同样的ui */}
          {/* {dataSource.length == 0 && initPage == false && (
            <div style={{ background: 'rgba(0, 0, 0, 0.02)', padding: '24px' }}>
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  <>
                    <p
                      style={{
                        fontSize: 16,
                        color: 'rgba(0, 0, 0, 0.88)',
                        fontWeight: 500,
                      }}>
                      {translate('noData')}
                    </p>
                    <p>{translate('queryErrTip')}</p>
                  </>
                }
              />
            </div>
          )} */}
          {/* 未查询到干预数据 */}
          {(dataSource.length == 0 || !summaryData.intervened) && initPage == false && (
            <>
              <div style={{ paddingRight: '24px' }}>
                <p className="timeline-title">{translate('riskOverview')}</p>
              </div>

              <Card
                title={
                  params.orderId ? (
                    <>
                      <span>
                        {translate('common-orderId')}：{summaryData.orderId}
                      </span>
                      <span style={{ marginLeft: '42px' }}>
                        {translate('common-orderType')}：{summaryData.orderTypeLabel}
                      </span>
                    </>
                  ) : null
                }>
                <Descriptions>
                  <>
                    <Descriptions.Item span={3}>
                      <div>
                        <Alert
                          message={
                            <>
                              <span style={{ marginRight: '8px' }}>
                                {translate('summaryNotFoundTip1')}:
                              </span>
                              <span style={{ marginRight: '8px', fontWeight: 600 }}>
                                {translate('summaryNotIntervened')}
                              </span>
                            </>
                          }
                          type="warning"
                          showIcon
                        />
                      </div>
                    </Descriptions.Item>
                    <Descriptions.Item span={3} style={{ paddingLeft: '50px' }}>
                      <div>
                        <p>{translate('queryErrTip')}</p>

                        <p>{translate('queryTip0')}</p>
                        <p>{translate('queryTip3')}</p>
                      </div>
                    </Descriptions.Item>
                  </>
                </Descriptions>
              </Card>
            </>
          )}

          {queryNum.noIntervenedNum >= 1000 && (
            <Alert
              message={translate('queryMoreTip')}
              type="warning"
              showIcon
              style={{
                marginBottom: '20px',
              }}
            />
          )}

          {/* 总览是干预才显示 */}
          {dataSource.length > 0 && initPage == false && summaryData.intervened && (
            <>
              <div style={{ paddingRight: '24px' }}>
                <p className="timeline-title">{translate('riskOverview')}</p>
              </div>

              <Card
                title={
                  params.orderId ? (
                    <>
                      <span>
                        {translate('common-orderId')}：{summaryData.orderId}
                      </span>
                      <span style={{ marginLeft: '42px' }}>
                        {translate('common-orderType')}：{summaryData.orderTypeLabel}
                      </span>
                    </>
                  ) : null
                }>
                <Descriptions>
                  {/* {summaryData.eventDesc.length == 1 && (
                    <>
                      <Descriptions.Item span={3}>
                        <div>
                          <Alert message={translate('summarySingleTip1')} type="info" showIcon />
                        </div>
                      </Descriptions.Item>
                      <Descriptions.Item span={3} style={{ paddingLeft: '50px' }}>
                        <div>
                          {summaryData.category?.map((category) => {
                            return (
                              <Tag color={'blue'} key={category}>
                                {categoryEnum[category]}
                              </Tag>
                            )
                          })}
                          {summaryData.timeRange}
                          <span style={{ paddingLeft: '12px' }}>{summaryData.eventDesc[0]}</span>
                        </div>
                      </Descriptions.Item>
                      <Descriptions.Item span={3}>
                        <div>
                          <Alert message={translate('summarySingleTip2')} type="success" showIcon />
                        </div>
                      </Descriptions.Item>
                      <Descriptions.Item
                        label={translate('handleTip')}
                        span={3}
                        style={{ paddingLeft: '50px' }}>
                        <RskParagraphTip
                          type="summary"
                          dataType="handleTip"
                          data={summaryData.handleTip.filter(Boolean)}></RskParagraphTip>
                      </Descriptions.Item>
                      <Descriptions.Item
                        label={translate('riskRemark')}
                        span={3}
                        style={{ paddingLeft: '50px' }}>
                        <RskParagraphTip
                          type="summary"
                          dataType="riskRemark"
                          data={summaryData.riskRemark
                            .map(({ message }) => message)
                            .filter(Boolean)}></RskParagraphTip>
                      </Descriptions.Item>
                      <Descriptions.Item span={3}>
                        <div>
                          <Alert message={translate('summarySingleTip3')} type="error" showIcon />
                        </div>
                      </Descriptions.Item>
                    </>
                  )} */}

                  {summaryData?.eventDesc?.length > 0 && (
                    <>
                      <Descriptions.Item span={3}>
                        <div>
                          <Alert
                            message={
                              <>
                                <span style={{ marginRight: '8px' }}>
                                  {translate('summaryMultiTip1')}:
                                </span>
                                {summaryData.category?.map((category) => {
                                  return (
                                    <Tag color={'blue'} key={category}>
                                      {categoryEnum[category]}
                                    </Tag>
                                  )
                                })}
                              </>
                            }
                            type="info"
                            showIcon
                          />
                        </div>
                      </Descriptions.Item>
                      <Descriptions.Item span={3} style={{ paddingLeft: '50px' }}>
                        <div>
                          <p>{translate('summaryMultiTip2')}</p>
                          <p>{translate('summarySingleTip2')}</p>
                          <p>{translate('summarySingleTip3')}</p>
                        </div>
                      </Descriptions.Item>
                    </>
                  )}
                  {/* <Descriptions.Item label={translate('rskIntervened')}>
                    <Tag color={summaryData.intervened ? 'blue' : 'default'}>
                      {summaryData.intervened ? translate('common-yes') : translate('common-not')}
                    </Tag>
                  </Descriptions.Item> */}
                  {/* 暂时先注释隐藏 */}
                  {/* <Descriptions.Item label={translate('riskType')}>
                    {summaryData.riskType && (
                      <Space wrap>
                        {summaryData.riskType.map((_, index) => (
                          // eslint-disable-next-line react/no-array-index-key
                          <Tag color="blue">{_}</Tag>
                        ))}
                      </Space>
                    )}
                  </Descriptions.Item> */}
                  {/* <Descriptions.Item label={translate('checkTime')}>
                    {summaryData.receiveTime}
                  </Descriptions.Item>
                  <Descriptions.Item label={translate('contactPerson')} span={3}>
                    <RskParagraphTip
                      type="summary"
                      dataType="contactPerson"
                      data={unionBy(summaryData.contactPerson, 'email')}></RskParagraphTip>
                  </Descriptions.Item> */}
                </Descriptions>
              </Card>
              <div style={{ padding: '24px', paddingBottom: 0, paddingLeft: 0 }}>
                <p className="timeline-title">{translate('relatedRecord')}</p>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginBottom: '20px',
                  }}>
                  <p>
                    {translate('belongType')} ：
                    <Segmented
                      defaultValue="all"
                      options={categoryData}
                      onChange={(value) => {
                        if (viewType === 'table') {
                          setDataSource(allTypeDataTableRef.current[value])

                          setPageState({
                            pageNumber: 1,
                            // pageSize,
                          })
                        } else {
                          console.log(value) // string
                          if (allTypeDataRef.current[value]) {
                            setDataSource(allTypeDataRef.current[value])

                            setPageState({
                              pageNumber: 1,
                              // pageSize,
                            })
                          }
                        }
                      }}
                    />
                  </p>

                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    <div>
                      {translate('viewType')} ：
                      <Radio.Group
                        options={[
                          { label: translate('timeLine'), value: 'timeline' },
                          { label: translate('table'), value: 'table' },
                        ]}
                        onChange={viewTypeChange}
                        value={viewType}
                        optionType="button"
                      />
                    </div>
                    <div style={{ marginLeft: '36px' }}>
                      {translate('other')} ：
                      <Checkbox
                        defaultChecked
                        checked={similarFold}
                        onChange={({ target: { checked } }) => {
                          dataSource.forEach((item) => {
                            item.defautExpanded = !checked
                          })
                          if (viewType === 'table') {
                            allTypeDataRef.current.all.forEach((item) => {
                              item.defautExpanded = !checked
                            })
                          }

                          if (checked) {
                            setExpandedRowKeys([])
                          } else {
                            const eventIds = dataSource.map((item) => item.eventId)
                            setExpandedRowKeys(eventIds)
                          }

                          setSimilarFold(checked)
                          setDataSource(cloneDeep(dataSource))
                        }}>
                        {translate('similarFold')}
                      </Checkbox>
                      <Checkbox
                        defaultChecked
                        checked={onlyIntervene}
                        onChange={({ target: { checked } }) => {
                          setOnlyIntervene(checked)

                          setTimeout(() => {
                            formRef.current.submit()
                          }, 0)
                        }}>
                        {translate('onlyIntervene')}
                      </Checkbox>
                    </div>
                    <div style={{ marginLeft: '36px' }}>
                      {translate('sort')} ：
                      <Select
                        defaultValue={'endTime'}
                        options={[
                          { label: translate('ascendByTime'), value: 'startTime' },
                          { label: translate('descendByTime'), value: 'endTime' },
                        ]}
                        onChange={(value) => {
                          dataSource.reverse()
                          setDataSource([...dataSource])
                        }}></Select>
                    </div>
                  </div>
                </div>
              </div>

              {viewType === 'table' ? (
                <>
                  <Table
                    columns={columns}
                    rowKey="eventId"
                    dataSource={dataSource}
                    expandable={{
                      defaultExpandAllRows: !similarFold,
                      expandedRowKeys,
                      rowExpandable: (record) => record.children?.length > 0,
                      onExpandedRowsChange: (expandedRows) => {
                        setExpandedRowKeys(expandedRows)
                      },
                    }}
                  />
                </>
              ) : (
                <>
                  <Card>
                    <div
                      style={{
                        background: 'rgba(0, 0, 0, 0.02)',
                        marginBottom: '24px',
                        height: '40px',
                        display: 'flex',
                        alignItems: 'center',
                      }}>
                      <div
                        style={{
                          marginLeft: '20px',
                          marginRight: '7px',
                        }}
                        className="circle-item-head circle-head-blue"></div>
                      <Tag color="blue">XXX</Tag>
                      {translate('interventionRecord')}
                      <div
                        style={{
                          marginLeft: '20px',
                          marginRight: '7px',
                        }}
                        className="circle-item-head circle-head-gray"></div>
                      <Tag>XXX</Tag>
                      {translate('uninterventionRecord')}

                      <Tooltip title={translate('uninterventionRecordTip')}>
                        <QuestionCircleOutlined style={{ marginLeft: '10px' }} />
                      </Tooltip>
                    </div>
                    <Timeline
                      // mode={'left'}

                      items={dataSource
                        .slice(
                          (pageState.pageNumber - 1) * pageState.pageSize,
                          pageState.pageNumber * pageState.pageSize
                        )
                        .map((item) => {
                          const { intervened } = item
                          return {
                            color: intervened ? 'blue' : 'gray',
                            // color: 'gray',
                            children: <RskQuerytem itemData={item}></RskQuerytem>,
                          }
                        })}
                    />

                    <Pagination
                      className="timeline-pagination"
                      defaultCurrent={1}
                      total={dataSource?.length}
                      onChange={onChange}
                      showSizeChanger={true}
                      pageSize={pageState.pageSize}
                      current={pageState.pageNumber}
                      onShowSizeChange={(current, size) => {
                        console.log(current, size)
                      }}
                    />
                  </Card>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </>
  )
}
