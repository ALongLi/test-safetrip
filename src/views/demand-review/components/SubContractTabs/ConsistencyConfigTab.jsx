import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Empty, Form } from 'antd'
import { getEventPoints } from '@/services/nse-contract'
import { MODULE_KEY, SUB_CONTRACT_FIELD } from '@/views/demand-review/constants'
import { normalizeEventPointOptions } from '@/views/demand-review/helpers'
import { t } from '@/views/demand-review/locale'
import Comparison from './Comparison'

// 表单项 name 沿用后端字段名；字面量只在 constants.js 出现（定位关键字 PENDING_BE_FIELD）
const FIELD = SUB_CONTRACT_FIELD.DECISION_CONSISTENCY_CONFIGS

/**
 * 回填取值优先级：跨 agent 切回的值快照 > 子契约存量 / Agent 下发值 > 空数组
 * 两者形状一致（配置行数组），所以只有这一条优先级链
 */
function pickInitRows(initialSnapshot, subContract) {
  const snapValue = initialSnapshot?.[MODULE_KEY.CONSISTENCY]?.value
  if (Array.isArray(snapValue)) return snapValue
  const stock = subContract?.[FIELD]
  if (Array.isArray(stock)) return stock
  return []
}

/**
 * Antd 的 errorFields → ConfigError[]
 * Form.Item 的完整 name 路径形如 [FIELD, rowIndex, 'ruleName']（嵌套 Form.List 也只是在后面追加段），
 * 故行号恒取 name[1]；文案取该字段的第一条错误
 */
function toConfigErrors(errorFields) {
  if (!Array.isArray(errorFields)) return []
  return errorFields.map((item) => {
    const name = Array.isArray(item?.name) ? item.name : []
    const rowIndex = Number(name[1])
    const errors = item?.errors
    return {
      rowIndex: Number.isInteger(rowIndex) && rowIndex >= 0 ? rowIndex : 0,
      message: Array.isArray(errors) && errors.length > 0 ? String(errors[0]) : '',
    }
  })
}

/**
 * 决策一致率配置 tab：Comparison（搬运本体）的外壳
 * 承担 Form 自持、只读映射、epNo / contractNo / 接入点选项的来源，使搬运本体与 cloudweb 可 diff
 */
function ConsistencyConfigTab(props) {
  const { subContract, subContractCode, eventPoint, editable, initialSnapshot, registerApi } = props
  // R3.1 / R7.1：本 tab 自持 Form 实例，不同子契约互不污染
  const [form] = Form.useForm()
  const [eventPointOptions, setEventPointOptions] = useState([])
  // 只在挂载时算一次：之后表单值由 Form 自持，props 变化不得覆盖用户已填内容
  const initRows = useMemo(() => pickInitRows(initialSnapshot, subContract), [])
  const mode = editable ? 'edit' : 'view'

  // R3.7：接入点下拉自己拉（接口无参、结果可被浏览器缓存），不从父组件透传，
  // 免得适配层多一个与业务无关的 props，也免得「谁先加载完」变成渲染顺序问题
  useEffect(() => {
    let alive = true
    const load = async () => {
      const res = await getEventPoints()
      if (!alive) return
      if (res && res.code == '0') setEventPointOptions(normalizeEventPointOptions(res.body))
    }
    load()
    return () => {
      alive = false
    }
  }, [])

  // 快照态：同步读取，不校验、不发请求。valid 恒为 undefined 表示「仅快照、未校验」
  const snapshot = useCallback(
    () => ({
      mounted: true,
      value: form.getFieldValue(FIELD) || [],
      valid: undefined,
      errors: [],
    }),
    [form]
  )

  // 校验态：失败不抛错，把 errorFields 收敛进 errors 交给编排层统一提示 + 定位。
  // 手动调 validateFields 不经过 onFinishFailed，Antd 的滚动定位天然不生效（Tab 内滚动定位不可靠）
  const validateAndCollect = useCallback(async () => {
    let errors = []
    try {
      await form.validateFields()
    } catch (err) {
      errors = toConfigErrors(err?.errorFields)
      // 兜住非字段错误（outOfDate、validator 自身抛错）：不能静默当成校验通过
      if (errors.length === 0) errors = [{ rowIndex: 0, message: String(err?.message || '') }]
    }
    return {
      mounted: true,
      value: form.getFieldValue(FIELD) || [],
      valid: errors.length === 0,
      errors,
    }
  }, [form])

  // 向容器暴露且仅暴露这两个方法；Form 实例不外泄。
  // 不在卸载时注销——容器卸载前要读本 tab 的快照，注销会让它读到空值
  useEffect(() => {
    registerApi && registerApi({ snapshot, validateAndCollect })
  }, [])

  // 无接入点时 Comparison 依赖的接入点参数（Hive 表、SQL 生成）全都取不到，
  // 按 design「Error Handling」渲染提示而不是一张配不出结果的表。
  // 只读且无存量配置时同样不渲染表格（此时行数不会再变），避免一张空表头
  const showEmpty = !eventPoint || (!editable && initRows.length === 0)
  const emptyTip = eventPoint
    ? t('demandReview.empty.consistencyConfigs')
    : t('demandReview.hint.selectEventPointForSubContract')

  return (
    <div className="consistency-config-tab">
      <Alert
        type="info"
        showIcon
        className="mb8"
        message={t('demandReview.hint.consistencyConfig')}
      />
      {/* R1.7：disabled 覆盖 Form 内全部控件；component={false} 避免嵌套 form 元素 */}
      <Form
        form={form}
        component={false}
        disabled={!editable}
        initialValues={{ [FIELD]: initRows }}>
        {/* Form 本体照常渲染：不渲染表格也要让 initialValues 落进 store，
            否则 snapshot() 会把存量配置读成空数组 */}
        {showEmpty ? (
          <Empty description={emptyTip} />
        ) : (
          <Comparison
            name={FIELD}
            form={form}
            mode={mode}
            epNo={eventPoint}
            contractNo={subContractCode}
            eventPointOptions={eventPointOptions}
          />
        )}
      </Form>
    </div>
  )
}

export default ConsistencyConfigTab
