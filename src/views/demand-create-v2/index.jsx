import React, { useState, useEffect, useMemo } from 'react'
import { useSelector } from 'react-redux'
import {
  Form,
  Input,
  Select,
  DatePicker,
  Button,
  Space,
  message,
  Spin,
  Alert,
  InputNumber,
  Row,
  Col,
  Card,
  Popover,
  Tooltip,
} from 'antd'
import { NotificationOutlined } from '@ant-design/icons'
import {
  resolveParseStatus,
  mapInteractionType,
  getFieldLabel,
  getFieldOptions,
  formatLaunchDate,
  mapAgentReviewStatus,
  shouldRenderSupplements,
  getSupplementList,
  isSupplementVisible,
  getSupplementFormName,
  getSupplementLabel,
  getSupplementOptions,
  getSupplementRules,
  getConditionalFields,
  getBrandEnumList,
  getBrandOptions,
  isHiddenExtraField,
  normalizeAgentParseGroups,
  getAgentParseSummary,
  resolvePaymentChannelModule,
  getAgentFieldPrefix,
  buildGroupInitValues,
  collectGroupFields,
  getAgentGroupTitle,
  mapAgentParseStatus,
  AGENT_PARSE_STATUS,
  AGENT_TASK_TYPE,
  isPaymentChannelSectionVisible,
  buildPaymentChannelOverrides,
  buildPaymentChannelInitValues,
  buildSupplementClears,
  GOVERNMENT_SUBSIDY_JOB_TYPE,
  getJobTypeOptions,
  isLarkDocUrlVisible,
  resolveDefaultName,
  normalizeCouponInfos,
  buildCouponInfosPayload,
} from './helpers'
import {
  PAYMENT_CHANNEL_MODULE,
  CARD_PAYMENT_FIELDS,
  THIRD_PARTY_PAYMENT_FIELDS,
} from './paymentChannelFields'
import PaymentChannelSection from './components/PaymentChannelSection'
import CouponInfoList from './components/CouponInfoList'
import {
  parsePrdFields,
  save,
  saveAndSubmit,
  getDetail,
  queryEmpInfo,
  draftPreview,
  agentSaveAndRetry,
  getAgentConfig,
} from '@/services/demand-create-v2'
import { suggestDemandName } from './mock'
import { t } from './locale'
import { isEnUS } from '@/util'
import { debounce } from 'lodash-es'

import dayjs from 'dayjs'
import { querystring } from '@ctrip/nfes/util'
import './index.ctc.css'
import './index.scss'

function Index({ goto, query, campaignV2JobType }) {
  const { enumMap, enumList, userInfo,reviewUser } = useSelector(({ enumMap, enumList, userInfo ,reviewUser}) => ({ enumMap, enumList, userInfo,reviewUser }))


  const [form] = Form.useForm()
  const [parseStatus, setParseStatus] = useState('idle')
  const [parseMessage, setParseMessage] = useState('')
  // 点击解析后提示：机器人会发起文档阅读权限申请
  const [showDocPermissionTip, setShowDocPermissionTip] = useState(false)
  // 文档解析字段按 Agent 分组（来源 agentPrdParseResults）
  const [agentGroups, setAgentGroups] = useState([])
  // 单个 Agent 重新解析的按钮 loading，key 为分组 key
  const [agentParsing, setAgentParsing] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [jobCode, setJobCode] = useState('')
  const [detailBody, setDetailBody] = useState(null)
  const [ccOptions, setCcOptions] = useState([])
  const [ccSearching, setCcSearching] = useState(false)

  const { marketId } = query || {}

  const jobType = Form.useWatch('jobType', form)

  // 员工信息 -> Select option（value 用账号，label 展示 empCode-账号(姓名)）
  const buildCcOption = (emp) => {
    if (!emp) return null
    const account = emp.account || emp.empAccount || emp.empaccount || ''
    if (!account) return null
    const empCode = emp.empCode || emp.empcode || ''
    const name = emp.displayName || emp.chineseName || emp.empName || emp.name || ''
    const label = `${empCode ? empCode + '-' : ''}${account}${name ? '(' + name + ')' : ''}`
    return { value: account, label, emp }
  }

  const handleCcSearch =
      debounce(
        async (val) => {
          const keyword = (val || '').trim()
          if (!keyword) {
            setCcOptions([])
            return
          }
          setCcSearching(true)
          try {
            const res = await queryEmpInfo(keyword)
            const list =
              res && res.code == '0'
                ? Array.isArray(res.body)
                  ? res.body
                  : res.body
                    ? [res.body]
                    : []
                : []
            const searchOpts = list.map(buildCcOption).filter(Boolean)
            // 保留当前已选项的 option，避免选中标签丢失 label
            const selected = form.getFieldValue('ccRecipients') || []
            setCcOptions((prev) => {
              const map = new Map()
              prev
                .filter((o) => selected.includes(o.value))
                .forEach((o) => map.set(o.value, o))
              searchOpts.forEach((o) => map.set(o.value, o))
              return Array.from(map.values())
            })
          } finally {
            setCcSearching(false)
          }
        },
        500
      )

  // 品牌枚举来自后端（enumList.CampaignV2Brand），value 为码值、region 区分国内/海外
  const brandEnumList = useMemo(() => getBrandEnumList(enumList), [enumList])
  const brandOptions = useMemo(() => getBrandOptions(brandEnumList), [brandEnumList])

  // 需求类型枚举来自后端（enumMap.CampaignV2JobType，兼容旧键 CampaignType）；
  // 枚举缺「政府补贴」码值时由 helpers 前端兜底追加，保证该类型恒可选（需求 6.1）
  // isEnUS 为模块级常量，不入依赖
  const jobTypeOptions = useMemo(() => getJobTypeOptions(enumMap, isEnUS), [enumMap])

  // 品牌联动：需求类型/品牌决定「品牌」「是否涉及外卡」「是否涉及新支付通道」的显隐与必填
  const brand = Form.useWatch('brand', form)
  const conditionalFields = getConditionalFields(jobType, brand, brandEnumList)

  // 「需求链接」显隐（需求 6.2）：同一判定同时用于渲染与 rules
  const larkDocUrlVisible = isLarkDocUrlVisible(jobType)

  // 是否涉及外卡 / 新支付通道：布尔值走「是/否」下拉
  const yesNoOptions = [
    { value: true, label: t('demandCreate.label.yes') },
    { value: false, label: t('demandCreate.label.no') },
  ]

  // 只要后端返回了 Agent 分组就展示解析区（各卡片自带状态提示与「重新解析」）：
  // 解析失败的 Agent 字段为空，按字段数量判显隐会把失败卡片一起藏掉，用户无从重试
  const showParsedFields = agentGroups.length > 0 || parseStatus === 'success' || !!marketId

  useEffect(() => {
    form.setFieldsValue({
      submitter: userInfo.userName,
      department: userInfo.department,
    })
  }, [userInfo])

  // 需求类型/品牌变化时，清空当前不该展示的条件字段，避免隐藏值残留提交
  // 显隐判定必须从 form store 取值：useWatch 的 jobType / brand 是两个独立 state，
  // 详情回填一次性写入 store 后两者可能分帧更新，用 watch 值会出现 jobType 已变、brand 还是 undefined
  // 的中间态，把刚回填的 foreignCardRelated / newPaymentChannelRelated 误清空
  useEffect(() => {
    // 品牌枚举未就绪时判不出区域，跳过清空，避免把回填值误清
    if (brandEnumList.length === 0) return
    const cf = getConditionalFields(
      form.getFieldValue('jobType'),
      form.getFieldValue('brand'),
      brandEnumList
    )
    if (!cf.brand.visible && form.getFieldValue('brand') !== undefined) {
      form.setFieldValue('brand', undefined)
    }
    // 清成 undefined 而非 false：字段重新可见时下拉回到未选态，不会凭空显示「否」
    if (!cf.foreignCardRelated.visible && form.getFieldValue('foreignCardRelated') !== undefined) {
      form.setFieldValue('foreignCardRelated', undefined)
    }
    if (
      !cf.newPaymentChannelRelated.visible &&
      form.getFieldValue('newPaymentChannelRelated') !== undefined
    ) {
      form.setFieldValue('newPaymentChannelRelated', undefined)
    }
  }, [jobType, brand, brandEnumList])

  // 需求类型切到政府补贴且「需求名称」为空时，注入默认名（需求 6.3 / 6.4）
  // resolveDefaultName 仅在名称为空（含纯空白）时才给默认值，详情回填的名称不会被覆盖；
  // 注入后用户仍可自由修改，名称自身的校验规则不变
  useEffect(() => {
    const current = form.getFieldValue('name')
    const next = resolveDefaultName(jobType, current)
    if (next !== current) {
      form.setFieldValue('name', next)
    }
  }, [jobType])

  // 需求类型切出政府补贴时清空券信息（需求 6.6）。CouponInfoList 是条件渲染，
  // 组件卸载后 Antd 默认 preserve 仍保留值，故这里显式清掉，store 里不留残值
  // 判定从 form store 取 jobType 而非 useWatch 的 state：详情回填一次性写入 jobType 与
  // couponInfos，store 里已是政府补贴，不会把刚回填的券信息误清
  useEffect(() => {
    if (form.getFieldValue('jobType') === GOVERNMENT_SUBSIDY_JOB_TYPE) return
    if (form.getFieldValue('couponInfos') !== undefined) {
      form.setFieldValue('couponInfos', undefined)
    }
  }, [jobType])

  // 该需求是否需要解析 PRD（agentConfig 返回的 requirePrdParse）：
  // true 需要解析 / false 直接提交 / null 未判定（含判定失败，回落到解析流程，不因接口抖动跳过解析）
  const [needPrdParse, setNeedPrdParse] = useState(null)
  const [agentChecking, setAgentChecking] = useState(false)
  const foreignCardRelated = Form.useWatch('foreignCardRelated', form)
  const newPaymentChannelRelated = Form.useWatch('newPaymentChannelRelated', form)

  // 支付路由扩展表单区（卡支付通道接入 / 三方支付接入）显隐：
  // 支付需求 + 海外品牌 + 涉及新通道/新支付方式 三条件同时成立才展开（需求 1.1）
  const payChannelVisible = isPaymentChannelSectionVisible(
    jobType,
    brand,
    brandEnumList,
    newPaymentChannelRelated
  )

  // 扩展表单区收起时清空两模块的嵌套值、模块选择与全部补充框，避免隐藏值残留提交（需求 1.2）
  // 与上方条件字段清空 effect 同理：显隐判定必须从 form store 取值而非 useWatch 的 state，
  // 否则详情回填时 jobType / brand / newPaymentChannelRelated 分帧更新的中间态会把刚回填的通道值误清
  useEffect(() => {
    // 品牌枚举未就绪时判不出区域，跳过清空（沿用同一道保护）
    if (brandEnumList.length === 0) return
    const visible = isPaymentChannelSectionVisible(
      form.getFieldValue('jobType'),
      form.getFieldValue('brand'),
      brandEnumList,
      form.getFieldValue('newPaymentChannelRelated')
    )
    if (visible) return
    // 嵌套对象一行清空整块；补充框是顶层扁平键，需按字段表逐个置空
    form.setFieldValue(PAYMENT_CHANNEL_MODULE.CARD, undefined)
    form.setFieldValue(PAYMENT_CHANNEL_MODULE.THIRD_PARTY, undefined)
    form.setFieldValue('paymentChannelModule', undefined)
    form.setFieldsValue(buildSupplementClears(PAYMENT_CHANNEL_MODULE.CARD, CARD_PAYMENT_FIELDS))
    form.setFieldsValue(
      buildSupplementClears(PAYMENT_CHANNEL_MODULE.THIRD_PARTY, THIRD_PARTY_PAYMENT_FIELDS)
    )
  }, [jobType, brand, newPaymentChannelRelated, brandEnumList])

  // 路由字段变化时判定是否接入 Agent：未接入则无需解析飞书文档，底部直接给「提交需求」
  // 判定失败保持 null，回落到原有的解析文档流程，不因为接口抖动把人卡住
  useEffect(() => {
    // 花果山草稿（marketId）自带解析结果、固定走提交评审，不参与 Agent 判定
    // 政府补贴恒走「未接入 Agent」的直接提交分支，无需判定，省掉一次无意义的接口调用（需求 6.5）
    if (!jobType || jobType === 'OTHER' || jobType === GOVERNMENT_SUBSIDY_JOB_TYPE || marketId) {
      setNeedPrdParse(null)
      return
    }
    const cf = getConditionalFields(jobType, brand, brandEnumList)
    const param = { jobType }
    if (cf.brand.visible && brand) {
      param.brand = brand
    }
    if (cf.foreignCardRelated.visible && foreignCardRelated != null) {
      param.foreignCardRelated = foreignCardRelated
    }
    if (cf.newPaymentChannelRelated.visible && newPaymentChannelRelated != null) {
      param.newPaymentChannelRelated = newPaymentChannelRelated
    }
    let stale = false
    setAgentChecking(true)
    getAgentConfig(param)
      .then((res) => {
        if (stale) return
        const flag = res && res.code == '0' && res.body ? res.body.requirePrdParse : undefined
        setNeedPrdParse(typeof flag === 'boolean' ? flag : null)
      })
      .catch(() => {
        if (!stale) setNeedPrdParse(null)
      })
      .finally(() => {
        if (!stale) setAgentChecking(false)
      })
    return () => {
      stale = true
    }
  }, [jobType, brand, foreignCardRelated, newPaymentChannelRelated, brandEnumList, marketId])

  useEffect(() => {
    const jc = querystring('jobCode', location.href)
    if (jc) {
      setJobCode(jc)
      loadDetail(jc)
      return
    }
    if (marketId) {
      loadHuaguo3Draft(marketId)
    }
  }, [])

  const buildSaveRequest = () => {
    const values = form.getFieldsValue(true)
    const cf = getConditionalFields(values.jobType, values.brand, brandEnumList)
    const overrides = {
      jobType: values.jobType,
      name: values.name,
      larkDocUrl: values.larkDocUrl,
      launchDate: formatLaunchDate(values.launchDate),
      ccRecipients: Array.isArray(values.ccRecipients)
        ? values.ccRecipients.filter(Boolean).join(',')
        : values.ccRecipients || '',
      remark: values.jobType === 'OTHER' ? values.remark || '' : '',
      // 品牌 / 外卡 / 新支付通道：按显隐取值，隐藏时回退空值（后端要求字段恒存在）
      brand: cf.brand.visible ? values.brand || null : null,
      // 下拉未选时提交 null（未填），不要落成 false
      foreignCardRelated: cf.foreignCardRelated.visible
        ? (values.foreignCardRelated ?? null)
        : null,
      newPaymentChannelRelated: cf.newPaymentChannelRelated.visible
        ? (values.newPaymentChannelRelated ?? null)
        : null,
      reviewUser:reviewUser.list[values.jobType]?.map((item)=>item.value),
      // 券信息：政府补贴提交保序数组，其他类型恒为 null（需求 7.7 / 7.8）
      couponInfos: buildCouponInfosPayload(values.jobType, values.couponInfos)
    }
    // 解析字段按 agent 回写 agentPrdParseResults；扁平的 requirementsFormExtraFields 随 base 原样透传
    if (agentGroups.length > 0) {
      overrides.agentPrdParseResults = agentGroups.map((g) => ({
        ...g.raw,
        parseStatus: g.parseStatus,
        requirementsFormExtraFields: collectGroupFields(g, values),
      }))
    }
    // 支付路由扩展表单：cardPaymentChannel / thirdPartyPaymentChannel 恰有 0 或 1 个非 null
    // （已选卡支付 → 需求 1.7；已选三方支付 → 需求 1.8；区隐藏或未选模块 → 两键均为 null，需求 1.9）
    // values 既是模块嵌套值的容器，也是补充框扁平键的容器，故同时传给 moduleValues / supplementValues
    const sectionVisible = isPaymentChannelSectionVisible(
      values.jobType,
      values.brand,
      brandEnumList,
      values.newPaymentChannelRelated
    )
    Object.assign(
      overrides,
      buildPaymentChannelOverrides(
        sectionVisible,
        values.paymentChannelModule,
        values[values.paymentChannelModule],
        values
      )
    )

    const base = (jobCode || marketId) && detailBody ? detailBody : {}
    const req = { ...base, ...overrides }
    if (jobCode) req.jobCode = jobCode
    return req
  }

  // 详情 / 草稿回填支付通道：两键恰有 0 或 1 个非空，非空的那个决定选中模块（需求 1.10 / 1.11）
  // 两者均为空壳时不选模块，扩展表单区保持未选态。
  // 判定与「空壳」口径已抽进 helpers（resolvePaymentChannelModule），评审页共用同一份
  const fillPaymentChannel = (body) => {
    const hit = resolvePaymentChannelModule(body)
    if (!hit) return
    const { moduleValues, supplementValues } = buildPaymentChannelInitValues(
      hit.module,
      hit.fields,
      hit.raw
    )
    form.setFieldsValue({ paymentChannelModule: hit.module, [hit.module]: moduleValues })
    // 补充框是顶层扁平键，不在 module 命名空间内，需单独下发
    form.setFieldsValue(supplementValues)
  }

  // 花果山感知转 v2：根据 marketId 拿到 SaveRequest 预览（不落库）后回填表单
  const loadHuaguo3Draft = async (marketId) => {
    const res = await draftPreview(marketId)
    if (!res || res.code != '0') return
    const body = res.body || {}
    // 兜底：即便后端未回填，也把来源与花果山活动 id 记录到 detailBody，保存时透传
    if (!body.source) body.source = 'huaguo3'
    if (!body.huaguo3MarketId) body.huaguo3MarketId = marketId
    setDetailBody(body)
    const groups = normalizeAgentParseGroups(body)
    setAgentGroups(groups)
    const ccArr = (body.ccRecipients || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    setCcOptions((prev) => {
      const seen = new Set(prev.map((o) => o.value))
      const seeds = ccArr.filter((v) => !seen.has(v)).map((v) => ({ value: v, label: v }))
      return [...prev, ...seeds]
    })
    form.setFieldsValue({
      jobType: body.jobType,
      name: body.name,
      larkDocUrl: body.larkDocUrl,
      launchDate: body.launchDate ? dayjs(body.launchDate) : undefined,
      ccRecipients: ccArr,
      remark: body.remark || '',
      brand: body.brand || undefined,
      // null 表示未填，保持下拉未选态，不要落成「否」
      foreignCardRelated: body.foreignCardRelated == null ? undefined : !!body.foreignCardRelated,
      newPaymentChannelRelated:
        body.newPaymentChannelRelated == null ? undefined : !!body.newPaymentChannelRelated,
      submitter: body.submitter || userInfo.userName,
      department: body.department || userInfo.department,
      // Form.List 的 initialValue 只在首次挂载生效，回填靠 setFieldsValue 覆盖；
      // normalizeCouponInfos 保证长度 ≥ 1（需求 7.3 / 7.9）
      couponInfos: normalizeCouponInfos(body.couponInfos),
    })
    const dynamicValues = {}
    groups.forEach((g) => Object.assign(dynamicValues, buildGroupInitValues(g)))
    form.setFieldsValue(dynamicValues)
    // 基础字段已就位，此时回填通道值，区显隐 effect 重跑时读到的是回填后的值，不会误清
    fillPaymentChannel(body)
    // 花果山预览无 agent 评审信息，保持初始 idle 状态
  }

  const loadDetail = async (jc) => {
    const res = await getDetail(jc)
    if (!res || res.code != '0') return
    const body = res.body || {}
    setDetailBody(body)
    const groups = normalizeAgentParseGroups(body)
    setAgentGroups(groups)
    const ccArr = (body.ccRecipients || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    // 草稿回填：先用账号本身作为 label 兜底，后续搜索命中同一账号会覆盖
    setCcOptions((prev) => {
      const seen = new Set(prev.map((o) => o.value))
      const seeds = ccArr
        .filter((v) => !seen.has(v))
        .map((v) => ({ value: v, label: v }))
      return [...prev, ...seeds]
    })
    form.setFieldsValue({
      jobType: body.jobType,
      name: body.name,
      larkDocUrl: body.larkDocUrl,
      launchDate: body.launchDate ? dayjs(body.launchDate) : undefined,
      ccRecipients: ccArr,
      remark: body.remark || '',
      brand: body.brand || undefined,
      // null 表示未填，保持下拉未选态，不要落成「否」
      foreignCardRelated: body.foreignCardRelated == null ? undefined : !!body.foreignCardRelated,
      newPaymentChannelRelated:
        body.newPaymentChannelRelated == null ? undefined : !!body.newPaymentChannelRelated,
      submitter: body.submitter || userInfo.userName,
      department: body.department || userInfo.department,
      // Form.List 的 initialValue 只在首次挂载生效，回填靠 setFieldsValue 覆盖；
      // normalizeCouponInfos 保证长度 ≥ 1（需求 7.3 / 7.9）
      couponInfos: normalizeCouponInfos(body.couponInfos),
    })
    const dynamicValues = {}
    groups.forEach((g) => Object.assign(dynamicValues, buildGroupInitValues(g)))
    form.setFieldsValue(dynamicValues)
    // 基础字段已就位，此时回填通道值，区显隐 effect 重跑时读到的是回填后的值，不会误清
    fillPaymentChannel(body)
    const { status, message: statusMsg } = mapAgentReviewStatus(body.agentReviewStatus)
    setParseStatus(status)
    setParseMessage(statusMsg)
  }

  // 按交互类型分发控件，父字段与补充字段共用，避免重复
  const renderControlByType = (type, options, disabled) => {
    switch (type) {
      case 'select':
        return (
          <Select
            options={options}
            placeholder={t('demandCreate.placeholder.select')}
            allowClear
            disabled={disabled}
          />
        )
      case 'multiSelect':
        return (
          <Select
            mode="multiple"
            options={options}
            placeholder={t('demandCreate.placeholder.select')}
            allowClear
            disabled={disabled}
          />
        )
      case 'date':
        return <DatePicker style={{ width: '100%' }} disabled={disabled} />
      case 'dateTime':
        return <DatePicker showTime style={{ width: '100%' }} disabled={disabled} />
      case 'number':
        return <InputNumber style={{ width: '100%' }} disabled={disabled} />
      case 'textarea':
        return (
          <Input.TextArea
            rows={3}
            placeholder={t('demandCreate.placeholder.input')}
            disabled={disabled}
          />
        )
      default:
        return <Input placeholder={t('demandCreate.placeholder.input')} disabled={disabled} />
    }
  }

  // 父字段值变化时，清空当前不可见的补充字段，避免隐藏值残留提交（6.1）
  const clearHiddenSupplements = (parentField, prefix) => {
    const parentName = `${prefix}_${parentField.fieldName}`
    const parentValue = form.getFieldValue(parentName)
    getSupplementList(parentField).forEach((sup) => {
      if (!isSupplementVisible(parentValue, sup)) {
        const name = getSupplementFormName(prefix, parentField.fieldName, sup.fieldName)
        form.setFieldValue(name, undefined)
      }
    })
  }

  // 父字段下的联动补充区：仅遍历一层，随父字段值实时重算显隐
  const renderSupplements = (parentField, prefix, disabled) => {
    if (!shouldRenderSupplements(parentField)) return null
    const parentName = `${prefix}_${parentField.fieldName}`
    return (
      <Form.Item noStyle shouldUpdate={(prev, cur) => prev[parentName] !== cur[parentName]}>
        {({ getFieldValue }) => {
          const parentValue = getFieldValue(parentName)
          return getSupplementList(parentField).map((sup) => {
            const visible = isSupplementVisible(parentValue, sup)
            if (!visible) return null
            const name = getSupplementFormName(prefix, parentField.fieldName, sup.fieldName)
            const type = mapInteractionType(sup)
            const label = getSupplementLabel(sup, isEnUS)
            const options = getSupplementOptions(sup, isEnUS)
            const rules = getSupplementRules(
              sup,
              visible,
              t('demandCreate.validate.required', [label])
            )
            return (
              <Form.Item key={name} name={name} label={label} rules={rules}>
                {renderControlByType(type, options, disabled)}
              </Form.Item>
            )
          })
        }}
      </Form.Item>
    )
  }

  const renderDynamicField = (field, prefix, disabled) => {
    const type = mapInteractionType(field)
    const required = field.required === true
    const label = getFieldLabel(field, isEnUS)
    const fieldName = `${prefix}_${field.fieldName}`
    const rules = required
      ? [{ required: true, message: t('demandCreate.validate.required', [label]) }]
      : []
    const options = getFieldOptions(field, isEnUS)

    let control = renderControlByType(type, options, disabled)
    // 含补充区的父字段：值变化时清空隐藏补充项（保留 Form.Item 注入的 onChange）
    if (shouldRenderSupplements(field)) {
      control = React.cloneElement(control, {
        onChange: () => clearHiddenSupplements(field, prefix),
      })
    }
    return (
      <React.Fragment>
        <Form.Item name={fieldName} label={label} rules={rules}>
          {control}
        </Form.Item>
        {renderSupplements(field, prefix, disabled)}
      </React.Fragment>
    )
  }

  // 单个 Agent 重新解析：整份需求详情连 agentCode / taskType 一起交给后端，由后端落库并重试该 Agent
  const handleAgentReparse = async (group) => {
    if (!form.getFieldValue('larkDocUrl')) {
      message.warning(t('demandCreate.validate.larkDocUrlFirst'))
      return
    }
    if (!form.getFieldValue('jobType')) {
      message.warning(t('demandCreate.validate.jobTypeFirst'))
      return
    }
    setShowDocPermissionTip(true)
    setAgentParsing((prev) => ({ ...prev, [group.key]: true }))
    try {
      const res = await agentSaveAndRetry({
        ...buildSaveRequest(),
        agentCode: group.agentCode,
        taskType: AGENT_TASK_TYPE.PRD_PARSE,
      })
      // 失败提示由 request 的 showMsg 统一弹出，这里只处理成功态
      if (res && res.code == '0') {
        // 解析异步执行，结果通过飞书通知；本地先把该 Agent 置为解析中
        setAgentGroups((prev) =>
          prev.map((g) =>
            g.key === group.key ? { ...g, parseStatus: AGENT_PARSE_STATUS.GENERATING } : g
          )
        )
        message.success(t('demandCreate.parse.submitted'))
      }
    } catch (e) {
      message.error(t('demandCreate.parse.requestError'))
    } finally {
      setAgentParsing((prev) => ({ ...prev, [group.key]: false }))
    }
  }

  // 单个 Agent 的解析字段区：一张内层卡片，标题为 Agent 名，右上角为该 Agent 的「重新解析」
  const renderAgentGroup = (group) => {
    const prefix = getAgentFieldPrefix(group)
    const visibleFields = (group.fields || []).filter((f) => !isHiddenExtraField(f))
    const { status: groupStatus, message: groupMsg } = mapAgentParseStatus(group.parseStatus)
    const parsing = groupStatus === 'parsing' || !!agentParsing[group.key]
    const alertType =
      groupStatus === 'failed' ? 'error' : groupStatus === 'parsing' ? 'warning' : 'info'
    return (
      <Card
        key={group.key}
        type="inner"
        className="agent-group-card"
        title={getAgentGroupTitle(group) || t('demandCreate.agent.defaultName')}
        extra={
          // 花果山来源无飞书文档，不提供重新解析
          !marketId && (
            <Button
              type="link"
              loading={parsing}
              disabled={parsing}
              onClick={() => handleAgentReparse(group)}>
              {t('demandCreate.action.reparse')}
            </Button>
          )
        }>
        {groupMsg && (
          <Alert type={alertType} message={groupMsg} showIcon style={{ marginBottom: 12 }} />
        )}
        {visibleFields.length > 0 ? (
          <Row gutter={16}>
            {visibleFields.map((f) => (
              <Col span={12} key={`${prefix}_${f.fieldName}`}>
                {renderDynamicField(f, prefix)}
              </Col>
            ))}
          </Row>
        ) : (
          !groupMsg && (
            <div className="agent-group-empty">{t('demandCreate.agent.emptyFields')}</div>
          )
        )}
      </Card>
    )
  }

  const handleParse = async () => {
    const larkDocUrl = form.getFieldValue('larkDocUrl')
    if (!larkDocUrl) {
      message.warning(t('demandCreate.validate.larkDocUrlFirst'))
      return
    }
    if (!form.getFieldValue('jobType')) {
      message.warning(t('demandCreate.validate.jobTypeFirst'))
      return
    }
    setShowDocPermissionTip(true)
    setParseStatus('parsing')
    setParseMessage('')
    try {
      // 1. 先暂存草稿
      const saveRes = await save(buildSaveRequest())
      if (!saveRes || saveRes.code != '0') {
        setParseStatus('failed')
        setParseMessage((saveRes && saveRes.message) || t('demandCreate.msg.saveDraftFailed'))
        return
      }
      // 2. 暂存成功后触发异步解析（结果通过飞书通知送达）
      const newJobCode = saveRes.body || jobCode
      if (newJobCode) setJobCode(newJobCode)
      const resp = await parsePrdFields({ larkDocUrl, jobId: newJobCode })
      if (resp && (resp.code == '0' || resp.code == '1')) {
        setParseStatus('parsing')
        setParseMessage(t('demandCreate.parse.submitted'))
      } else {
        const result = resolveParseStatus(resp)
        setParseStatus(result.status)
        setParseMessage(result.message)
      }
    } catch (e) {
      setParseStatus('failed')
      setParseMessage(t('demandCreate.parse.requestError'))
    }
  }

  const handleSaveDraft = async () => {
    const jobTypeValue = form.getFieldValue('jobType')
    if (!jobTypeValue) {
      message.warning(t('demandCreate.validate.jobTypeFirst'))
      return
    }
    setSubmitting(true)
    try {
      const res = await save(buildSaveRequest())
      if (res.code == '0') {
        message.success(t('demandCreate.msg.saveDraftSuccess'))
        goto('/my')
      }
    } finally {
      setSubmitting(false)
    }
  }

  // 「提交评审」的放行判定：所有 Agent 的 PRD 解析都成功才可提交。
  // 需求级 agentReviewStatus 为 SUCCESS 时仍可能有单个 Agent 调用失败（分组里是 FAILED + 空字段），
  // 故必须逐个看 parseStatus，不能按分组数量/字段数量判断
  const agentParseSummary = useMemo(() => getAgentParseSummary(agentGroups), [agentGroups])
  // 「其他」/「政府补贴」/ requirePrdParse 为 false / 花果山来源 都不走 PRD 解析，不受该约束
  const prdParseRequired =
    jobType !== 'OTHER' &&
    jobType !== GOVERNMENT_SUBSIDY_JOB_TYPE &&
    needPrdParse !== false &&
    !marketId
  const submitBlocked = prdParseRequired && !agentParseSummary.allSuccess
  const submitBlockedTip = submitBlocked
    ? t('demandCreate.validate.agentParseIncomplete', [agentParseSummary.pendingNames.join('、')])
    : ''

  const handleSaveAndSubmit = async () => {
    // 兜底：按钮已置灰，这里再拦一次，避免分支条件变化后漏判
    if (submitBlocked) {
      message.warning(submitBlockedTip)
      return
    }
    try {
      await form.validateFields()
    } catch (e) {
      return
    }
    setSubmitting(true)
    try {
      const res = await saveAndSubmit(buildSaveRequest())
      if (res.code == '0') {
        message.success(t('demandCreate.msg.submitSuccess'))
        goto('/my')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const renderBtn = () => {
    // 需求类型为「其他」/「政府补贴」，或 agentConfig 返回 requirePrdParse 为 false（无需解析 PRD）：
    // 直接给「暂存草稿 + 提交需求」（需求 6.5）
    if (jobType === 'OTHER' || jobType === GOVERNMENT_SUBSIDY_JOB_TYPE || needPrdParse === false) {
      return [
        <React.Fragment key="other-actions">
          <Button onClick={handleSaveDraft} loading={submitting}>
            {t('demandCreate.action.saveDraft')}
          </Button>
          <Button type="primary" onClick={handleSaveAndSubmit} loading={submitting}>
            {t('demandCreate.action.submitDemand')}
          </Button>
        </React.Fragment>,
      ]
    }
    // 解析成功后，展示「提交评审」，点击调用 saveAndSubmit
    if (parseStatus === 'success' || marketId) {
      return [
        <React.Fragment key="review-actions">
          <Button onClick={handleSaveDraft} loading={submitting}>
            {t('demandCreate.action.saveDraft')}
          </Button>
          {/* 已有 Agent 分组时，重新解析按 Agent 单独触发，底部不再提供整体重新解析 */}
          {!marketId && agentGroups.length === 0 && (
            <Button
              type="primary"
              onClick={handleParse}
              loading={parseStatus === 'parsing'}
              disabled={parseStatus === 'parsing'}>
              {t('demandCreate.action.reparse')}
            </Button>
          )}
          {/* 任一 Agent 解析未成功时置灰 */}
              <Button
                type="primary"
                onClick={handleSaveAndSubmit}
                loading={submitting}
                disabled={submitBlocked}>
                {t('demandCreate.action.submitReview')}
              </Button>
        </React.Fragment>,
      ]
    }
    // 新建 / 草稿 / 解析中 / 失败：暂存 + 解析文档
    return [
      <React.Fragment key="create-actions">
        <Button onClick={handleSaveDraft} loading={submitting}>
          {t('demandCreate.action.saveDraft')}
        </Button>
        <Button
          type="primary"
          onClick={handleParse}
          loading={parseStatus === 'parsing' || agentChecking}
          disabled={parseStatus === 'parsing' || agentChecking}>
          {parseStatus === 'failed'
            ? t('demandCreate.action.reparse')
            : t('demandCreate.action.parseDoc')}
        </Button>
      </React.Fragment>,
    ]
  }
  return (
    <div className="demand-create-v2">
      <Form form={form} layout="vertical">
        <Card
          title={
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              {t('demandCreate.section.demandInfo')}
              <Popover
                placement="rightTop"
                overlayStyle={{ maxWidth: 420 }}
                content={
                  <div style={{ fontSize: 13, lineHeight: 1.7, color: '#333' }}>
                    <div style={{ fontWeight: 600, marginBottom: 8 }}>
                      {t('demandCreate.notice.title')}
                    </div>
                    <div style={{ fontWeight: 600, marginTop: 4 }}>
                      {t('demandCreate.notice.section1Title')}
                    </div>
                    <div>{t('demandCreate.notice.section1Step1')}</div>
                    <div>{t('demandCreate.notice.section1Step2')}</div>
                    <div style={{ color: '#d46b08', marginTop: 6 }}>
                      {t('demandCreate.notice.section1Warning')}
                    </div>
                    <div style={{ fontWeight: 600, marginTop: 10 }}>
                      {t('demandCreate.notice.section2Title')}
                    </div>
                    <div>{t('demandCreate.notice.section2Line1')}</div>
                    <div>{t('demandCreate.notice.section2Line2')}</div>
                    <div>{t('demandCreate.notice.section2Line3')}</div>
                  </div>
                }>
                <NotificationOutlined
                  style={{ color: '#faad14', fontSize: 18, cursor: 'pointer' }}
                />
              </Popover>
            </span>
          }>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label={t('demandCreate.field.submitter')} name="submitter">
                <Input disabled />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label={t('demandCreate.field.department')} name="department">
                <Input disabled />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="jobType"
                label={t('demandCreate.field.jobType')}
                rules={[{ required: true, message: t('demandCreate.validate.jobTypeRequired') }]}>
                <Select
                  placeholder={t('demandCreate.placeholder.jobType')}
                  options={jobTypeOptions}
                />
              </Form.Item>
            </Col>
            {conditionalFields.brand.visible && (
              <Col span={12}>
                <Form.Item
                  name="brand"
                  label={t('demandCreate.field.brand')}
                  rules={
                    conditionalFields.brand.required
                      ? [{ required: true, message: t('demandCreate.validate.brandRequired') }]
                      : []
                  }>
                  <Select
                    allowClear
                    placeholder={t('demandCreate.placeholder.brand')}
                    options={brandOptions}
                  />
                </Form.Item>
              </Col>
            )}
            {conditionalFields.foreignCardRelated.visible && (
              <Col span={12}>
                <Form.Item
                  name="foreignCardRelated"
                  label={t('demandCreate.field.foreignCardRelated')}
                  rules={
                    conditionalFields.foreignCardRelated.required
                      ? [
                          {
                            required: true,
                            message: t('demandCreate.validate.required', [
                              t('demandCreate.field.foreignCardRelated'),
                            ]),
                          },
                        ]
                      : []
                  }>
                  <Select
                    allowClear
                    placeholder={t('demandCreate.placeholder.select')}
                    options={yesNoOptions}
                  />
                </Form.Item>
              </Col>
            )}
            {conditionalFields.newPaymentChannelRelated.visible && (
              <Col span={12}>
                <Form.Item
                  name="newPaymentChannelRelated"
                  label={t('demandCreate.field.newPaymentChannelRelated')}
                  rules={
                    conditionalFields.newPaymentChannelRelated.required
                      ? [
                          {
                            required: true,
                            message: t('demandCreate.validate.required', [
                              t('demandCreate.field.newPaymentChannelRelated'),
                            ]),
                          },
                        ]
                      : []
                  }>
                  <Select
                    allowClear
                    placeholder={t('demandCreate.placeholder.select')}
                    options={yesNoOptions}
                  />
                </Form.Item>
              </Col>
            )}
            {/* 需求链接：政府补贴无飞书文档可解析，整列隐藏且跳过必填（需求 6.2）
                显隐与 rules 同源于 isLarkDocUrlVisible，保证「隐藏 ⇔ 不必填」 */}
            {larkDocUrlVisible && (
              <Col span={12}>
                <Form.Item
                  name="larkDocUrl"
                  label={
                    <span>
                      {t('demandCreate.field.larkDocUrl')}
                      {showDocPermissionTip && (
                        <span style={{ marginLeft: 8, color: '#f5222d' }}>
                          {t('demandCreate.parse.docPermissionTip')}
                        </span>
                      )}
                    </span>
                  }
                  rules={
                    !larkDocUrlVisible || jobType === 'OTHER' || marketId
                      ? []
                      : [{ required: true, message: t('demandCreate.validate.larkDocUrlRequired') }]
                  }>
                  <Input placeholder="https://docs.feishu.cn/..." />
                </Form.Item>
              </Col>
            )}
            <Col span={12}>
              <Form.Item
                name="launchDate"
                label={t('demandCreate.field.launchDate')}
                rules={[{ required: true, message: t('demandCreate.validate.notEmpty') }]}
                extra={t('demandCreate.extra.launchDate')}>
                <DatePicker showTime style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                label={t('demandCreate.field.ccRecipients')}
                name="ccRecipients"
                >
                <Select
                  mode="multiple"
                  showSearch
                  allowClear
                  filterOption={false}
                  placeholder={t('demandCreate.placeholder.ccRecipients')}
                  options={ccOptions}
                  onSearch={handleCcSearch}
                  notFoundContent={ccSearching ? <Spin size="small" /> : null}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="name"
                label={t('demandCreate.field.name')}
                rules={[{ required: true, message: t('demandCreate.validate.nameRequired') }]}
                extra={t('demandCreate.extra.name')}>
                {/* <Space.Compact style={{ width: '100%' }}> */}
                <Input maxLength={64} placeholder={t('demandCreate.placeholder.name')} />
                {/* 一期先不做 */}
                {/* <Button
                    onClick={() => {
                      const name = suggestDemandName({
                        jobTypeLabel: (enumMap.CampaignType || {})[jobType] || '',
                      })
                      form.setFieldValue('name', name)
                    }}>
                    AI 生成
                  </Button> */}
                {/* </Space.Compact> */}
              </Form.Item>
            </Col>
            {/* 券信息分组：仅政府补贴展示（需求 7.1）。组件内部是整行的 Row，
                故用 span={24} 的 Col 占满一行，避免嵌在半宽列里（需求 6.6 的清空见上方 effect） */}
            {jobType === GOVERNMENT_SUBSIDY_JOB_TYPE && (
              <Col span={24}>
                <CouponInfoList />
              </Col>
            )}
            {jobType === 'OTHER' && (
              <Col span={12}>
                <Form.Item
                  name="remark"
                  label={t('demandCreate.field.remark')}
                >
                  <Input.TextArea
                    rows={4}
                    maxLength={500}
                    showCount
                    placeholder={t('demandCreate.placeholder.remark')}
                  />
                </Form.Item>
              </Col>
            )}
          </Row>
        </Card>

        {/* 支付路由扩展表单区：visible 为假时组件内部直接返回 null，这里不再重复判定 */}
        <PaymentChannelSection form={form} isEnUS={isEnUS} visible={payChannelVisible} />

        {showParsedFields && (
          <Card title={t('demandCreate.section.parsedFields')}>
            {agentGroups.map((group) => renderAgentGroup(group))}
          </Card>
        )}

        {parseStatus === 'parsing' && (
          <>
            <Alert
              title="Warning Text"
              description={parseMessage || t('demandCreate.parse.parsingTip')}
              type="warning"
              showIcon
            />
          </>
        )}
        {parseStatus === 'failed' && parseMessage && (
          <Alert type="error" message={parseMessage} showIcon style={{ marginBottom: 16 }} />
        )}
        {parseStatus === 'success' && parseMessage && (
          <Alert type="success" message={parseMessage} showIcon style={{ marginBottom: 16 }} />
        )}

        <div className={'fmDetails_footer'}>
          <div className={'fmDetails_footer_left'}></div>
          <Space>
            {renderBtn()}
            <Button
              onClick={() => {
                goto('/my')
              }}>
              {t('demandCreate.action.backToList')}
            </Button>
          </Space>
        </div>
      </Form>
    </div>
  )
}

export default Index


