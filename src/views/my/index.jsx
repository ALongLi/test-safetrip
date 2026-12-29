import { safeQuery, safeQueryAll } from '@/services/my'
import { PlusOutlined } from '@ant-design/icons'
import { querystring } from '@ctrip/nfes/util'
import { Button, Segmented, Select, Space, Tag, Tooltip } from 'antd'
import ProTable from 'csr!@ant-design/pro-table'
import { useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import './index.ctc.css'
import './index.scss'
import { isEnUS } from '@/util'
import { getStroage, setStroage } from '@/util/localstroage'
import AutomationMarkPanel, {
  AUTOMATION_DIMENSIONS,
  AUTOMATION_VALUES,
  AUTOMATION_VIEWS,
} from './components/AutomationMarkPanel'
import { t } from './locale'

// 审批员权限码：产品(FP28580)、策略(FP54422)、QA(FP54423)、运营(FP59357)，均参与三方确认/审批
const AUTH_ROLE_CODES = ['FP28580', 'FP54422', 'FP54423','FP59357']
// 需求业务人员权限码
const BUSINESS_ROLE_CODE = 'FP28579'
// 营销活动评审：仅该需求类型支持按 activityId / activityName 筛选
const MARKETING_CAMPAIGN_REVIEW = 'MARKETING_CAMPAIGN_REVIEW'

// 流程状态一级分组，码值取自 safeTripJob/getEnum 的 Status。
// 「verfy」是后端枚举的原拼写，照抄，不要改成 verify。
//
// 枚举里还有一个 processing（label 也叫「进行中」），它是后端的聚合码、不是某个阶段，
// 刻意不列进任何分组：二级选项按分组成员过滤，故它不会出现在下拉里；
// 一级「进行中」下发的是下面 7 个具体状态，不是 processing。
// 若后端确认 processing 可直接作为筛选值，这里可简化为 ongoing: ['processing']
const STATUS_GROUPS = {
  ongoing: ['draft', 'review', 'pass', 'dev', 'test', 'verfy', 'offline_followup'],
  done: ['online', 'offline_completed', 'discard'],
}
// 一级分段的「全部」：不按流程状态过滤，作为默认值。
// 想看进行中 / 已完成时再单独切过去
const STATUS_LEVEL_ALL = 'all'
const DEFAULT_STATUS_FILTER = { level: STATUS_LEVEL_ALL, status: [] }

// 智能化标记（筛选 + 汇总）仅对产品与 QA 可见
const AUTOMATION_VISIBLE_ROLE_CODES = ['FP28580', 'FP54423']
// 形态偏好按用户记住，刷新后不回到默认
const AUTOMATION_VIEW_KEY = 'demandList:automationView'

// 面板状态 → 接口的 automationFilter map；都没选则返回 undefined 不带该键
function resolveAutomationFilter(filter) {
  const picked = {}
  AUTOMATION_DIMENSIONS.forEach(({ key }) => {
    const v = filter && filter[key]
    if (v) picked[key] = v
  })
  return Object.keys(picked).length > 0 ? picked : undefined
}

// 流程状态两级筛选：一级分段（进行中 / 已完成），二级多选（不选 = 该组全部状态）。
// 切换一级会清空二级（否则会残留另一组的状态码，查出空列表）。
// value 形如 { level, status: string[] }，由 request 里转成接口的 status 数组
function StatusGroupFilter({ value, onChange, statusOptions = [] }) {
  const current = value && value.level ? value : DEFAULT_STATUS_FILTER
  const groupCodes = STATUS_GROUPS[current.level] || []
  // 「全部」下二级不做过滤，枚举里有什么就列什么（含不属于任何一组的码值）；
  // 选中具体分组时才按该组成员过滤
  const options =
    current.level === STATUS_LEVEL_ALL
      ? statusOptions
      : statusOptions.filter((o) => groupCodes.includes(o.value))
  return (
    // 不用 Space.Compact：它是把相邻控件拼成一体（去掉中间圆角）的容器，
    // 这里分段与下拉是两个独立控件、中间要留空隙，再叠一个 marginLeft 只会互相打架。
    // 改成普通 flex + gap；两个子项都给 minWidth: 0，否则加了「全部」之后分段变宽，
    // 下拉会被挤到溢出列宽、顶到右边「需求编号」的标签上
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', minWidth: 0 }}>
      {/* 两组的口径差异（线下跟进中算进行中、已完成（线下）算已完成）不够自明，挂 tooltip 说明 */}
      <Segmented
        style={{ flex: '0 0 auto' }}
        value={current.level}
        options={[
          {
            value: STATUS_LEVEL_ALL,
            label: (
              <Tooltip title={t('demandList.statusGroup.allTip')}>
                {t('demandList.statusGroup.allLevel')}
              </Tooltip>
            ),
          },
          {
            value: 'ongoing',
            label: (
              <Tooltip title={t('demandList.statusGroup.ongoingTip')}>
                {t('demandList.statusGroup.ongoing')}
              </Tooltip>
            ),
          },
          {
            value: 'done',
            label: (
              <Tooltip title={t('demandList.statusGroup.doneTip')}>
                {t('demandList.statusGroup.done')}
              </Tooltip>
            ),
          },
        ]}
        onChange={(level) => onChange && onChange({ level, status: [] })}
      />
      {/* 二级多选：不选 = 该组全部。maxTagCount 用 responsive，筛选格窄、标签多时不撑破布局 */}
      <Select
        // minWidth 兜住最长的一项「已完成（线下）」：给 0 会被挤成几十像素、
        // 选中值和下拉项全是省略号；给 160 又会在加了「全部」之后撑破列宽
        style={{ flex: '1 1 auto', minWidth: 132 }}
        mode="multiple"
        allowClear
        // 下拉浮层不跟随控件宽度，按内容自适应：控件再窄，列表里的文案也完整可读
        popupMatchSelectWidth={false}
        maxTagCount="responsive"
        placeholder={t('demandList.statusGroup.all')}
        value={Array.isArray(current.status) ? current.status : []}
        options={options.map((o) => ({ value: o.value, label: isEnUS ? o.value : o.label }))}
        onChange={(status) => onChange && onChange({ level: current.level, status })}
      />
    </div>
  )
}

// 两级筛选值 → 接口的 status 数组：二级选了状态就只查选中的，没选就查整个分组。
// 一级为「全部」且二级没选时返回 undefined——不下发 status 键，交给后端返回全量，
// 这比下发「两组码值拼起来」更准：枚举里还有不属于任何一组的码值（如后端新增的、
// 以及 V1 需求用的状态），拼起来反而会把它们过滤掉
function resolveStatusParam(filter) {
  const f = filter && filter.level ? filter : DEFAULT_STATUS_FILTER
  if (Array.isArray(f.status) && f.status.length > 0) return f.status
  if (f.level === STATUS_LEVEL_ALL) return undefined
  return STATUS_GROUPS[f.level] || []
}

function Index(props) {
  const { goto } = props
  const actionRef = useRef()
  const formRef = useRef()
  const queryFilter = querystring('queryFilter', location.href)
  const { enumMap,enumList, userInfo, reviewUser } = useSelector(
    ({ enumList, userInfo, enumMap, reviewUser }) => {
      return { enumList, userInfo, enumMap, reviewUser }
    }
  )
  const getRoleType = () => {
    const permissions = Array.isArray(userInfo?.permissions) ? userInfo.permissions : []
    //审批员角色（产品、策略、QA、运营）
    const authRole = permissions.filter((item) => {
      return AUTH_ROLE_CODES.includes(item?.code)
    })
    //需求业务人员角色
    const businessRole = permissions.filter((item) => {
      return item?.code == BUSINESS_ROLE_CODE
    })
    if (authRole.length > 0 && businessRole.length > 0) {
      //即有审批员角色，又有业务人员角色
      return 'all'
    }
    if (authRole.length > 0) {
      return 'auth'
    }
    if (businessRole.length > 0) {
      return 'business'
    }
  }
  const roleType = getRoleType()
  // 智能化筛选与汇总只给产品 / QA 看。AUTH_ROLE_CODES 把四个审批角色混在一起算 roleType，
  // 这里要单独判这两个权限码
  const canViewAutomation = (Array.isArray(userInfo?.permissions) ? userInfo.permissions : []).some(
    (item) => AUTOMATION_VISIBLE_ROLE_CODES.includes(item?.code)
  )
  // automationStatistics：后端口径是「普通条件下全部 V2 需求的统计，不受分页与
  // automationFilter 影响」，即随其他筛选条件联动，故每次请求回来后整体覆盖
  const [automationStats, setAutomationStats] = useState(null)
  // 筛选值不放进 ProTable 的搜索表单：原型里它是点面板里的数字触发的，
  // 与搜索区的「查询 / 重置」是两套入口，故自持 state 并手动 reload
  const [automationFilter, setAutomationFilter] = useState({})
  const [automationView, setAutomationView] = useState(
    () => getStroage(AUTOMATION_VIEW_KEY) || AUTOMATION_VIEWS.CARD
  )
  // 闭包问题：request 是 ProTable 的回调，直接读 state 会拿到旧值，用 ref 兜最新筛选
  const automationFilterRef = useRef(automationFilter)
  automationFilterRef.current = automationFilter

  const handleAutomationChange = (next) => {
    setAutomationFilter(next)
    automationFilterRef.current = next
    // 必须回到第一页：reload() 保留当前页码，若正停在第 2 页、而筛完只剩 1 页，
    // 请求会带着 pageNo=2 打过去，列表直接空白（分页器又显示「第 1-6 条/总共 6 条」）。
    // reloadAndRest 只做「清选中 + current=1 + reload」，不会动搜索表单的值
    actionRef.current?.reloadAndRest?.()
  }

  const handleAutomationViewChange = (next) => {
    setAutomationView(next)
    setStroage(AUTOMATION_VIEW_KEY, next)
  }
  // 当前搜索表单里选中的需求类型，用于控制营销活动评审专属筛选项的显示
  const [jobTypeFilter, setJobTypeFilter] = useState(undefined)
  const showActivityFilters = jobTypeFilter === MARKETING_CAMPAIGN_REVIEW

  // 需求类型切换：非营销活动评审时清掉活动相关筛选值，避免残留条件带到请求里
  const handleJobTypeChange = (val) => {
    setJobTypeFilter(val)
    if (val !== MARKETING_CAMPAIGN_REVIEW) {
      formRef.current?.setFieldsValue({ activityId: undefined, activityName: undefined })
    }
  }

  const demandEnum = {
    1: t('demandList.filter.myCreated'),
    2: t('demandList.filter.myPending'),
    5: t('demandList.filter.ccToMe'),
  }
  if (['auth', 'all'].includes(roleType)) {
    demandEnum['3'] = t('demandList.filter.pendingMyApproval')
    demandEnum['4'] = t('demandList.filter.myApproved')
  }

  const columns = [
    {
      title: t('demandList.column.demandFilter'),
      dataIndex: 'queryFilter',
      hideInTable: true,
      valueEnum: demandEnum,
      fieldProps: {
        allowClear: true,
      },
      initialValue: queryFilter,
    },
    {
      title: t('demandList.column.status'),
      dataIndex: 'status',
      hideInTable: true,
      // valueEnum: enumMap.Status,
      initialValue: DEFAULT_STATUS_FILTER,
      renderFormItem: () => <StatusGroupFilter statusOptions={enumList.Status || []} />,
    },
    {
      title: t('demandList.column.jobCode'),
      dataIndex: 'jobCode',
    },
    {
      title: t('demandList.column.jobType'),
      dataIndex: 'type',
      // valueEnum: {
      //   ...enumMap.CampaignV2JobType,
      //   ...enumMap.CampaignType,
      // },
      valueType: 'select',
      fieldProps: {
        // CampaignV2JobType 优先，重复 value 以 V2 覆盖旧的 CampaignType
        options: Object.values(
          [...(enumList.CampaignV2JobType || []), ...(enumList.CampaignType || [])].reduce(
            (acc, item) => {
              if (item && item.value != null && !acc[item.value]) acc[item.value] = item
              return acc
            },
            {}
          )
        ),
        fieldNames: { label: isEnUS ? 'value' : 'label', value: 'value' },
        onChange: handleJobTypeChange,
      },
    },

    {
      title: t('demandList.column.submitter'),
      dataIndex: 'submitter',
      width: 100,
    },
    {
      title: t('demandList.column.department'),
      dataIndex: 'department',
    },
    {
      title: t('demandList.column.name'),
      dataIndex: 'name',
      render: (val, record) => {
        if (['online', 'discard'].includes(record.status)) {
          //已结束的仅展示需求名称即可
          return <div className="w200 dib">{val}</div>
        }
        return (
          <>
            <div className="w200 dib">{val}</div>
            <div>
              <Tag color="#f50">{t('demandList.tag.stayDays', [record.daysInCurrentStatus])}</Tag>
            </div>
            <div className="mt5">
              {record.daysToLaunchDate >= 0 ? (
                <Tag color="#2db7f5">
                  {t('demandList.tag.daysToLaunch', [record.daysToLaunchDate])}
                </Tag>
              ) : (
                <Tag color="#2db7f5">
                  {t('demandList.tag.launchOverdue', [-record.daysToLaunchDate])}
                </Tag>
              )}
            </div>
          </>
        )
      },
    },
    {
      // 行级智能化标记，值取自 automationLabels（YES / NO / OTHER）。
      // 可见性与标记面板一致：只给产品 / QA 看
      title: t('demandList.column.automation'),
      dataIndex: 'automationLabels',
      hideInSearch: true,
      hideInTable: !canViewAutomation,
      width: 128,
      render: (_, record) => {
        const labels = record && record.automationLabels
        if (!labels) return '-'
        return (
          <div className="automation-cell">
            {AUTOMATION_DIMENSIONS.map((dim) => {
              const val = labels[dim.key]
              const meta = AUTOMATION_VALUES.find((v) => v.value === val)
              if (!meta) return null
              return (
                <div className="automation-cell-row" key={dim.key}>
                  <span className={`automation-cell-dot automation-cell-dot-${meta.tone}`} />
                  <span className="automation-cell-name">{t(dim.shortKey)}</span>
                  <span className={`automation-cell-val automation-cell-val-${meta.tone}`}>
                    {t(meta.labelKey)}
                  </span>
                </div>
              )
            })}
          </div>
        )
      },
    },
    {
      title: t('demandList.column.createAt'),
      dataIndex: 'createAt',
      valueType: 'dateRange',
      hideInTable: true,
    },
    {
      title: t('demandList.column.createAt'),
      dataIndex: 'createAt',
      hideInSearch: true,
      width: 120,
      // 服务端排序：原本地 sorter 是日期串相减（恒为 NaN），排序从未生效
      sorter: true,
    },
    {
      title: t('demandList.column.launchDate'),
      dataIndex: 'launchDate',
      hideInSearch: true,
      width: 120,
      sorter: true,
    },
    {
      title: t('demandList.column.updateAt'),
      dataIndex: 'updateAt',
      hideInSearch: true,
      width: 120,
      sorter: true,
    },
    {
      title: t('demandList.column.updateUser'),
      dataIndex: 'updateUserId',
      hideInSearch: true,
      width: 100,
      // 列表接口目前只返回更新人 EID；后端补上 updateUserName 后优先展示姓名
      render: (_, record) =>
        record.updateUserName ||
        (record.updateUserId && (reviewUser.map[record.updateUserId] || record.updateUserId)) ||
        '-',
    },
    {
      title: t('demandList.column.status'),
      dataIndex: 'status',
      hideInSearch: true,
      valueType: 'select',
      fieldProps: {
        allowClear: true,
        mode: 'multiple',
        options: enumList.Status,
        fieldNames: { label: isEnUS ? 'value' : 'label', value: 'value' },
      },
    },
    {
      title: t('demandList.column.reviewUser'),
      dataIndex: 'reviewUser',
      valueEnum: reviewUser.map,
      render: (_, record) => {
        return record.reviewUser?.map((item) => {
          return <div key={item}>{reviewUser.map[item] || item}</div>
        })
      },
    },
    {
      title: t('demandList.column.activityId'),
      dataIndex: 'activityId',
      hideInTable: true,
      hideInSearch: !showActivityFilters,
      fieldProps: {
        allowClear: true,
      },
    },
    {
      title: t('demandList.column.activityName'),
      dataIndex: 'activityName',
      hideInTable: true,
      hideInSearch: !showActivityFilters,
      fieldProps: {
        allowClear: true,
      },
    },
    // {
    //   title: t('demandList.column.reviewAt'),
    //   dataIndex: 'reviewAt',
    //   hideInSearch: true,
    //   width: 100,
    //   sorter: (a, b) => a.reviewAt - b.reviewAt,
    // },
    {
      title: t('demandList.column.operation'),
      key: 'option',
      width: 80,
      valueType: 'option',
      render: (_, { jobCode, sourceType, status }) => {
        // 根据 sourceType 区分需求来源：2 为新版需求（V2），其余按 V1 处理
        if (sourceType == 'V2') {
          // V2 新版需求：采用新需求流程的操作
          // TODO: 待新需求操作方案确认后补全（如查看详情、编辑、审批等）
          if (status == 'draft') {
            // 草稿状态说明是暂存，或者解析 prd 中
            return [
              <a
                key="see-v2"
                onClick={() => {
                  goto(`/demand-review?jobCode=${jobCode}`)
                }}>
                {t('demandList.action.view')}
              </a>,
              <a
                key="edit-v2"
                onClick={() => {
                  goto(`/demand-create-v2?jobCode=${jobCode}`)
                }}>
                {t('demandList.action.edit')}
              </a>,
            ]
          } else {
            // 其他状态，跳转到流程流转页面
            return [
              <a
                key="edit-v2"
                onClick={() => {
                  goto(`/demand-review?jobCode=${jobCode}`)
                }}>
                {t('demandList.action.view')}
              </a>,
            ]
          }
        }
        // V1 需求：保持现有操作
        let opt = [
          <a key="look" target="_blank" href={`/review?id=${jobCode}`} rel="noreferrer">
            {t('demandList.action.view')}
          </a>,
       
        ]

        return opt
      },
    },
  ]
  return (
    <div>
      <ProTable
        className="customTable"
        rowKey="demandId"
        actionRef={actionRef}
        formRef={formRef}
        request={async (params, sorter, filter) => {
          console.log('sorter', sorter, filter)
          const relParams = {
            ...params,
            pageNo: params.current,
            createStartTime: params.createAt?.[0],
            createEndTime: params.createAt?.[1],
            status: resolveStatusParam(params.status),
            automationFilter: resolveAutomationFilter(automationFilterRef.current),
          }
          // activityId / activityName 仅对营销活动评审生效，其他类型不带这两个条件
          if (params.type !== MARKETING_CAMPAIGN_REVIEW) {
            delete relParams.activityId
            delete relParams.activityName
          }
          for (let item in sorter) {
            // 取消排序时值为空，不能落进下面的 else 被当成降序
            if (!sorter[item]) continue
            if (sorter[item] == 'ascend') {
              //升序
              relParams['sortFile'] = item
              relParams['desc'] = false
            } else {
              relParams['sortFile'] = item
              relParams['desc'] = true //降序，最新的在最前面
            }
          }

          let respose = {}
          if (['auth', 'all'].includes(roleType)) {
            //有审批员权限，调全量接口
            respose = await safeQueryAll(relParams)
          } else {
            respose = await safeQuery(relParams)
          }
          const { body, code } = respose
          if (code == '0') {
            setAutomationStats(body.automationStatistics || null)
            return {
              data: body.data,
              total: body.totalCount,
              success: true,
            }
          }
        }}
        columns={columns}
        // 智能化标记面板：搜索区与表格之间。统计随其他筛选条件变化、不受自身筛选影响，
        // 故每次请求回来整体覆盖（后端口径见 QueryPage.automationStatistics）
        tableExtraRender={() =>
          canViewAutomation ? (
            <AutomationMarkPanel
              stats={automationStats}
              value={automationFilter}
              onChange={handleAutomationChange}
              view={automationView}
              onViewChange={handleAutomationViewChange}
            />
          ) : null
        }
        toolBarRender={() => [
          <Space key="toolbar-actions">
            {/* <Button type="primary" icon={<PlusOutlined />} onClick={() => goto('/detail?type=add')}>
              创建需求
            </Button> */}
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => goto('/demand-create-v2')}>
              {t('demandList.action.createDemand')}
            </Button>
          </Space>,
        ]}
        // 重置回调必须挂在 ProTable 顶层，不能放进 search：
        // pro-table 先把 search 配置整体展开进表单 props，随后又用自己的 onReset 覆盖同名键
        // （components/Form/FormRender.js），放在 search 里的那个永远不会被调用
        onReset={() => {
          // 同步收起营销活动评审专属筛选项
          setJobTypeFilter(undefined)
          // 智能化标记筛选不在搜索表单里，重置要显式清掉，否则列表仍被它过滤、
          // 面板里的选中块也还亮着。用 ref 而不是只改 state：
          // pro-table 的内部 onReset 先触发表单提交、最后才回调这里，
          // 请求取值时读的是 ref 的当次值
          setAutomationFilter({})
          automationFilterRef.current = {}
        }}
        search={{
          defaultCollapsed: false,
          labelWidth: 120,
          optionRender: (searchConfig, formProps, dom) => [
            ...dom.reverse(),
            // <Button
            //   key="old"
            //   onClick={() => {
            //     goto('/bench/approval-old')
            //   }}>
            //   旧版审批
            // </Button>,
          ],
        }}
        manualRequest={false}
      />
    </div>
  )
}
export default Index
