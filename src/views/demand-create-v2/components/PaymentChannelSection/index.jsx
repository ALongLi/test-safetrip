import React from 'react'
import { Alert, Card, Col, Form, Input, Row, Select, Tag } from 'antd'
import {
  buildSupplementClears,
  clearHiddenPaymentFields,
  getFieldLabel,
  getPaymentFieldOptions,
  getPaymentFieldRules,
  getPaymentSupplementRules,
  getPhaseSections,
  getSupplementFormName,
  isPaymentFieldVisible,
  isPaymentSupplementVisible,
  normalizeUpperCase,
  PAYMENT_OTHER_FIELD_NAME,
} from '@/views/demand-create-v2/helpers'
import OtherInputList from '@/views/demand-create-v2/components/OtherInputList'
import {
  CARD_PAYMENT_FIELDS,
  PAYMENT_CHANNEL_MODULE,
  PHASE_LOCALE_SEG,
  PHASE_META,
  THIRD_PARTY_PAYMENT_FIELDS,
} from '@/views/demand-create-v2/paymentChannelFields'
import { t } from '@/views/demand-create-v2/locale'

/**
 * 支付通道扩展表单区（卡支付通道接入 / 三方支付接入，二选一）
 *
 * 表单命名规则（本区域混用两种命名风格，务必分清）：
 * - **嵌套路径** `name={[module, field.fieldName]}`：结构化后端对象。
 *   `module` 即 `cardPaymentChannel` / `thirdPartyPaymentChannel`，与请求体键名 1:1，
 *   因此 `form.getFieldValue(module)` 直接就是待提交对象的雏形，
 *   切换模块时 `form.setFieldValue(另一模块, undefined)` 一行即清空整块。
 * - **扁平键** `getSupplementFormName(module, fieldName, 'other')`：动态字段与辅助输入。
 *   「其他（请补充说明）」不是后端的键，不能混进通道对象，故放在顶层扁平命名空间
 *   （`cardPaymentChannel_basicAbility__other` 与 `cardPaymentChannel` 是两个不同的顶层 key）。
 *
 * `paymentChannelModule` 同样是本地扁平字段，只用于互斥选择与需求 1.6 的必填校验，不参与提交。
 */

// 模块键 -> 字段表 + 父字段集合。父字段 = 被某字段 visibleWhen 指向的字段，或自身带「其他」补充框的字段；
// 只有这些字段的 onChange 需要重算下游显隐，其余字段改值不影响任何人
const MODULE_CONFIG = [
  { module: PAYMENT_CHANNEL_MODULE.CARD, fields: CARD_PAYMENT_FIELDS },
  { module: PAYMENT_CHANNEL_MODULE.THIRD_PARTY, fields: THIRD_PARTY_PAYMENT_FIELDS },
].reduce((acc, { module, fields }) => {
  const parents = new Set()
  fields.forEach((f) => {
    if (f.visibleWhen && f.visibleWhen.field) parents.add(f.visibleWhen.field)
    if (f.supplementLogic) parents.add(f.fieldName)
  })
  acc[module] = { fields, parents }
  return acc
}, {})

// 字段级 placeholder（findings 第 6 节）。索引用 `${module}.${fieldName}` 而非裸 fieldName：
// `additionalMessage` 在两个模块下同名但文案不同（卡支付举例通道联系人、三方举例上线国家），
// 只按字段名映射会串台。`collectionId` 不进此表——它由 field.upperCase 统一命中，两模块同文案
const FIELD_PLACEHOLDER_KEYS = {
  [`${PAYMENT_CHANNEL_MODULE.CARD}.prepayType`]: 'demandCreate.payChannel.prepayTypePlaceholder',
  [`${PAYMENT_CHANNEL_MODULE.CARD}.acquireName`]: 'demandCreate.payChannel.acquireNamePlaceholder',
  [`${PAYMENT_CHANNEL_MODULE.CARD}.additionalMessage`]:
    'demandCreate.payChannel.cardAdditionalMessagePlaceholder',
  [`${PAYMENT_CHANNEL_MODULE.THIRD_PARTY}.additionalMessage`]:
    'demandCreate.payChannel.thirdPartyAdditionalMessagePlaceholder',
}

// 字段级常驻提示（走 Form.Item 的 extra）。这两条与模块无关，只在卡支付侧存在该字段，按字段名索引即可
const FIELD_EXTRA_KEYS = {
  riskBizBrand: 'demandCreate.payChannel.riskBizBrandTip',
  basicAbility: 'demandCreate.payChannel.basicAbilityTip',
}

/**
 * 接入评估类型二选一的卡片组（自定义受控控件，只服务本文件，不单独成文件）
 *
 * **值必须住在 `Form.Item name="paymentChannelModule"` 之下**（需求 1.8）：未选类型时要阻止提交并提示，
 * 只有值在 Form store 里，`form.validateFields()` 才会在提交链路上自然抛错、错误文案才渲染在卡片下方、
 * 页面既有的「滚动定位到首个错误项」才能命中。若把值放本地 state，就得在提交函数里再手写一次校验与提示，
 * 校验逻辑一分为二。
 *
 * `value` / `onChange` 由 `Form.Item` 自动注入（Antd 对单个子元素做 cloneElement），
 * 故本控件只需实现这两个 prop，外层无需 `Form.useWatch` 额外订阅该字段。
 *
 * @param {string} [value] 当前选中的模块键，由 Form.Item 注入
 * @param {(next: string) => void} [onChange] 写入 Form store，由 Form.Item 注入
 * @param {(next: string) => void} [onAfterChange] 写入 store 之后的副作用（清空另一模块）
 * @param {boolean} [disabled] 只读态
 */
function ModuleCards({ value, onChange, onAfterChange, disabled }) {
  const items = [
    {
      key: PAYMENT_CHANNEL_MODULE.CARD,
      title: t('demandCreate.payChannel.cardModule'),
      desc: t('demandCreate.payChannel.cardModuleDesc'),
    },
    {
      key: PAYMENT_CHANNEL_MODULE.THIRD_PARTY,
      title: t('demandCreate.payChannel.thirdPartyModule'),
      desc: t('demandCreate.payChannel.thirdPartyModuleDesc'),
    },
  ]

  // 先写 store 再跑副作用：副作用里要按新模块清另一侧，顺序反了会清错
  const handleSelect = (next) => {
    if (disabled || next === value) return
    if (onChange) onChange(next)
    if (onAfterChange) onAfterChange(next)
  }

  return (
    <Row gutter={16}>
      {items.map((it) => {
        const selected = value === it.key
        return (
          <Col span={12} key={it.key}>
            <Card
              hoverable={!disabled}
              // 选中态只改边框色与阴影，不动布局，避免两张卡片在选中切换时高度跳动
              style={
                selected ? { borderColor: '#1677ff', boxShadow: '0 0 0 2px #e6f4ff' } : undefined
              }
              onClick={() => handleSelect(it.key)}
              title={it.title}
              extra={
                selected ? (
                  <Tag color="processing">{t('demandCreate.payChannel.selectedBadge')}</Tag>
                ) : null
              }>
              <div className="c999">{it.desc}</div>
            </Card>
          </Col>
        )
      })}
    </Row>
  )
}

function PaymentChannelSection({ form, isEnUS, visible, disabled }) {
  // 显隐必须随表单值实时重算，故用 useWatch 订阅整块模块值（Antd 5 对嵌套对象按 stringify 比较，会触发重渲染）。
  // 两个模块各用**静态**路径订阅：useWatch 不支持动态 namePath，传 module 变量会告警
  const module = Form.useWatch('paymentChannelModule', form)
  const cardValues = Form.useWatch(PAYMENT_CHANNEL_MODULE.CARD, form)
  const thirdPartyValues = Form.useWatch(PAYMENT_CHANNEL_MODULE.THIRD_PARTY, form)

  if (!visible) return null

  const config = MODULE_CONFIG[module]
  const moduleValues =
    (module === PAYMENT_CHANNEL_MODULE.CARD ? cardValues : thirdPartyValues) || {}

  // 切换模块只清**另一侧**：嵌套对象一行清掉，补充框是扁平键需按字段表逐个置空；当前模块的值保持不动。
  // 由 ModuleCards 在调用 Form.Item 注入的 onChange（写 store）之后触发，故这里 next 已是新模块
  const handleModuleChange = (next) => {
    if (!MODULE_CONFIG[next]) return
    const cleared =
      next === PAYMENT_CHANNEL_MODULE.CARD
        ? PAYMENT_CHANNEL_MODULE.THIRD_PARTY
        : PAYMENT_CHANNEL_MODULE.CARD
    form.setFieldValue(cleared, undefined)
    form.setFieldsValue(buildSupplementClears(cleared, MODULE_CONFIG[cleared].fields))
  }

  // 父字段改值后即时清空当前不可见的子字段与补充框（需求 4.3 / 4.5）。
  // 直接写在控件上而非 cloneElement：Form.Item 注入的 onChange 会在写入 store 之后再调用控件自己的
  // onChange，两者不互相覆盖，因此这里读到的已是最新值
  const handleParentChange = () => {
    clearHiddenPaymentFields(form, module, config.fields)
  }

  /**
   * placeholder 取值优先级：字段级指定 > 大写字段（collectionId）> 可搜索下拉 > 控件默认
   *
   * 关于「搜索框 placeholder」：Antd 5 的 `Select` **没有**单独设置搜索输入框 placeholder 的 prop
   * （`searchValue` / `onSearch` 只管搜索值，搜索输入框复用未选态 placeholder 的位置）。
   * 故按任务约定把「搜索名称或英文枚举」直接用在 `placeholder` 上——未选态即提示「可以搜」，
   * 与原型的表意一致。
   */
  const getPlaceholder = (field) => {
    const mapped = FIELD_PLACEHOLDER_KEYS[`${module}.${field.fieldName}`]
    if (mapped) return t(mapped)
    if (field.upperCase) return t('demandCreate.payChannel.collectionIdPlaceholder')
    if (field.showSearch === true) return t('demandCreate.payChannel.searchPlaceholder')
    const type = field.interactionType
    return type === 'select' || type === 'multiSelect'
      ? t('demandCreate.placeholder.select')
      : t('demandCreate.placeholder.input')
  }

  const renderControl = (field, onChange) => {
    const type = field.interactionType
    const placeholder = getPlaceholder(field)
    if (type === 'select' || type === 'multiSelect') {
      return (
        <Select
          mode={type === 'multiSelect' ? 'multiple' : undefined}
          options={getPaymentFieldOptions(field, isEnUS)}
          placeholder={placeholder}
          allowClear
          // 收单国 231 条 / 币种 60 条靠输入模糊匹配筛选（需求 2.3 / 2.4 / 3.2）；
          // label 与 value 同为码值，按 label 过滤即等价于按 value 过滤。
          // 不显式写 virtual：Antd 5 默认开启虚拟滚动，写 false 反而会退化
          showSearch={field.showSearch === true}
          optionFilterProp={field.showSearch === true ? 'label' : undefined}
          disabled={disabled}
          onChange={onChange}
        />
      )
    }
    // collectionId 的大写接管（需求 2.2 / 3.3）：Form.Item 注入的 onChange 先把**原值**写进 store，
    // 紧接着这里用规范化结果覆盖同一路径，用户看到的始终是大写。
    // 副作用：这次「写入后再覆盖」会让 rc-util 的 isEqual 在比较 meta 时报一次
    // 「There may be circular references」（dev-only、warningOnce，生产构建不输出，功能不受影响）。
    // 该告警是 rc-util 对「同一引用在一次遍历里出现两次」的误报，不是本处逻辑的问题。
    // 两件事要能叠加：先大写规范化，再调父字段清理回调（collectionId 不是父字段，onChange 实际为
    // undefined，但不能据此省掉这一步——元数据一旦让它成为父字段，省掉就会漏清下游）
    if (field.upperCase) {
      return (
        <Input
          placeholder={placeholder}
          disabled={disabled}
          onChange={(e) => {
            const next = normalizeUpperCase(e.target.value)
            form.setFieldValue([module, field.fieldName], next)
            if (onChange) onChange(next)
          }}
        />
      )
    }
    return <Input placeholder={placeholder} disabled={disabled} onChange={onChange} />
  }

  const renderField = (field) => {
    // 条件必填字段：visibleWhen 不满足时整项不渲染，连带不参与校验（需求 4.1 / 4.2）
    const fieldVisible = isPaymentFieldVisible(field, moduleValues)
    if (!fieldVisible) return null
    // rawLabel 与 label 必须分开：前者是纯字符串，用于拼校验文案；
    // 后者可能是带「本次更新」Tag 的节点，只能进 Form.Item 的 label，
    // 混用会让必填提示渲染成 [object Object]
    const rawLabel = getFieldLabel(field, isEnUS)
    const label = field.updated ? (
      <span>
        {rawLabel}     
      </span>
    ) : (
      rawLabel
    )
    const rules = getPaymentFieldRules(field, fieldVisible, {
      required: t('demandCreate.validate.required', [rawLabel]),
      positiveNumber: t('demandCreate.payChannel.positiveNumber'),
      pattern: t('demandCreate.payChannel.collectionIdPattern'),
    })
    // 常驻提示走 extra：collectionId 的填写规则（需求 2.2）与 riskBizBrand / basicAbility 的口径说明。
    // 格式错误由 rules 的 validator 以 message 输出，与 extra 叠加呈现，不在这里拼长串文案
    const extraKey = field.upperCase
      ? 'demandCreate.payChannel.collectionIdTip'
      : FIELD_EXTRA_KEYS[field.fieldName]
    const supplementVisible = isPaymentSupplementVisible(field, moduleValues[field.fieldName])
    const onChange = config.parents.has(field.fieldName) ? handleParentChange : undefined
    return (
      <Col span={12} key={field.fieldName}>
        <Form.Item
          name={[module, field.fieldName]}
          label={label}
          rules={rules}
          extra={extraKey ? t(extraKey) : undefined}>
          {renderControl(field, onChange)}
        </Form.Item>
        {/* OtherInputList 自带虚线容器、顶部说明、「新增一项」、空态入口、逐行删除与 Form.ErrorList，
            故这里不再外套 Form.Item 或 label（需求 4.5 ~ 4.8） */}
        {supplementVisible && (
          <OtherInputList
            name={getSupplementFormName(module, field.fieldName, PAYMENT_OTHER_FIELD_NAME)}
            rules={getPaymentSupplementRules(
              field,
              supplementVisible,
              t('demandCreate.payChannel.otherGroupRequired')
            )}
            disabled={disabled}
          />
        )}
      </Col>
    )
  }

  return (
    <Card title={t('demandCreate.payChannel.sectionTitle')} className="mb16">
      {/* 二选一用卡片组而非 Tabs / Segmented：语义是「填一个」，
          且未选态要能进 Form.Item 的必填校验链路以阻止提交（需求 1.6 / 1.8） */}
      <div className="fs16 fwb mb8">{t('demandCreate.payChannel.typeSectionTitle')}</div>
      <div className="c999 mb16">{t('demandCreate.payChannel.typeSectionDesc')}</div>
      <Form.Item
        name="paymentChannelModule"
        rules={[{ required: true, message: t('demandCreate.payChannel.moduleRequired') }]}>
        <ModuleCards disabled={disabled} onAfterChange={handleModuleChange} />
      </Form.Item>
      {/* 按风控阶段分段渲染（需求 1.14 ~ 1.17）：一段一张 inner Card，
          不再套「模块名作标题」的外层 Card，避免双层嵌套。
          getPhaseSections 不产出空段，故卡支付不会多出一张空的「事后」卡片 */}
      {config &&
        getPhaseSections(config.fields).map((section) => {
          const meta = PHASE_META[section.phase]
          // locale key 用 PHASE_LOCALE_SEG 的英文段拼，不把中文阶段名拼进 key
          const keyBase = `demandCreate.payChannel.${
            module === PAYMENT_CHANNEL_MODULE.CARD ? 'card' : 'thirdParty'
          }.${PHASE_LOCALE_SEG[section.phase]}`
          return (
            <Card
              key={section.phase}
              type="inner"
              className="mt16"
              title={
                <span className="df aic">
                  <Tag color={meta.color}>{t(meta.localeKey)}</Tag>
                  <span>{t(`${keyBase}.title`)}</span>
                </span>
              }>
              <div className="c999 mb12">{t(`${keyBase}.desc`)}</div>
              <Row gutter={16}>{section.fields.map(renderField)}</Row>
            </Card>
          )
        })}
      {/* 底部提示（需求 1.20）。未选类型时字段区为空，提示也无从谈起，故跟随 config 一起出现。
          操作区不在本组件内——暂存 / 提交沿用页面既有的 renderBtn()，这里不渲染任何按钮 */}
      {config && (
        <Alert
          type="info"
          showIcon
          className="mt16"
          message={t('demandCreate.payChannel.footerTip')}
        />
      )}
    </Card>
  )
}

export default PaymentChannelSection
