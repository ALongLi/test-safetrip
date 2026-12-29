import React, { useCallback, useEffect, useMemo, useRef } from 'react'
import { Empty, Form } from 'antd'
import { t } from '@/views/demand-review/locale'
import EditTableScene from './EditTableScene'
import { toPayloadFields, toTableRows } from './normalize'

// 搬运层把字段行挂在 Form 的这个字段上；configNo 也要进同一个 Form——
// EditTableScene 内部是 `contractForm?.getFieldValue('configNo')` 取子契约编码
const ROWS_FIELD = 'fields'

/**
 * 子契约字段表的适配层（入参 / 出参共用）
 *
 * 搬运层 `EditTableScene` 是受控组件（value / onChange）且要求挂在一个带 `configNo`
 * 的 Form 里，这里负责：自持 Form、把字段行喂进去、对外暴露与另两个配置 tab 同形的
 * `snapshot` / `validateAndCollect` / `collectFields`。
 *
 * 入参与出参只差 `validateType`（REQUEST / RESPONSE），与 cloudweb 的「入参配置 /
 * 出参配置」两个 tab 完全一致——那边也是同一个组件换这一个 prop。
 *
 * @param {'REQUEST'|'RESPONSE'} props.validateType
 * @param {Array}    props.fields          字段行初值（入参取 subContract.fields，出参取 outgoingFields）
 * @param {string}   props.subContractCode
 * @param {string}   props.eventPoint
 * @param {boolean}  props.editable
 * @param {object}   [props.initialSnapshot] 跨 agent 切回时的未保存值，优先于 fields
 * @param {Function} [props.onConfigDirty]   无参回调，编辑即上抛
 * @param {Function} [props.registerApi]     (api) => void
 */
function SceneFieldTable(props) {
  const {
    validateType,
    fields,
    subContractCode,
    eventPoint,
    editable = false,
    initialSnapshot,
    onConfigDirty,
    registerApi,
  } = props

  const [form] = Form.useForm()
  const tableRef = useRef(null)

  // 只在挂载时求值一次：之后字段行由 Form 自持，props 变化不得覆盖用户已填内容
  // （与 UnauthorizedConfigTab / ConsistencyConfigTab 的回填时机一致）
  //
  // 后端下发的 FieldNode 必须经 toTableRows 归一化才能喂给搬运层（补 id / level、
  // validatorConfigList → validate）。跨 agent 切回的快照已经是归一化过的表格行，直接用
  const initRows = useMemo(() => {
    const snapValue = initialSnapshot && initialSnapshot.value
    if (Array.isArray(snapValue)) return snapValue
    return toTableRows(fields)
  }, [])

  const readRows = useCallback(() => {
    const rows = form.getFieldValue(ROWS_FIELD)
    return Array.isArray(rows) ? rows : []
  }, [form])

  // 快照存的是表格行原样（含 id / level 等渲染态）：它要能原封不动回填回表格，
  // 所以**不**在这里转提交体，转换只发生在 collect 出口
  const snapshot = useCallback(
    () => ({ mounted: true, value: readRows(), valid: undefined, errors: [] }),
    [readRows]
  )

  /**
   * 校验 + 取值。字段表的行内校验由搬运层的 EditableProTable 自己负责
   * （必填列标星、类型/枚举的行内规则），这里只跑 Form 级校验把结果收敛成
   * 与另两个 tab 同形的 ModuleSnapshot，失败不抛错
   */
  const validateAndCollect = useCallback(async () => {
    let errors = []
    try {
      await form.validateFields()
    } catch (err) {
      const fieldErrors = Array.isArray(err && err.errorFields) ? err.errorFields : []
      errors = fieldErrors.map((item) => ({
        rowIndex: 0,
        message:
          Array.isArray(item && item.errors) && item.errors.length > 0 ? String(item.errors[0]) : '',
      }))
      if (errors.length === 0) errors = [{ rowIndex: 0, message: String((err && err.message) || '') }]
    }
    return { mounted: true, value: readRows(), valid: errors.length === 0, errors }
  }, [form, readRows])

  // 出口：表格行 → 提交体字段树（剔除 id / level / disabled 等纯前端字段）
  const collectFields = useCallback(() => toPayloadFields(readRows()), [readRows])

  useEffect(() => {
    if (typeof registerApi !== 'function') return
    // collectFields 供「批量确认并发布」取值，与另两个 tab 的 snapshot / validateAndCollect 并列
    registerApi({ snapshot, validateAndCollect, collectFields })
  }, [])

  if (!eventPoint) {
    return <Empty description={t('demandReview.hint.selectEventPointForSubContract')} />
  }

  return (
    <Form
      form={form}
      component={false}
      initialValues={{ configNo: subContractCode, [ROWS_FIELD]: initRows }}
      onValuesChange={() => onConfigDirty && onConfigDirty()}>
      <Form.Item name={ROWS_FIELD} noStyle>
        <EditTableScene
          tableRef={tableRef}
          validateType={validateType}
          epNo={eventPoint}
          form={form}
          // 搬运层的 type 取值为 add/edit/copy/view，只有 view 是只读
          type={editable ? 'edit' : 'view'}
          // 字段优先级与待下线是 NSE 契约管理的能力，不在本期范围内：
          // 关掉后 markFieldsPriority / pendingOfflineMark 两个接口不会被调用
          enablePriorityAndPendingOffline={false}
        />
      </Form.Item>
    </Form>
  )
}

export default SceneFieldTable
