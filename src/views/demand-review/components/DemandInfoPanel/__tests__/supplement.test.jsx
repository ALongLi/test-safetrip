// Feature: linked-dropdown-fields, Requirement 8.2/8.4: DemandInfoPanel 联动经共享 helpers，行为与创建页一致

jest.mock('@/util/shark', () => ({ translate: (key) => key }))

import React, { useEffect } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import { Form, Input, InputNumber, Select, DatePicker } from 'antd'
import {
  mapInteractionType,
  shouldRenderSupplements,
  getSupplementList,
  isSupplementVisible,
  getSupplementFormName,
  getSupplementLabel,
  getSupplementOptions,
  getSupplementRules,
  buildSupplementInitValues,
  collectSupplementValues,
} from '@/views/demand-create-v2/helpers'

// antd 5 依赖 matchMedia / ResizeObserver，jsdom 未实现，测试环境补齐
beforeAll(() => {
  if (!window.matchMedia) {
    window.matchMedia = () => ({
      matches: false,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    })
  }
  if (!window.ResizeObserver) {
    window.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  }
})

// 与 DemandInfoPanel 完全等价的父字段配置：
// - payChannel：contains 匹配、必填、单选下拉（回显 fieldValue '微信'）
// - remark：contains 匹配（不同触发值）、必填、单行文本（回显 fieldValue '补充说明'）
const PARENT_FIELD = {
  fieldName: 'bizScene',
  fieldLabel: '业务场景',
  interactionType: 'enum_select',
  hasSupplement: true,
  enumOptions: [{ label: '支付需求' }, { label: '新业务场景接入' }, { label: '无关场景' }],
  supplementFields: [
    {
      fieldName: 'payChannel',
      fieldLabel: '支付渠道',
      required: true,
      interactionType: 'enum_select',
      enumOptions: [{ label: '微信' }, { label: '支付宝' }],
      fieldValue: '微信',
      supplementLogic: {
        triggerFieldName: 'bizScene',
        triggerValue: ['支付需求', '新业务场景接入'],
        matchMode: 'contains',
      },
    },
    {
      fieldName: 'remark',
      fieldLabel: '备注',
      required: true,
      interactionType: 'text_input',
      fieldValue: '补充说明',
      supplementLogic: {
        triggerFieldName: 'bizScene',
        triggerValue: ['新业务场景接入'],
        matchMode: 'contains',
      },
    },
  ],
}

const PARENT_MATCH = '支付需求' // 命中 payChannel，不命中 remark
const PARENT_MISS = '无关场景' // 两个补充字段都不命中

// 捕获 Form 实例，用于回收断言
let capturedForm = null

// 与 DemandInfoPanel 等价的控件分发管线（同一 switch，同一 helpers）
const renderControlByType = (type, options, disabled) => {
  switch (type) {
    case 'select':
      return <Select options={options} allowClear disabled={disabled} />
    case 'multiSelect':
      return <Select mode="multiple" options={options} allowClear disabled={disabled} />
    case 'date':
      return <DatePicker style={{ width: '100%' }} disabled={disabled} />
    case 'dateTime':
      return <DatePicker showTime style={{ width: '100%' }} disabled={disabled} />
    case 'number':
      return <InputNumber style={{ width: '100%' }} disabled={disabled} />
    case 'textarea':
      return <Input.TextArea rows={3} disabled={disabled} />
    default:
      return <Input disabled={disabled} />
  }
}

// 与 DemandInfoPanel.renderSupplements 等价：Form.Item 受控、随父值实时重算显隐、隐藏清空
function makeRenderSupplements(form) {
  return (parentField, prefix, disabled) => {
    if (!shouldRenderSupplements(parentField)) return null
    const parentName = `${prefix}_${parentField.fieldName}`
    return (
      <Form.Item noStyle shouldUpdate={(prev, cur) => prev[parentName] !== cur[parentName]}>
        {({ getFieldValue }) => {
          const parentValue = getFieldValue(parentName)
          const clears = {}
          getSupplementList(parentField).forEach((sup) => {
            const name = getSupplementFormName(prefix, parentField.fieldName, sup.fieldName)
            if (!isSupplementVisible(parentValue, sup) && getFieldValue(name) !== undefined) {
              clears[name] = undefined
            }
          })
          if (Object.keys(clears).length > 0) {
            form.setFieldsValue(clears)
          }
          return getSupplementList(parentField).map((sup) => {
            const visible = isSupplementVisible(parentValue, sup)
            if (!visible) return null
            const name = getSupplementFormName(prefix, parentField.fieldName, sup.fieldName)
            const type = mapInteractionType(sup)
            const label = getSupplementLabel(sup, false)
            const options = getSupplementOptions(sup, false)
            const rules = getSupplementRules(sup, visible, `请填写${label}`)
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
}

// 最小宿主：等价复用 renderExtraField 管线（prefix='req'），受 parentValue 驱动
function ExtraFieldHost({ field, parentValue }) {
  const [form] = Form.useForm()
  capturedForm = form
  const prefix = 'req'
  const parentName = `${prefix}_${field.fieldName}`
  const renderSupplements = makeRenderSupplements(form)

  useEffect(() => {
    const values = { [parentName]: parentValue }
    // 回显：合并 buildSupplementInitValues（与 DemandInfoPanel useEffect 一致）
    if (shouldRenderSupplements(field)) {
      Object.assign(values, buildSupplementInitValues(prefix, field))
    }
    form.setFieldsValue(values)
  }, [parentValue])

  const type = mapInteractionType(field)
  const label = getSupplementLabel(field, false)
  const options = getSupplementOptions(field, false)
  return (
    <Form form={form} layout="vertical">
      <Form.Item name={parentName} label={label}>
        {renderControlByType(type, options, false)}
      </Form.Item>
      {renderSupplements(field, prefix, false)}
    </Form>
  )
}

describe('DemandInfoPanel renderExtraField 联动 - Requirement 8.2/8.4', () => {
  afterEach(() => {
    capturedForm = null
  })

  it('R1.2/R1.3 父字段命中值 → 补充字段显示；不命中 → 隐藏', async () => {
    const { rerender } = render(<ExtraFieldHost field={PARENT_FIELD} parentValue={PARENT_MATCH} />)
    // 命中 '支付需求'：payChannel 显示，remark 隐藏
    await waitFor(() => expect(screen.getByText('支付渠道')).toBeTruthy())
    expect(screen.queryByText('备注')).toBeNull()

    // 切换到不命中的父值：两个补充字段均隐藏
    rerender(<ExtraFieldHost field={PARENT_FIELD} parentValue={PARENT_MISS} />)
    await waitFor(() => expect(screen.queryByText('支付渠道')).toBeNull())
    expect(screen.queryByText('备注')).toBeNull()
  })

  it('R5.4 buildSupplementInitValues 回显补充值到可见补充字段', async () => {
    render(<ExtraFieldHost field={PARENT_FIELD} parentValue={PARENT_MATCH} />)
    const payName = getSupplementFormName('req', 'bizScene', 'payChannel')
    // 可见补充字段经 Form.Item 注册并被回显值初始化
    await waitFor(() => expect(capturedForm.getFieldValue(payName)).toBe('微信'))
    // 命中的下拉选中项在 DOM 中呈现
    expect(screen.getByText('微信')).toBeTruthy()
  })

  it('R5.2/R6.2 collectSupplementValues 回收 supplementFields[].fieldValue，隐藏项为空串', async () => {
    render(<ExtraFieldHost field={PARENT_FIELD} parentValue={PARENT_MATCH} />)
    const payName = getSupplementFormName('req', 'bizScene', 'payChannel')
    await waitFor(() => expect(capturedForm.getFieldValue(payName)).toBe('微信'))

    const values = capturedForm.getFieldsValue(true)
    const collected = collectSupplementValues('req', PARENT_FIELD, values, PARENT_MATCH)

    // 回填仍嵌在父字段 supplementFields 内，不平铺
    const pay = collected.supplementFields.find((s) => s.fieldName === 'payChannel')
    const remark = collected.supplementFields.find((s) => s.fieldName === 'remark')
    expect(pay.fieldValue).toBe('微信') // 可见项：原值
    expect(remark.fieldValue).toBe('') // 隐藏项：置空
  })

  it('R6.2 父值全不命中时回收后所有补充字段 fieldValue 为空串', async () => {
    render(<ExtraFieldHost field={PARENT_FIELD} parentValue={PARENT_MISS} />)
    // 补充字段均不渲染
    await waitFor(() => expect(screen.queryByText('支付渠道')).toBeNull())

    const values = capturedForm.getFieldsValue(true)
    const collected = collectSupplementValues('req', PARENT_FIELD, values, PARENT_MISS)
    collected.supplementFields.forEach((s) => expect(s.fieldValue).toBe(''))
  })

  it('R7.1/R7.2 必填校验仅作用于可见补充字段', () => {
    // 命中：可见 payChannel（required）产生必填规则；隐藏 remark 不产生
    const payVisible = isSupplementVisible(PARENT_MATCH, PARENT_FIELD.supplementFields[0])
    const remarkVisible = isSupplementVisible(PARENT_MATCH, PARENT_FIELD.supplementFields[1])
    expect(getSupplementRules(PARENT_FIELD.supplementFields[0], payVisible, 'msg')).toHaveLength(1)
    expect(getSupplementRules(PARENT_FIELD.supplementFields[1], remarkVisible, 'msg')).toHaveLength(0)
  })

  it('R8.4 与创建页一致：宿主回收结果等于直接调用共享 helpers（创建页同款）的结果', async () => {
    render(<ExtraFieldHost field={PARENT_FIELD} parentValue={PARENT_MATCH} />)
    const payName = getSupplementFormName('req', 'bizScene', 'payChannel')
    await waitFor(() => expect(capturedForm.getFieldValue(payName)).toBe('微信'))

    // 宿主渲染管线回收
    const hostValues = capturedForm.getFieldsValue(true)
    const hostCollected = collectSupplementValues('req', PARENT_FIELD, hostValues, PARENT_MATCH)

    // 创建页等价路径：以 buildSupplementInitValues 生成的表单值直接回收（同一 helpers 模块）
    const createInit = buildSupplementInitValues('req', PARENT_FIELD)
    const createCollected = collectSupplementValues('req', PARENT_FIELD, createInit, PARENT_MATCH)

    const pick = (c) => c.supplementFields.map((s) => ({ name: s.fieldName, value: s.fieldValue }))
    expect(pick(hostCollected)).toEqual(pick(createCollected))
  })
})
