import React, { useState, useEffect, useRef, useMemo } from 'react'
import { useSelector } from 'react-redux'
import {
  Alert,
  Card,
  Form,
  Input,
  InputNumber,
  Select,
  Row,
  Col,
  DatePicker,
  Button,
  Table,
  message,
} from 'antd'
import { LinkOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { formatValue, canShowFlowActions, isPrdParsing } from '@/views/demand-review/helpers'
import { STATUS } from '@/views/demand-review/constants'
import { save, saveAndSubmit } from '@/services/demand-create-v2'
import {
  mapInteractionType,
  getFieldLabel,
  getFieldOptions,
  shouldRenderSupplements,
  getSupplementList,
  isSupplementVisible,
  getSupplementFormName,
  getSupplementLabel,
  getSupplementOptions,
  getSupplementRules,
  isHiddenExtraField,
  getConditionalFields,
  getBrandEnumList,
  normalizeAgentParseGroups,
  getAgentFieldPrefix,
  buildGroupInitValues,
  collectGroupFields,
  getAgentGroupTitle,
  buildCouponInfosPayload,
  buildPaymentChannelInitValues,
  buildPaymentChannelOverrides,
  resolvePaymentChannelModule,
} from '@/views/demand-create-v2/helpers'
import PaymentChannelSection from '@/views/demand-create-v2/components/PaymentChannelSection'
import { isEnUS } from '@/util'
import { t } from '@/views/demand-review/locale'

function DemandInfoPanel({
  detail = {},
  jobCode,
  onLaunchDateSaved,
  registerExtraFieldsPatch,
  registerDraftSubmit,
}) {
  const { enumMap, enumList } = useSelector(({ enumMap, enumList }) => ({ enumMap, enumList }))
  const [saving, setSaving] = useState(false)
  const [savingFields, setSavingFields] = useState(false)
  const [extraForm] = Form.useForm()
  const jobTypeLabel =
    (enumMap && enumMap.CampaignV2JobType && enumMap.CampaignV2JobType[detail.jobType]) ||
    formatValue(detail.jobType)

  // 品牌 / 外卡 / 新支付通道的显隐与创建页同一套规则（需求类型 + 品牌区域判定）
  const conditionalFields = getConditionalFields(
    detail.jobType,
    detail.brand,
    getBrandEnumList(enumList)
  )
  // 品牌展示后端枚举文案，取不到时回落码值
  const brandLabel =
    (enumMap && enumMap.CampaignV2Brand && enumMap.CampaignV2Brand[detail.brand]) ||
    formatValue(detail.brand)

  // 文档解析字段按 Agent 分组（来源 agentPrdParseResults），与创建页同一套归一化
  const agentGroups = useMemo(() => normalizeAgentParseGroups(detail), [detail])
  const hasParsedFields = agentGroups.some(
    (g) => (g.fields || []).filter((f) => !isHiddenExtraField(f)).length > 0
  )
  // 流程结束/终止后不再允许改动
  const fieldsEditable = canShowFlowActions(detail.status)
  // 草稿态且 PRD 还在解析：字段尚未生成，提示用户等解析完成
  const prdParsing = detail.status === STATUS.DRAFT && isPrdParsing(detail)

  // 支付通道比其他字段更紧：它会同步到第三方平台，一旦进入评审结论之后的环节，
  // 下游已按既有通道信息推进，这里再改会和外部状态对不上。
  // 故只在「需求创建」「需求评审」两个状态可编辑，其余状态只读
  // （注意与 fieldsEditable 区分：那个放行到生产验证，管的是文档解析字段）
  const paymentChannelEditable =
    detail.status === STATUS.DRAFT || detail.status === STATUS.AGENT_REVIEWED

  // 详情里已填写的支付通道模块（两键恰有 0 或 1 个非空壳，都空则为 null）
  const paymentChannelHit = useMemo(() => resolvePaymentChannelModule(detail), [detail])

  // 文档解析字段回填（与创建页一致，各 agent 用自己的表单命名空间）
  useEffect(() => {
    const values = {}
    agentGroups.forEach((g) => Object.assign(values, buildGroupInitValues(g)))
    extraForm.setFieldsValue(values)
  }, [agentGroups])

  // 支付通道回填：复用创建页的 buildPaymentChannelInitValues。
  // 模块嵌套值与「其他」补充框的扁平键分两次下发——后者不在 module 命名空间内（见
  // PaymentChannelSection 顶部的命名规则说明），合并成一次 setFieldsValue 会漏掉它们
  useEffect(() => {
    if (!paymentChannelHit) return
    const { moduleValues, supplementValues } = buildPaymentChannelInitValues(
      paymentChannelHit.module,
      paymentChannelHit.fields,
      paymentChannelHit.raw
    )
    extraForm.setFieldsValue({
      paymentChannelModule: paymentChannelHit.module,
      [paymentChannelHit.module]: moduleValues,
    })
    extraForm.setFieldsValue(supplementValues)
  }, [paymentChannelHit])

  /**
   * 支付通道的提交体片段：表单现值 -> { cardPaymentChannel, thirdPartyPaymentChannel }
   *
   * 未填过支付通道时返回空对象，让 buildSavePayload 里的 ...detail 原样透传——
   * buildPaymentChannelOverrides 在未选模块时会把两键都置 null，对这类需求等于清库。
   * sectionVisible 恒传 true：能走到这里就说明详情里已有通道数据，
   * 不再按创建页那套「需求类型 + 品牌区域 + 是否涉及新通道」重算显隐
   * （评审阶段这些字段只读，重算的结果只会与既有数据打架）
   */
  const buildPaymentChannelPayload = () => {
    // 不可编辑的状态不参与覆盖，让 ...detail 原样透传：
    // collectPaymentChannelValues 会对「其他」这类值做一次序列化往返，
    // 在用户根本改不了的阶段跑这趟，只会凭空多出数据被改写的风险
    if (!paymentChannelHit || !paymentChannelEditable) return {}
    const values = extraForm.getFieldsValue(true)
    return buildPaymentChannelOverrides(
      true,
      paymentChannelHit.module,
      values[paymentChannelHit.module],
      values
    )
  }

  // 保存时取表单里的最新值，按 agent 回写 agentPrdParseResults
  const buildAgentParseResultsPayload = () => {
    const values = extraForm.getFieldsValue(true)
    return agentGroups.map((g) => ({
      ...g.raw,
      parseStatus: g.parseStatus,
      requirementsFormExtraFields: collectGroupFields(g, values),
    }))
  }

  // 保存需求基础字段（launchDate 等）时一并带上最新的解析字段，避免编辑中的内容被覆盖
  //
  // **以 detail 为底展开，不要退回字段白名单**：后端 save / saveAndSubmit 是全量覆盖，
  // 请求体里缺的键会被写成 null。旧实现逐个列举需求字段，漏掉了 cardPaymentChannel /
  // thirdPartyPaymentChannel / reviewUser / review / agentTestCaseResults 五个键，于是
  // 草稿态「提交评审」与评审页改上线日期，都会把创建页填好的支付通道表单清空（线上事故）。
  // 与本页「暂存」（demand-review/index.jsx 的 onSaveDraft）同一口径，后端再加字段也不会漏。
  const buildSavePayload = (overrides) => ({
    ...detail,
    // notifyConfig 是前端为确认角色判定挂上的派生字段，不属于后端需求体，置 undefined 使序列化时丢掉
    notifyConfig: undefined,
    jobCode,
    // 券信息：政府补贴提交保序数组，其他类型恒为 null（与创建页同一口径，见 buildCouponInfosPayload）。
    // 缺了这个键，政府补贴的「提交评审」会被后端以「券信息不可为空」拒绝
    couponInfos: buildCouponInfosPayload(detail.jobType, detail.couponInfos),
    // 解析字段按 agent 回写；扁平的 requirementsFormExtraFields 只做透传
    agentPrdParseResults: buildAgentParseResultsPayload(),
    // 支付通道改为可编辑后，必须用表单现值覆盖 ...detail 带进来的后端旧值，
    // 否则在本页改完支付通道、一保存又被旧值盖回去。
    // 未填过支付通道的需求（paymentChannelHit 为 null）不参与覆盖，沿用 detail 原值——
    // 不能让它下发 { cardPaymentChannel: null, thirdPartyPaymentChannel: null } 把后端数据清掉
    ...buildPaymentChannelPayload(),
    // 后端按 Map 收集动态字段，null 会直接报错，这里透传原值并兜底空数组
    requirementsFormExtraFields: Array.isArray(detail.requirementsFormExtraFields)
      ? detail.requirementsFormExtraFields
      : [],
    solutionDataExtraFields: Array.isArray(detail.solutionDataExtraFields)
      ? detail.solutionDataExtraFields
      : [],
    ...overrides,
  })

  const handleLaunchDateChange = async (date) => {
    if (!date || !jobCode) return
    setSaving(true)
    try {
      const launchDate = date.format('YYYY-MM-DD HH:mm:ss')
      const res = await save(buildSavePayload({ launchDate }))
      if (res && res.code == '0') {
        message.success(t('demandReview.msg.launchDateUpdated'))
        onLaunchDateSaved && onLaunchDateSaved()
      } else {
        message.error(res?.message || t('demandReview.msg.saveFailed'))
      }
    } catch {
      message.error(t('demandReview.msg.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  const handleSaveExtraFields = async () => {
    if (!jobCode) return
    try {
      await extraForm.validateFields()
    } catch {
      return
    }
    setSavingFields(true)
    try {
      const res = await save(buildSavePayload())
      if (res && res.code == '0') {
        message.success(t('demandReview.msg.parsedFieldsSaved'))
        onLaunchDateSaved && onLaunchDateSaved()
      } else {
        message.error(res?.message || t('demandReview.msg.saveFailed'))
      }
    } catch {
      message.error(t('demandReview.msg.saveFailed'))
    } finally {
      setSavingFields(false)
    }
  }

  // 暂存时贡献「文档解析字段」补丁：本面板各阶段常驻，必须始终参与，
  // 否则在评审/测试/验证阶段会被对应面板的 payload 覆盖成后端旧值
  const extraFieldsPatchFnRef = useRef(null)
  extraFieldsPatchFnRef.current = () => ({
    agentPrdParseResults: buildAgentParseResultsPayload(),
    // 支付通道也必须进暂存补丁。页面的「暂存」（demand-review/index.jsx 的 onSaveDraft）
    // 以 detail 为底、只叠各面板上抛的补丁，不走本文件的 buildSavePayload，
    // 漏了这一项就会把刚改好的通道字段又按后端旧值提交回去
    ...buildPaymentChannelPayload(),
  })

  useEffect(() => {
    if (!registerExtraFieldsPatch) return undefined
    registerExtraFieldsPatch(fieldsEditable ? () => extraFieldsPatchFnRef.current() : null)
    return () => registerExtraFieldsPatch(null)
  }, [fieldsEditable])

  // 草稿态「提交评审」：先校验解析字段，再连同当前编辑内容走 saveAndSubmit
  const draftSubmitFnRef = useRef(null)
  draftSubmitFnRef.current = async () => {
    try {
      await extraForm.validateFields()
    } catch {
      return false
    }
    try {
      const res = await saveAndSubmit(buildSavePayload())
      return !!(res && res.code == '0')
    } catch {
      return false
    }
  }

  useEffect(() => {
    if (!registerDraftSubmit) return undefined
    const isDraft = detail.status === STATUS.DRAFT
    registerDraftSubmit(isDraft ? () => draftSubmitFnRef.current() : null)
    return () => registerDraftSubmit(null)
  }, [detail.status])

  // 控件分发：按归一化类型渲染对应控件（父字段与补充字段共用）
  const renderControlByType = (type, options, disabled) => {
    switch (type) {
      case 'select':
        return (
          <Select
            options={options}
            placeholder={t('demandReview.placeholder.select')}
            allowClear
            disabled={disabled}
          />
        )
      case 'multiSelect':
        return (
          <Select
            mode="multiple"
            options={options}
            placeholder={t('demandReview.placeholder.select')}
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
            placeholder={t('demandReview.placeholder.input')}
            disabled={disabled}
          />
        )
      default:
        return <Input placeholder={t('demandReview.placeholder.input')} disabled={disabled} />
    }
  }

  // 联动补充区渲染（Form.Item 受控，与创建页一致，仅一层不递归）
  const renderSupplements = (parentField, prefix, disabled) => {
    if (!shouldRenderSupplements(parentField)) return null
    const parentName = `${prefix}_${parentField.fieldName}`
    return (
      <Form.Item noStyle shouldUpdate={(prev, cur) => prev[parentName] !== cur[parentName]}>
        {({ getFieldValue }) => {
          const parentValue = getFieldValue(parentName)
          // 隐藏清空：对当前不可见的补充字段清空表单值
          const clears = {}
          getSupplementList(parentField).forEach((sup) => {
            const name = getSupplementFormName(prefix, parentField.fieldName, sup.fieldName)
            if (!isSupplementVisible(parentValue, sup) && getFieldValue(name) !== undefined) {
              clears[name] = undefined
            }
          })
          if (Object.keys(clears).length > 0) {
            extraForm.setFieldsValue(clears)
          }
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
              t('demandReview.validate.required', [label])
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

  // 文档解析字段：控件与创建页保持一致，prefix 为所属 agent 的表单命名空间
  const renderExtraField = (field, prefix) => {
    const type = mapInteractionType(field)
    const label = getFieldLabel(field, isEnUS)
    const options = getFieldOptions(field, isEnUS)
    const rules =
      field.required === true
        ? [{ required: true, message: t('demandReview.validate.required', [label]) }]
        : []
    const disabled = !fieldsEditable
    return (
      <>
        <Form.Item name={`${prefix}_${field.fieldName}`} label={label} rules={rules}>
          {renderControlByType(type, options, disabled)}
        </Form.Item>
        {renderSupplements(field, prefix, disabled)}
      </>
    )
  }

  // 单个 Agent 的解析字段区：一张内层卡片，标题为 Agent 名
  const renderAgentGroup = (group) => {
    const prefix = getAgentFieldPrefix(group)
    const visibleFields = (group.fields || []).filter((f) => !isHiddenExtraField(f))
    if (visibleFields.length === 0) return null
    return (
      <Card
        key={group.key}
        type="inner"
        className="mb16"
        title={getAgentGroupTitle(group) || t('demandReview.agent.defaultName')}
      >
        <Row gutter={16}>
          {visibleFields.map((field, idx) => (
            <Col span={12} key={field.fieldName || idx}>
              {renderExtraField(field, prefix)}
            </Col>
          ))}
        </Row>
      </Card>
    )
  }

  // 新增区块标题：沿用「文档解析字段」那一行的 inline style
  const sectionTitleStyle = {
    fontSize: 16,
    color: '#000',
    borderTop: '1px solid #f0f0f0',
    paddingTop: 16,
  }

  // 券信息只读回显（政府补贴需求），空数组不渲染
  const renderCouponInfos = () => {
    const list = Array.isArray(detail.couponInfos) ? detail.couponInfos : []
    if (list.length === 0) return null
    const columns = [
      {
        title: t('demandReview.column.couponId'),
        dataIndex: 'couponId',
        width: '40%',
        render: (v) => formatValue(v),
      },
      {
        title: t('demandReview.column.couponDesc'),
        dataIndex: 'description',
        render: (v) => formatValue(v),
      },
    ]
    return (
      <>
        <div className="mb12" style={sectionTitleStyle}>
          {t('demandReview.section.couponInfos')}
        </div>
        <Table
          className="mb16"
          rowKey={(record, idx) => `${record?.couponId || ''}_${idx}`}
          size="small"
          columns={columns}
          dataSource={list}
          pagination={false}
        />
      </>
    )
  }

  return (
    <Card
      title={t('demandReview.section.demandInfo')}
      className="mb16"
      extra={
        <span style={{ fontSize: 13, color: '#666' }}>
          {t('demandReview.section.demandInfoExtra')}
        </span>
      }
    >
      {/* 解析中时字段还没生成，必填校验挡不住空表单，故在页面上明确提示，
          底部「提交评审」同步禁用（见 demand-review/index.jsx 的 prdParsing） */}
      {prdParsing && (
        <Alert
          type="warning"
          showIcon
          className="mb16"
          message={t('demandReview.msg.prdParsingTip')}
        />
      )}
      <Form layout="vertical">
        <Row gutter={16}>
          {/* 提交人 */}
          <Col span={12}>
            <Form.Item label={t('demandReview.field.submitter')}>
              <Input value={formatValue(detail.submitter)} disabled />
            </Form.Item>
          </Col>
          {/* 所属部门 */}
          <Col span={12}>
            <Form.Item label={t('demandReview.field.department')}>
              <Input value={formatValue(detail.department)} disabled />
            </Form.Item>
          </Col>
          {/* 需求类型 */}
          <Col span={12}>
            <Form.Item label={t('demandReview.field.jobType')}>
              <Input value={jobTypeLabel} disabled />
            </Form.Item>
          </Col>
          {/* 品牌 */}
          {conditionalFields.brand.visible && (
            <Col span={12}>
              <Form.Item label={t('demandReview.field.brand')}>
                <Input value={brandLabel} />
              </Form.Item>
            </Col>
          )}
          {/* 是否涉及外卡 */}
          {conditionalFields.foreignCardRelated.visible && (
            <Col span={12}>
              <Form.Item label={t('demandReview.field.foreignCardRelated')}>
                <Input
                  value={
                    detail.foreignCardRelated
                      ? t('demandReview.label.yes')
                      : t('demandReview.label.no')
                  }
                />
              </Form.Item>
            </Col>
          )}
          {/* 是否涉及新支付通道/支付方式 */}
          {conditionalFields.newPaymentChannelRelated.visible && (
            <Col span={12}>
              <Form.Item label={t('demandReview.field.newPaymentChannelRelated')}>
                <Input
                  value={
                    detail.newPaymentChannelRelated
                      ? t('demandReview.label.yes')
                      : t('demandReview.label.no')
                  }
                />
              </Form.Item>
            </Col>
          )}
          {/* 期望上线时间 - EDITABLE */}
          <Col span={12}>
            <Form.Item
              label={t('demandReview.field.launchDate')}
              extra={t('demandReview.extra.launchDate')}
            >
              <DatePicker
                style={{ width: '100%' }}
                value={detail.launchDate ? dayjs(detail.launchDate) : null}
                onChange={handleLaunchDateChange}
                disabled={saving}
                format="YYYY/MM/DD"
              />
            </Form.Item>
          </Col>
          {/* 需求名称 */}
          <Col span={12}>
            <Form.Item label={t('demandReview.field.name')}>
              <Input value={formatValue(detail.name)} disabled />
            </Form.Item>
          </Col>
          {/* 抄送人 */}
          <Col span={12}>
            <Form.Item label={t('demandReview.field.ccRecipients')}>
              <Input value={formatValue(detail.ccRecipients)} />
            </Form.Item>
          </Col>
          {/* 需求文档 - clickable link */}
          <Col span={12}>
            <Form.Item label={t('demandReview.field.larkDoc')}>
              {detail.larkDocUrl ? (
                <a
                  href={detail.larkDocUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    lineHeight: '32px',
                  }}
                >
                  <LinkOutlined /> {t('demandReview.action.openLarkDoc')}
                </a>
              ) : (
                <Input value="-" disabled />
              )}
            </Form.Item>
          </Col>
          {/* 备注 - 仅“其他”类型显示 */}
          {detail.jobType === 'OTHER' && (
            <Col span={12}>
              <Form.Item label={t('demandReview.field.remark')}>
                <Input.TextArea
                  value={formatValue(detail.remark)}
                  autoSize={{ minRows: 3, maxRows: 6 }}
                />
              </Form.Item>
            </Col>
          )}
        </Row>
      </Form>

      {/* extraForm 的唯一 Form 元素，包住「支付通道」与「文档解析字段」两块。
          一个 form 实例只能挂一个 Form 元素（挂两个 antd 会告警且只连上其中一个），
          而 Form.Item 必须有 Form 上下文才能注册到实例上——原先这个 Form 只裹了解析字段、
          还被 hasParsedFields 条件包着，支付通道区块落在它外面，字段既绑不上也提交不了 */}
      <Form form={extraForm} layout="vertical">
        {/* 支付通道接入（卡支付 / 三方支付，二选一）：直接复用创建页的 PaymentChannelSection，
            字段控件、分段、显隐联动、「其他」补充框与校验规则都是同一份实现，不再维护
            本面板那套只读回显（两处并存必然漂移）。
            模块嵌套值与补充框扁平键都已在上面回填进 extraForm。
            未填过支付通道的需求不渲染该区块；只有需求创建 / 需求评审两个状态可编辑 */}
        {paymentChannelHit && (
          <PaymentChannelSection
            form={extraForm}
            isEnUS={isEnUS}
            visible
            disabled={!paymentChannelEditable}
          />
        )}

        {/* 券信息（只读） */}
        {renderCouponInfos()}

        {/* 文档解析字段（动态，可编辑，按 Agent 分组） */}
        {hasParsedFields && (
          <>
            <div
              className="mb12"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: 16,
                color: '#000',
                borderTop: '1px solid #f0f0f0',
                paddingTop: 16,
              }}
            >
              <span>{t('demandReview.section.parsedFields')}</span>
              {/* {fieldsEditable && (
              <Button
                type="primary"
                size="small"
                loading={savingFields}
                onClick={handleSaveExtraFields}>
                {t('demandReview.action.save')}
              </Button>
            )} */}
            </div>
            {agentGroups.map((group) => renderAgentGroup(group))}
          </>
        )}
      </Form>
    </Card>
  )
}

export default DemandInfoPanel
