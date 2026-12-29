import React, { useEffect, useState, useRef } from 'react'
// 改造点 1：删除 `import { useSelector } from 'react-redux'`——本项目无 redux `common` 分支，
// 站点下拉改走文件内 SITE_OPTIONS（改造点 4）、接入点下拉改走 props.eventPointOptions（改造点 5）
import { MinusCircleOutlined, PlusOutlined, DeleteOutlined } from '@ant-design/icons'
import { Button, Form, Input, Select, Modal, Table, Space, message, Tabs, Tooltip } from 'antd'
// 改造点 6：cloudweb 的 `@/components/CodeEditor` 换成本项目既有的 `@/components/RiskEditor`
import { RiskEditor } from '@/components/RiskEditor'
import { generateUUID, generateNoPrefix } from '@/util/common'
// `decisionConsistencyEnum` 以别名导入，使下方调用处与 cloudweb 保持逐行可比对
import {
  getDecisionConsistencyEnum as decisionConsistencyEnum,
  getStandardAttributes,
  getHiveTable,
  generateSql,
  generateMatchDetailSql,
  relatedSample,
} from '@/services/nse-biz-scene'
// 改造点 8：搬运层原则上不引 demand-review 的 locale（design L1269），这里有意放宽——
// 本文件位于 views/demand-review/components/SubContractTabs 下、与已引 constants 的外壳同目录，
// 并非通用组件；为「抽样执行 / 预览未匹配SQL」等十余条文案再造一套 labels props 注入并不划算
import { t } from '@/views/demand-review/locale'

// 决策结果一致率比对 - 表格枚举
// 改造点 4：站点码值以本文件内部分支实际消费的取值为准（sourceRegion === 'CTRIP' / 'TRIP'，
// 见 loadRowFieldOptions 与「关联字段」列、以及「原接入点底表」列的 setFieldValue），
// 不是 cloudweb 这份常量原有的 SHA / SGP——后者在 cloudweb 里是死代码（站点下拉取的是 redux webSite.list）
// 码值待联调确认：见 @/views/demand-review/constants 的 INTEGRATION_PENDING.IP_01（暂定值与改动面）
const SITE_OPTIONS = [
  { label: '上海（CTRIP）', value: 'CTRIP' },
  { label: '新加坡（TRIP）', value: 'TRIP' },
]
const EXTRACT_TYPE_OPTIONS = [
  { label: '指定路径', value: 'path' },
  { label: '指定数值', value: 'value' },
  { label: '指定枚举', value: 'enum' },
  { label: 'List抽取', value: 'list' },
]
const COMPARE_TABLE_OPTIONS = [
  { label: '新引擎结果表', value: 'nse' },
  { label: '旧引擎结果表', value: 'old' },
  { label: '自定义离线表', value: 'offline' },
]
const ORIGINAL_CP_OPTIONS = [
  { label: '新引擎结果表', value: 'nse' },
  { label: '旧引擎结果表', value: 'old' },
]
const SPECIFIED_FIELD_TYPE_OPTIONS = {
  nse: [
    { label: 'final_result', value: 'final_result' },
    { label: 'final_result_by_scene', value: 'final_result_by_scene' },
  ],
  old: [
    { label: 'finalresult', value: 'finalresult' },
    { label: 'finalresultgroupbyscene', value: 'finalresultgroupbyscene' },
    { label: 'finalresultbygroup', value: 'finalresultbygroup' },
  ],
}

/**
 * 改造点 9：SQL 预览类型——一致率 SQL（原有）与未匹配明细 SQL（本次补齐）
 * 两者共用同一个 Modal，只换标题、生成接口与写回的行内字段名
 */
const SQL_PREVIEW_TYPE = { MATCH: 'match', UNMATCHED: 'unmatched' }
const SQL_PREVIEW_META = {
  [SQL_PREVIEW_TYPE.MATCH]: {
    titleKey: 'demandReview.label.sqlPreview',
    generateApi: generateSql,
    fields: {
      diffSql: 'diffSql',
      sourceTableSql: 'sourceTableSql',
      targetTableSql: 'targetTableSql',
    },
  },
  [SQL_PREVIEW_TYPE.UNMATCHED]: {
    titleKey: 'demandReview.label.unmatchedSqlPreview',
    generateApi: generateMatchDetailSql,
    fields: {
      diffSql: 'unmatchedDiffSql',
      sourceTableSql: 'unmatchedSourceTableSql',
      targetTableSql: 'unmatchedTargetTableSql',
    },
  },
}

/**
 * 抽样执行的前端看门狗超时（毫秒）
 * 本仓 request（src/config/request.js）在底层 fetch 拒绝时只弹 notification，
 * 既不 resolve 也不 reject —— promise 永不 settle。cloudweb 基于 axios、拒绝会抛到调用处，
 * 照搬它的 try / catch / finally 在本仓会被整体架空：loading 永久卡在该行、超时文案不可达。
 * 故这里不依赖 catch / finally，用看门狗保证一定有结果；阈值取略大于 request 默认超时（200s）
 */
const SAMPLE_WATCHDOG_MS = 210 * 1000
/** 看门狗结果哨兵：区分「底层 promise 迟迟不 settle」与「promise 直接拒绝」 */
const SAMPLE_WATCHDOG_TIMEOUT = { __sampleWatchdog: 'timeout' }
const SAMPLE_REQUEST_REJECTED = { __sampleWatchdog: 'rejected' }

/** 抽样结果的事件 ID 列（恒排首列、列头单独取文案） */
function isSampleEventIdColumn(col) {
  return String(col || '').toLowerCase() === 'eventid'
}

function getSampleColumnTitle(col) {
  return isSampleEventIdColumn(col)
    ? t('demandReview.label.sampleEventId')
    : t('demandReview.label.sampleRelatedValue', [col])
}

/**
 * 抽样结果单元格
 * 与 cloudweb 的有意偏离，同步时请勿覆盖：cloudweb 把 eventid 渲染成指向
 * /event-query/detailsView 的链接，本项目没有 event-query 路由，照搬即为 404 死链，
 * 故一律渲染纯文本（与 NewAndOr 改造点 9 删掉 cloudweb 路由死按钮同一处理原则）
 */
function renderSampleCell(col, text) {
  return text == null ? '' : String(text)
}

/** 指定路径：输入框内过长省略，悬停 Tooltip 展示全文 */
function SourcePathInput({ value, onChange, style, ...rest }) {
  const text = value != null && value !== '' ? String(value) : ''
  return (
    <Tooltip
      title={text || undefined}
      placement="topLeft"
      overlayInnerStyle={{
        maxWidth: 560,
        maxHeight: '50vh',
        overflow: 'auto',
        wordBreak: 'break-all',
        whiteSpace: 'pre-wrap',
      }}>
      <Input
        {...rest}
        value={value}
        onChange={onChange}
        placeholder="请输入"
        style={{
          width: 120,
          textOverflow: 'ellipsis',
          overflow: 'hidden',
          whiteSpace: 'nowrap',
          ...style,
        }}
      />
    </Tooltip>
  )
}

function Comparison(props) {
  const { name, mode, form } = props
  // 改造点 2：删除 webSite / eventPointRead 两处 useSelector——改由 SITE_OPTIONS 与 props.eventPointOptions 承担
  const decisionCompareList = Form.useWatch(name, form) || []
  // 改造点 3：cloudweb 的 Form 上有 epNo 字段，本项目的 Form 只装 decisionConsistencyConfigs，
  // epNo 由外壳 ConsistencyConfigTab 以 props 注入（取子契约的 eventPoint）
  const { epNo } = props
  const [enumList, setEnumList] = useState(null)
  const [rowFieldOptionsMap, setRowFieldOptionsMap] = useState({})
  // 「比对字段取值」选 properties 时的标准属性下拉源，按比对接入点缓存：{ [epNo]: options }
  const [propList, setPropList] = useState({})
  const [sqlModalOpen, setSqlModalOpen] = useState(false)
  /** 当前 SQL 预览对应的 decisionConsistencyConfigs 行下标 */
  const [sqlPreviewRowIndex, setSqlPreviewRowIndex] = useState(null)
  const [sqlPreview, setSqlPreview] = useState({
    code: '',
    diffSql: '',
    sourceTableSql: '',
    targetTableSql: '',
  })
  /** 改造点 9：当前 Modal 走哪套元信息（一致率 SQL / 未匹配明细 SQL） */
  const [sqlPreviewType, setSqlPreviewType] = useState(SQL_PREVIEW_TYPE.MATCH)
  const sqlPreviewMeta =
    SQL_PREVIEW_META[sqlPreviewType] || SQL_PREVIEW_META[SQL_PREVIEW_TYPE.MATCH]
  /** 与编辑器同步写入，确定时读取（含未 re-render 前的最新输入） */
  const sqlPreviewDraftRef = useRef(sqlPreview)
  /** 改造点 10：抽样执行（关联字段采样）。单次 POST，无轮询；唯一的定时器是下方的看门狗 */
  const [sampleModalOpen, setSampleModalOpen] = useState(false)
  /** 正在抽样的行下标，null 表示空闲（有行在跑时禁止点其它行） */
  const [sampleLoadingIndex, setSampleLoadingIndex] = useState(null)
  const [sampleResult, setSampleResult] = useState({ columns: [], rows: [], executedSql: '' })
  /** 请求序号：回包时比对，丢弃过期结果（用户可能连点不同行） */
  const sampleReqSeqRef = useRef(0)
  /** 看门狗定时器句柄，卸载时清理 */
  const sampleTimerRef = useRef(null)
  /**
   * 改造点 11（本仓新增，cloudweb 无）：抽样要等约 2 分钟，期间用户切 agent / 切子契约 tab
   * 会让外壳连带本组件卸载，回包时的 setState 会落在已卸载组件上。
   * 沿用外壳 ConsistencyConfigTab 的 alive 标志写法，并顺手清掉未触发的看门狗定时器
   */
  const aliveRef = useRef(true)
  useEffect(
    () => () => {
      aliveRef.current = false
      if (sampleTimerRef.current) {
        clearTimeout(sampleTimerRef.current)
        sampleTimerRef.current = null
      }
    },
    []
  )

  /**
   * 看门狗包装：request 的失败路径不 settle（见上方 SAMPLE_WATCHDOG_MS 注释），
   * 这里保证一定拿到结果——正常回包、直接拒绝、或超时哨兵三者之一
   */
  const withSampleWatchdog = (promise) =>
    new Promise((resolve) => {
      const timer = setTimeout(() => {
        sampleTimerRef.current = null
        resolve(SAMPLE_WATCHDOG_TIMEOUT)
      }, SAMPLE_WATCHDOG_MS)
      sampleTimerRef.current = timer
      const settle = (value) => {
        clearTimeout(timer)
        if (sampleTimerRef.current === timer) sampleTimerRef.current = null
        resolve(value)
      }
      promise.then(
        (res) => settle(res),
        () => settle(SAMPLE_REQUEST_REJECTED)
      )
    })

  const closeSqlModal = () => {
    setSqlModalOpen(false)
    setSqlPreviewRowIndex(null)
    // 不重置会导致下次点「SQL预览」仍按 unmatched 字段读写
    setSqlPreviewType(SQL_PREVIEW_TYPE.MATCH)
  }

  /** 改造点 9：按类型读当前行的三个 SQL 字段并打开 Modal（原逻辑内联在操作列 onClick 里） */
  const openSqlPreviewModal = (index, type = SQL_PREVIEW_TYPE.MATCH) => {
    const meta = SQL_PREVIEW_META[type] || SQL_PREVIEW_META[SQL_PREVIEW_TYPE.MATCH]
    const decisionConsistencyConfig = decisionCompareList[index] || {}
    const nextPreview = {
      code: '0',
      diffSql: decisionConsistencyConfig[meta.fields.diffSql] || '',
      sourceTableSql: decisionConsistencyConfig[meta.fields.sourceTableSql] || '',
      targetTableSql: decisionConsistencyConfig[meta.fields.targetTableSql] || '',
    }
    setSqlPreviewType(type)
    setSqlPreviewRowIndex(index)
    sqlPreviewDraftRef.current = nextPreview
    setSqlPreview(nextPreview)
    setSqlModalOpen(true)
  }

  /** 改造点 10：关联字段采样。并发由请求序号 + sampleLoadingIndex 控制 */
  const handleRelatedSample = async (index) => {
    if (sampleLoadingIndex != null) {
      message.warning(t('demandReview.hint.sampleRunning'))
      return
    }
    const decisionConsistencyConfig = decisionCompareList[index]
    if (!decisionConsistencyConfig) {
      message.warning(t('demandReview.validate.completeRowFirst'))
      return
    }

    const reqSeq = ++sampleReqSeqRef.current
    setSampleLoadingIndex(index)
    message.info(t('demandReview.hint.sampleTakesTwoMinutes'))

    // 改造点 7 继续生效：contractNo / epNo 走 props，不读 form.getFieldsValue()
    // 不用 try / catch / finally：本仓 request 的失败路径不 settle，catch 与 finally 都到不了，
    // 解 loading 与超时 / 失败提示一律挂在看门狗保证可达的这条主路径上
    const res = await withSampleWatchdog(
      relatedSample({
        contractNo: props.contractNo,
        epNo: props.epNo,
        decisionConsistencyConfig,
      })
    )
    // 过期回包 / 组件已卸载：直接丢弃，不 setState（loading 归新请求管）
    if (reqSeq !== sampleReqSeqRef.current || !aliveRef.current) return
    setSampleLoadingIndex(null)

    if (res === SAMPLE_WATCHDOG_TIMEOUT) {
      message.error(t('demandReview.error.sampleTimeout'))
      return
    }
    if (res === SAMPLE_REQUEST_REJECTED) {
      message.error(t('demandReview.error.sampleFailed'))
      return
    }
    if (res?.code === '0' || res?.success) {
      const rows = Array.isArray(res.body?.rows) ? res.body.rows : []
      const rawColumns =
        Array.isArray(res.body?.columns) && res.body.columns.length
          ? res.body.columns
          : Object.keys(rows[0] || {})
      // eventid 恒排首列，其余保持接口返回顺序
      const columns = [
        ...rawColumns.filter((col) => isSampleEventIdColumn(col)),
        ...rawColumns.filter((col) => !isSampleEventIdColumn(col)),
      ]
      setSampleResult({ columns, rows, executedSql: res.body?.executedSql || '' })
      setSampleModalOpen(true)
    } else {
      message.error(res?.message || t('demandReview.error.sampleFailed'))
    }
  }

  const handleSqlModalOk = () => {
    if (sqlPreviewRowIndex == null || !name) {
      closeSqlModal()
      return
    }
    if (mode === 'view') {
      //查看状态，直接关闭
      closeSqlModal()
      return
    }

    // 改造点 9：写回的字段名按当前预览类型取，未匹配 SQL 落在 unmatched* 三个键上。
    // 这三个键没有对应 Form.Item，靠 setFieldValue 写进 Form store，
    // 随外壳 snapshot() → flushLiveSubContractSnapshots() → 提交体透传，无需额外接线
    const draft = sqlPreviewDraftRef.current
    const { fields } = sqlPreviewMeta
    form.setFieldValue([name, sqlPreviewRowIndex, fields.diffSql], draft.diffSql ?? '')
    form.setFieldValue(
      [name, sqlPreviewRowIndex, fields.sourceTableSql],
      draft.sourceTableSql ?? ''
    )
    form.setFieldValue(
      [name, sqlPreviewRowIndex, fields.targetTableSql],
      draft.targetTableSql ?? ''
    )
    message.success(t('demandReview.msg.sqlWrittenToRow'))
    closeSqlModal()
  }

  const setRowFieldOptionsAt = (index, opt) => {
    form.setFieldValue([name, index, 'field_option'], opt)
    setRowFieldOptionsMap((prev) => ({ ...prev, [index]: opt }))
  }

  const clearRowFieldOptionsAt = (index) => {
    form.setFieldValue([name, index, 'field_option'], [])
    setRowFieldOptionsMap((prev) => {
      const next = { ...prev }
      delete next[index]
      return next
    })
  }

  const getRowFieldOptions = (index, row) => rowFieldOptionsMap[index] || row?.field_option || []

  /** 取某接入点下生产启用的标准属性，响应是字符串数组，映射成下拉选项 */
  const getProplist = async (eventPoint) => {
    const res = await getStandardAttributes({ eventPoint })
    return (
      (res && res.code == '0' && Array.isArray(res.body)
        ? res.body.map((item) => ({ label: item, value: item }))
        : []) || []
    )
  }

  const loadRowFieldOptions = async (index, row) => {
    if (!row?.sourceRegion || !enumList) return

    // 该行比对用底表为新引擎时，拉一次该比对接入点的属性列表（按接入点缓存，不重复请求）
    if (row.targetChannel == 'nse' && !propList[row.targetEpNo]) {
      const res = await getProplist(row.targetEpNo)
      setPropList((prev) => ({ ...prev, [row.targetEpNo]: res }))
    }

    if (row.sourceRegion === 'CTRIP' && row.targetChannel === 'nse') {
      setRowFieldOptionsAt(index, enumList.nseSHATable || [])
      return
    }
    if (row.sourceRegion === 'TRIP' && row.targetChannel === 'nse') {
      setRowFieldOptionsAt(index, enumList.nseSGPTable || [])
      return
    }
    if (row.targetChannel === 'offline') {
      if (!row.targetTable) return
      const res = await getHiveTable({
        region: row.sourceRegion,
        source: row.targetChannel,
        tableName: row.targetTable,
      })
      if (res?.code === '0' && Array.isArray(res.body)) {
        setRowFieldOptionsAt(
          index,
          res.body.map((item) => ({ label: item, value: item }))
        )
      } else {
        setRowFieldOptionsAt(index, [])
      }
      return
    }
    if (row.targetChannel === 'old') {
      if (!row.targetEpNo) return
      const res = await getHiveTable({
        eventPoint: row.targetEpNo,
        region: row.sourceRegion,
        source: row.targetChannel,
        tableName: row.targetEpNo,
      })
      if (res?.code === '0' && Array.isArray(res.body)) {
        setRowFieldOptionsAt(
          index,
          res.body.map((item) => ({ label: item, value: item }))
        )
      } else {
        setRowFieldOptionsAt(index, [])
      }
    }
  }

  /** 切换比对用底表：清空比对侧下游字段（源侧、关联字段名不动） */
  const resetAfterTargetChannelChange = (index, row, value) => {
    if (value === row?.targetChannel) return

    form.setFieldValue([name, index, 'targetEpNo'], undefined)
    form.setFieldValue([name, index, 'targetTable'], undefined)
    form.setFieldValue([name, index, 'targetField'], '')
    form.setFieldValue([name, index, 'targetPath'], '')
    clearRowFieldOptionsAt(index)
    form.setFieldValue([name, index, 'diffSql'], '')
    form.setFieldValue([name, index, 'sourceTableSql'], '')
    form.setFieldValue([name, index, 'targetTableSql'], '')
    // 改造点 9：换了底表，旧的未匹配明细 SQL 同样失效，否则会随提交体下发陈旧 SQL
    form.setFieldValue([name, index, 'unmatchedDiffSql'], '')
    form.setFieldValue([name, index, 'unmatchedSourceTableSql'], '')
    form.setFieldValue([name, index, 'unmatchedTargetTableSql'], '')

    const relatedConfigs = row?.relatedConfigs
    if (relatedConfigs?.length) {
      form.setFieldValue(
        [name, index, 'relatedConfigs'],
        relatedConfigs.map((item) => ({
          ...item,
          targetField: '',
          targetValue: '',
        }))
      )
    }

    if (!value) return
    if (value === 'nse') {
      loadRowFieldOptions(index, { ...row, targetChannel: value })
    }
  }

  useEffect(() => {
    if (!epNo) return
    const getEnum = async () => {
      const res = await decisionConsistencyEnum({ epNo })
      if (res.code === '0') {
        const nseSGPTable =
          res.body.nseSGPTable?.map((item) => {
            return {
              label: item,
              value: item,
            }
          }) || []
        const nseSHATable =
          res.body.nseSHATable?.map((item) => {
            return {
              label: item,
              value: item,
            }
          }) || []
        const offlineTable =
          res.body.offlineTable?.map((item) => {
            return {
              label: item,
              value: item,
            }
          }) || []
        const oldTable =
          res.body.oldTable?.map((item) => {
            return {
              label: item,
              value: item,
            }
          }) || []
        setEnumList({ ...res.body, nseSGPTable, nseSHATable, offlineTable, oldTable })
      }
    }

    getEnum()

    // 挂载 / 切接入点时先拉本接入点的标准属性，使已有配置行的 properties 下拉能直接回显
    ;(async () => {
      if (!epNo) return
      const res = await getProplist(epNo)
      setPropList({ [epNo]: res })
    })()
  }, [epNo])

  const fieldOptionDeps = decisionCompareList
    .map(
      (r) =>
        `${r?.targetChannel || ''}:${r?.targetTable || ''}:${r?.targetEpNo || ''}:${
          r?.sourceRegion || ''
        }`
    )
    .join('|')

  useEffect(() => {
    if (enumList == null || decisionCompareList.length === 0) return
    const fillFieldOptions = async () => {
      for (let index = 0; index < decisionCompareList.length; index++) {
        const row = decisionCompareList[index]
        if (!row) continue
        if (Object.prototype.hasOwnProperty.call(rowFieldOptionsMap, index)) continue
        await loadRowFieldOptions(index, row)
      }
    }
    fillFieldOptions()
  }, [fieldOptionDeps, enumList])

  return (
    <>
      <Form.List name={name}>
        {(fields, { add, remove }) => (
          <>
            <Table
              size="small"
              pagination={false}
              rowKey={(_, i) => String(i)}
              scroll={{ x: 2500 }}
              columns={[
                {
                  title: '规则名称',
                  dataIndex: 'ruleName',
                  width: 150,
                  render: (_, __, index) => (
                    <Form.Item
                      name={[index, 'ruleName']}
                      rules={[{ required: true, message: '请输入规则名称' }]}
                      style={{ marginBottom: 0 }}>
                      <Input placeholder="请输入规则名称" style={{ width: 150 }} />
                    </Form.Item>
                  ),
                },
                {
                  title: '原接入点底表',
                  dataIndex: 'sourceChannel',
                  width: 150,
                  render: (_, __, index) => (
                    <Form.Item
                      name={[index, 'sourceChannel']}
                      rules={[{ required: true, message: '请选择原接入点底表' }]}
                      style={{ marginBottom: 0 }}>
                      <Select
                        placeholder="请选择"
                        allowClear
                        style={{ width: 150 }}
                        options={ORIGINAL_CP_OPTIONS}
                        onChange={(value) => {
                          if (!!value) {
                            form.setFieldValue([name, index, 'sourceRegion'], 'CTRIP')
                            form.setFieldValue([name, index, 'targetRegion'], 'CTRIP')
                          } else {
                            form.setFieldValue([name, index, 'sourceRegion'], '')
                            form.setFieldValue([name, index, 'targetRegion'], '')
                          }
                        }}
                      />
                    </Form.Item>
                  ),
                },
                {
                  title: '站点',
                  dataIndex: 'sourceRegion',
                  width: 80,
                  render: (_, __, index) => {
                    const row = decisionCompareList[index] || {}
                    // 改造点 4：站点下拉的 options 原为 redux 的 webSite.list，改为文件内常量 SITE_OPTIONS
                    return (
                      <Form.Item
                        name={[index, 'sourceRegion']}
                        rules={[{ required: true, message: '请选择站点' }]}
                        style={{ marginBottom: 0 }}>
                        <Select
                          placeholder="请选择"
                          allowClear
                          style={{ width: 80 }}
                          disabled={row.sourceChannel === 'old'}
                          options={SITE_OPTIONS}
                          onChange={(value) => {
                            //targetRegion 跟着 sourceRegion 走
                            form.setFieldValue([name, index, 'targetRegion'], value)
                          }}
                        />
                      </Form.Item>
                    )
                  },
                },
                {
                  title: '原始字段抽取方式',
                  dataIndex: 'sourceExtractType',
                  width: 120,
                  render: (_, __, index) => (
                    <Form.Item
                      name={[index, 'sourceExtractType']}
                      rules={[{ required: true, message: '请选择' }]}
                      style={{ marginBottom: 0 }}>
                      <Select
                        placeholder="请选择"
                        allowClear
                        style={{ width: 120 }}
                        options={enumList?.extractTypeEnums || []}
                      />
                    </Form.Item>
                  ),
                },
                {
                  title: '指定路径', //原指定字段
                  dataIndex: 'specifyPath',
                  width: 270,
                  render: (_, __, index) => {
                    const row = decisionCompareList[index] || {}
                    const fieldOptions = SPECIFIED_FIELD_TYPE_OPTIONS[row.sourceChannel] || []
                    return (
                      // <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <Space.Compact style={{ width: '100%' }}>
                        <Form.Item name={[index, 'sourceField']} style={{ marginBottom: 0 }}>
                          <Select
                            placeholder="请选择"
                            allowClear
                            style={{ width: 150 }}
                            options={fieldOptions}
                          />
                        </Form.Item>
                        <Form.Item name={[index, 'sourcePath']} style={{ marginBottom: 0 }}>
                          <SourcePathInput />
                        </Form.Item>
                      </Space.Compact>
                      // </div>
                    )
                  },
                },
                {
                  title: '数值/枚举', //原指定字段
                  dataIndex: 'sourceEnums',
                  width: 180,
                  render: (_, __, index) => {
                    const row = decisionCompareList[index] || {}
                    if (row.sourceExtractType === 'value' || row.sourceExtractType === 'enum') {
                      return (
                        <Form.Item name={[index, 'sourceEnums']} style={{ marginBottom: 0 }}>
                          <Input placeholder="请输入数值/枚举值" style={{ width: 140 }} />
                        </Form.Item>
                      )
                    }
                    return null
                  },
                },
                {
                  title: '比对用底表',
                  dataIndex: 'targetChannel',
                  width: 130,
                  render: (_, __, index) => {
                    const row = decisionCompareList[index] || {}
                    return (
                      <Form.Item
                        name={[index, 'targetChannel']}
                        rules={[{ required: true, message: '请选择' }]}
                        style={{ marginBottom: 0 }}>
                        <Select
                          placeholder="请选择"
                          allowClear
                          style={{ width: 130 }}
                          options={COMPARE_TABLE_OPTIONS}
                          onChange={(value) => {
                            if (!row.sourceRegion) {
                              message.warning('请先选择站点')
                              return
                            }
                            resetAfterTargetChannelChange(index, row, value)
                          }}
                        />
                      </Form.Item>
                    )
                  },
                },
                {
                  title: '表名', //原字段比对接入点
                  dataIndex: 'targetEpNo',
                  width: 180,
                  render: (_, __, index) => {
                    const row = decisionCompareList[index] || {}
                    let options = []
                    let field_name = ''
                    if (row.targetChannel === 'offline') {
                      options = enumList?.offlineTable || []
                      field_name = 'targetTable'

                      // return <Form.Item name={[index, 'targetEpNo']} style={{ marginBottom: 0 }}>
                      //       <Select
                      //     placeholder="请选择"
                      //     allowClear
                      //     style={{ width: 180 }}
                      //     options={enumList.offlineTable}
                      // />
                      // </Form.Item>
                    }
                    if (row.targetChannel === 'nse' || row.targetChannel === 'old') {
                      // 改造点 5：原为 redux 的 eventPointRead.readList.map(...)，
                      // 改由外壳注入已归一化为 [{ label, value }] 的接入点选项
                      options = props.eventPointOptions
                      field_name = 'targetEpNo'
                    }
                    //if (row.targetChannel === 'nse' || row.targetChannel === 'old') {
                    return (
                      <Form.Item
                        name={[index, field_name]}
                        rules={[{ required: true, message: '请选择比对接入点' }]}
                        style={{ marginBottom: 0 }}>
                        <Select
                          placeholder="请选择生产启用接入点"
                          allowClear
                          style={{ width: 180 }}
                          options={options}
                          showSearch
                          onChange={async (value) => {
                            form.setFieldValue([name, index, 'targetField'], '')
                            const currentRow = form.getFieldValue([name, index]) || {}
                            const mergedRow = {
                              ...currentRow,
                              ...(field_name === 'targetTable'
                                ? { targetTable: value }
                                : { targetEpNo: value }),
                            }
                            if (mergedRow.targetChannel === 'nse') {
                              // 新引擎底表：换了比对接入点就拉该接入点的标准属性，
                              // 供 properties 的下拉使用（按接入点缓存，已有的不重复请求）
                              if (!propList[value]) {
                                const resprop = await getProplist(value)
                                setPropList((prev) => ({ ...prev, [value]: resprop }))
                              }
                              return
                            }
                            if (!mergedRow.sourceRegion) {
                              message.error('请先选择站点')
                              return
                            }

                            await loadRowFieldOptions(index, mergedRow)

                            const relatedConfigs = mergedRow.relatedConfigs || []
                            if (relatedConfigs.length) {
                              form.setFieldValue(
                                [name, index, 'relatedConfigs'],
                                relatedConfigs.map((item) => ({
                                  ...item,
                                  sourceField: '',
                                  targetField: '',
                                }))
                              )
                            }
                          }}
                        />
                      </Form.Item>
                    )
                    //}
                    // return (
                    //   <Form.Item
                    //     name={[index, 'offlineTableName']}
                    //     rules={[{ required: true, message: '请选择比对离线表名' }]}
                    //     style={{ marginBottom: 0 }}
                    //   >
                    //     <Select
                    //       placeholder="请选择比对离线表名"
                    //       allowClear
                    //       style={{ width: 180 }}
                    //       options={[{ label: 'table_test_count', value: "table_test_count" }]}
                    //     />
                    //   </Form.Item>
                    // )
                  },
                },
                {
                  title: '比对逻辑',
                  dataIndex: 'compareType',
                  width: 120,
                  render: (_, __, index) => {
                    return (
                      <Form.Item
                        name={[index, 'compareType']}
                        rules={[{ required: true, message: '请选择比对离线表名' }]}
                        style={{ marginBottom: 0 }}>
                        <Select
                          placeholder="请选择比对离线表名"
                          allowClear
                          style={{ width: 120 }}
                          options={enumList?.compareTypeEnums || []}
                          onChange={(value) => {
                            if (value == 'not_in') {
                              form.setFieldValue([name, index, 'targetField'], '')
                              form.setFieldValue([name, index, 'targetPath'], '')
                            }
                          }}
                        />
                      </Form.Item>
                    )
                  },
                },
                {
                  title: '比对字段取值',
                  dataIndex: 'comparisonGetValue',
                  width: 240,
                  render: (_, __, index) => {
                    const row = decisionCompareList[index] || {}
                    const show = row.compareType == 'not_in'
                    if (show) return null

                    //const tableKey = row.compareTableName
                    // const fieldOptions =
                    //   compareFieldOptionsByTable[tableKey] ||
                    //   enumList?.fieldOptionsByTable?.[tableKey] ||
                    //   SPECIFIED_FIELD_TYPE_OPTIONS
                    // const loading = tableKey && compareFieldLoading[tableKey]
                    const fieldOptions = getRowFieldOptions(index, row)
                    return (
                      <Space.Compact style={{ width: '100%' }}>
                        <Form.Item name={[index, 'targetField']} style={{ marginBottom: 0 }}>
                          <Select
                            placeholder={'请先选择站点和比对用底表'}
                            showSearch
                            allowClear
                            style={{ width: 120 }}
                            // disabled={!tableKey}
                            // loading={!!loading}
                            options={fieldOptions}
                            // onDropdownVisibleChange={(open) => {
                            //   if (open && tableKey) loadCompareFieldOptions(tableKey)
                            // }}
                          />
                        </Form.Item>
                        <Form.Item name={[index, 'targetPath']} style={{ marginBottom: 0 }}>
                          {/* 比对字段取值为 properties 时，后面的文本框改为下拉选择
                              「比对接入点下生产启用的标准属性」。
                              与 cloudweb 一致只判 targetField === 'properties'：
                              properties 这个选项本身只在底表为新引擎（targetChannel === 'nse'）
                              时才会出现在字段下拉里，故无需再叠加 targetChannel 条件 */}
                          {row.targetField === 'properties' ? (
                            <Select
                              placeholder="请选择"
                              allowClear
                              showSearch
                              style={{ width: 120 }}
                              options={propList[row.targetEpNo]}
                            />
                          ) : (
                            <Input placeholder="请输入" style={{ width: 120 }} />
                          )}
                        </Form.Item>
                      </Space.Compact>
                    )
                  },
                },
                {
                  title: '枚举字段',
                  dataIndex: 'targetEnums',
                  width: 220,
                  render: (_, __, index) => {
                    const row = decisionCompareList[index] || {}
                    const show = row.compareType === 'not_in_enum' || row.compareType === 'in_enum'
                    if (!show) return null

                    return (
                      <Form.List name={[index, 'targetEnums']}>
                        {(subFields, { add: subAdd, remove: subRemove }) => (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            {subFields.map((subField, subIndex) => (
                              <div
                                key={subField.key}
                                style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                <Form.Item {...subField} style={{ marginBottom: 0, flex: 1 }}>
                                  <Input placeholder="请输入枚举字段" style={{ width: 200 }} />
                                </Form.Item>
                                <Button
                                  type="text"
                                  danger
                                  size="small"
                                  icon={<DeleteOutlined />}
                                  onClick={() => subRemove(subIndex)}
                                  disabled={subFields.length <= 1}
                                />
                              </div>
                            ))}
                            <Button
                              type="dashed"
                              size="small"
                              onClick={() => subAdd()}
                              icon={<PlusOutlined />}></Button>
                          </div>
                        )}
                      </Form.List>
                    )
                  },
                },
                {
                  title: '关联字段',
                  dataIndex: 'relatedConfigs',
                  width: 400,
                  render: (_, __, index) => {
                    const row = decisionCompareList[index] || {}
                    const fieldOptions = getRowFieldOptions(index, row)
                    let sourceFieldOptions = []
                    if (row.sourceChannel == 'old') {
                      sourceFieldOptions = enumList?.oldTable || []
                    }
                    if (row.sourceChannel == 'nse') {
                      if (row.sourceRegion === 'CTRIP') {
                        sourceFieldOptions = enumList?.nseSHATable || []
                      }
                      if (row.sourceRegion === 'TRIP') {
                        sourceFieldOptions = enumList?.nseSGPTable || []
                      }
                    }

                    return (
                      <Form.List name={[index, 'relatedConfigs']}>
                        {(relevanceFields, { add: subAdd, remove: subRemove }) => (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            {relevanceFields.map((subField, subIndex) => (
                              <div
                                key={subField.key}
                                style={{ border: '1px solid #ccc', paddingTop: 10 }}>
                                <Form.Item
                                  style={{ marginBottom: 5, flex: 1 }}
                                  label="关联字段"
                                  labelCol={{ span: 7 }}
                                  wrapperCol={{ span: 17 }}>
                                  <Space.Compact style={{ width: '100%' }}>
                                    <Form.Item
                                      name={[subField.name, 'relatedField']}
                                      style={{ marginBottom: 0 }}>
                                      <Input placeholder="请输入" style={{ width: 270 }} />
                                    </Form.Item>
                                  </Space.Compact>
                                </Form.Item>
                                <Form.Item
                                  style={{ marginBottom: 5, flex: 1 }}
                                  label="源接入点取值"
                                  labelCol={{ span: 7 }}
                                  wrapperCol={{ span: 17 }}>
                                  <Space.Compact style={{ width: '100%' }}>
                                    <Form.Item
                                      name={[subField.name, 'sourceField']}
                                      style={{ marginBottom: 0 }}>
                                      <Select
                                        placeholder="请选择"
                                        allowClear
                                        style={{ width: 170 }}
                                        showSearch
                                        options={sourceFieldOptions}
                                      />
                                    </Form.Item>
                                    {/* 源侧选到 properties 时，后面的框同样改为标准属性下拉。
                                        源侧取的是本接入点（epNo）的属性，不是比对接入点。
                                        row 来自 Form.useWatch(name)，值变化会重渲染，
                                        不需要再套 shouldUpdate */}
                                    <Form.Item
                                      name={[subField.name, 'sourceValue']}
                                      style={{ marginBottom: 0 }}>
                                      {row.relatedConfigs?.[subField.name]?.sourceField ===
                                      'properties' ? (
                                        <Select
                                          placeholder="请选择"
                                          showSearch
                                          allowClear
                                          style={{ width: 100 }}
                                          options={propList[epNo]}
                                        />
                                      ) : (
                                        <Input placeholder="请输入" style={{ width: 100 }} />
                                      )}
                                    </Form.Item>
                                  </Space.Compact>
                                </Form.Item>
                                <Form.Item
                                  style={{ marginBottom: 5, flex: 1 }}
                                  label="比对离线表取值"
                                  labelCol={{ span: 7 }}
                                  wrapperCol={{ span: 17 }}>
                                  <Space.Compact style={{ width: '100%' }}>
                                    <Form.Item
                                      name={[subField.name, 'targetField']}
                                      style={{ marginBottom: 0 }}>
                                      <Select
                                        placeholder="请选择"
                                        allowClear
                                        style={{ width: 170 }}
                                        options={fieldOptions}
                                        showSearch
                                      />
                                    </Form.Item>
                                    {/* 比对侧同理，取比对接入点（targetEpNo）的属性 */}
                                    <Form.Item
                                      name={[subField.name, 'targetValue']}
                                      style={{ marginBottom: 0 }}>
                                      {row.relatedConfigs?.[subField.name]?.targetField ===
                                      'properties' ? (
                                        <Select
                                          placeholder="请选择"
                                          showSearch
                                          allowClear
                                          style={{ width: 100 }}
                                          options={propList[row.targetEpNo]}
                                        />
                                      ) : (
                                        <Input placeholder="请输入" style={{ width: 100 }} />
                                      )}
                                    </Form.Item>
                                  </Space.Compact>
                                </Form.Item>
                                <Button
                                  type="text"
                                  danger
                                  size="small"
                                  icon={<DeleteOutlined />}
                                  onClick={() => subRemove(subIndex)}
                                  disabled={relevanceFields.length <= 1}
                                />
                              </div>
                            ))}
                            {mode === 'view' ? null : (
                              <Button
                                type="dashed"
                                size="small"
                                onClick={() => subAdd()}
                                icon={<PlusOutlined />}></Button>
                            )}
                          </div>
                        )}
                      </Form.List>
                    )
                  },
                },
                {
                  title: '操作',
                  // 改造点 10：四项纵排，最长文案是「预览未匹配SQL」，80 不够
                  width: 100,
                  fixed: 'right',
                  render: (_, __, index) => {
                    // 三个读操作在 view 态同样可见（查看 SQL、跑抽样都不写库，
                    // 写回由 handleSqlModalOk 的 mode === 'view' 分支拦掉）；只有「删除」由 mode 门控。
                    // 外层 <Form disabled> 会让 view 态所有 Button 继承 disabled，
                    // 故这三项显式传 disabled 覆盖（Antd 显式值优先于 ConfigProvider componentDisabled）
                    return (
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'flex-start',
                        }}>
                        <Button
                          key="sqlPreview"
                          type="link"
                          disabled={false}
                          style={{ padding: 0, height: 'auto' }}
                          onClick={() => openSqlPreviewModal(index, SQL_PREVIEW_TYPE.MATCH)}>
                          {t('demandReview.label.sqlPreview')}
                        </Button>
                        <Button
                          key="relatedSample"
                          type="link"
                          style={{ padding: 0, height: 'auto' }}
                          loading={sampleLoadingIndex === index}
                          disabled={sampleLoadingIndex != null && sampleLoadingIndex !== index}
                          onClick={() => handleRelatedSample(index)}>
                          {t('demandReview.action.relatedSample')}
                        </Button>
                        <Button
                          key="unmatchedSqlPreview"
                          type="link"
                          disabled={false}
                          style={{ padding: 0, height: 'auto' }}
                          onClick={() => openSqlPreviewModal(index, SQL_PREVIEW_TYPE.UNMATCHED)}>
                          {t('demandReview.label.unmatchedSqlPreview')}
                        </Button>
                        {mode === 'edit' ? (
                          <Button
                            key="remove"
                            type="link"
                            danger
                            // 抽样进行中禁止删行：sampleLoadingIndex 与结果都按行下标定位，
                            // 删掉前面的行会让后续行下标前移，loading 落到错位的行上、
                            // 回包还会为已删除的行弹结果（请求序号只防连点串台，防不住行集合变化）
                            disabled={sampleLoadingIndex != null}
                            style={{ padding: 0, height: 'auto' }}
                            icon={<DeleteOutlined />}
                            onClick={() => remove(index)}>
                            删除
                          </Button>
                        ) : null}
                      </div>
                    )
                  },
                },
              ]}
              dataSource={fields}
            />
            <Form.Item style={{ marginTop: 8, display: 'flex' }}>
              {mode === 'view' ? null : (
                <Button
                  type="primary"
                  onClick={() =>
                    add({
                      ruleName: `flag${decisionCompareList.length + 1}`,
                      targetEnums: [''],
                      relevanceFields: [{}],
                    })
                  }
                  // block
                  icon={<PlusOutlined />}
                  //style={{ width: 100 }}
                >
                  新增一行
                </Button>
              )}
            </Form.Item>
          </>
        )}
      </Form.List>
      <Modal
        title={t(sqlPreviewMeta.titleKey)}
        open={sqlModalOpen}
        onCancel={closeSqlModal}
        onOk={handleSqlModalOk}
        // Modal footer 在 <Form disabled> 之外，是只读态唯一要单独处理的地方：
        // 查看态「确定」本就只会关窗（handleSqlModalOk 的 mode === 'view' 分支），
        // 故文案改「关闭」并隐藏「取消」
        okText={mode === 'view' ? t('demandReview.action.close') : t('demandReview.action.ok')}
        cancelText={t('demandReview.action.cancel')}
        cancelButtonProps={mode === 'view' ? { style: { display: 'none' } } : undefined}
        width="70%"
        style={{ top: 24 }}
        destroyOnClose
        styles={{ body: { maxHeight: 'calc(100vh - 120px)', overflow: 'auto' } }}>
        {mode === 'edit' ? (
          <Button
            type="primary"
            onClick={async () => {
              // 改造点 7：contractNo / epNo 原取自 form.getFieldsValue() 的 configNo / epNo，
              // 本项目的 Form 不含这两个字段，改由 props 注入（contractNo = 子契约编码）。
              // 原先那行 `const value = form.getFieldsValue()` 随之成为死代码，一并删除
              const decisionConsistencyConfig = decisionCompareList[sqlPreviewRowIndex]
              // 改造点 9：生成接口按当前预览类型取（一致率 → generateSql，
              // 未匹配明细 → generateMatchDetailSql），两者入参同形、响应同形
              const res = await sqlPreviewMeta.generateApi({
                contractNo: props.contractNo,
                epNo: props.epNo,
                decisionConsistencyConfig,
              })
              if (res.code === '0') {
                //使用后端返回的SQL
                const nextPreview = {
                  code: '0',
                  diffSql: res.body?.diffSql || '',
                  sourceTableSql: res.body?.sourceTableSql || '',
                  targetTableSql: res.body?.targetTableSql || '',
                }
                sqlPreviewDraftRef.current = nextPreview
                setSqlPreview(nextPreview)
              } else {
                message.error(res.message)
              }
            }}>
            {t('demandReview.action.generateInitialSql')}
          </Button>
        ) : null}

        <Tabs
          defaultActiveKey="diff"
          items={[
            {
              key: 'diff',
              label: 'Diff SQL',
              children: (
                // 改造点 6：language → options.language、height → style.height、
                // 只读 → options.readOnly；side / showHead / showFooter / showAICompletionButton
                // 在 RiskEditor 上无对应 props，全部删除；listSource={false} 关掉右侧插入列表。
                // onChange 必传——RiskEditor 内部无条件调用 props?.onChange(...)，不传会抛
                <RiskEditor
                  value={sqlPreview.diffSql || ''}
                  style={{ height: 420 }}
                  options={{ language: 'sql', readOnly: mode === 'view' }}
                  listSource={false}
                  onChange={(v) => {
                    sqlPreviewDraftRef.current = {
                      ...sqlPreviewDraftRef.current,
                      diffSql: v,
                    }
                    setSqlPreview((prev) => ({ ...prev, diffSql: v }))
                  }}
                />
              ),
            },
            {
              key: 'source',
              label: '源表 SQL',
              children: (
                // 改造点 6（同上）
                <RiskEditor
                  value={sqlPreview.sourceTableSql || ''}
                  style={{ height: 420 }}
                  options={{ language: 'sql', readOnly: mode === 'view' }}
                  listSource={false}
                  onChange={(v) => {
                    sqlPreviewDraftRef.current = {
                      ...sqlPreviewDraftRef.current,
                      sourceTableSql: v,
                    }
                    setSqlPreview((prev) => ({ ...prev, sourceTableSql: v }))
                  }}
                />
              ),
            },
            {
              key: 'target',
              label: '目标表 SQL',
              children: (
                // 改造点 6（同上）
                <RiskEditor
                  value={sqlPreview.targetTableSql || ''}
                  style={{ height: 420 }}
                  options={{ language: 'sql', readOnly: mode === 'view' }}
                  listSource={false}
                  onChange={(v) => {
                    sqlPreviewDraftRef.current = {
                      ...sqlPreviewDraftRef.current,
                      targetTableSql: v,
                    }
                    setSqlPreview((prev) => ({ ...prev, targetTableSql: v }))
                  }}
                />
              ),
            },
          ]}
        />
      </Modal>
      {/* 改造点 10：抽样执行结果，只读展示、不写回 Form，不进提交体 */}
      <Modal
        title={t('demandReview.label.sampleResult')}
        open={sampleModalOpen}
        onCancel={() => setSampleModalOpen(false)}
        width={720}
        destroyOnClose
        footer={[
          <Button key="close" type="primary" onClick={() => setSampleModalOpen(false)}>
            {t('demandReview.action.close')}
          </Button>,
        ]}>
        <Table
          size="small"
          rowKey={(_, idx) => String(idx)}
          pagination={{ pageSize: 10, hideOnSinglePage: true }}
          locale={{ emptyText: t('demandReview.empty.sampleResult') }}
          columns={(sampleResult.columns.length ? sampleResult.columns : ['eventid', 'rid']).map(
            (col) => ({
              title: getSampleColumnTitle(col),
              dataIndex: col,
              key: col,
              ellipsis: true,
              render: (text) => renderSampleCell(col, text),
            })
          )}
          dataSource={sampleResult.rows}
        />
      </Modal>
    </>
  )
}

export default Comparison
