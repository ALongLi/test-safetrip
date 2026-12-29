// Feature: linked-dropdown-fields, Requirement 8.1/9: 创建页联动显隐/回显/回收/旧数据兼容

jest.mock('@/util/shark', () => ({ translate: (key) => key }))

// jsdom 缺失 antd 依赖的浏览器 API，补齐以便组件挂载
beforeAll(() => {
  if (!window.matchMedia) {
    window.matchMedia = (query) => ({
      matches: false,
      media: query,
      onchange: null,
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

import React from 'react'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Form, Input, Select, DatePicker, InputNumber } from 'antd'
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
  buildSupplementInitValues,
  collectSupplementValues,
} from '../helpers'

// 最小宿主组件：复用创建页 renderDynamicField / renderSupplements 完全一致的渲染管线（同一批 helpers）
// 仅为测试稳定性给下拉加 virtual={false}，其余判定/命名/取值逻辑与创建页保持一致
function Host({ parentField, prefix = 'req', initialValues, onCollect }) {
  const [form] = Form.useForm()
  const isEn = false

  const renderControlByType = (type, options) => {
    switch (type) {
      case 'select':
        return <Select options={options} allowClear virtual={false} />
      case 'multiSelect':
        return <Select mode="multiple" options={options} allowClear virtual={false} />
      case 'date':
        return <DatePicker style={{ width: '100%' }} />
      case 'dateTime':
        return <DatePicker showTime style={{ width: '100%' }} />
      case 'number':
        return <InputNumber style={{ width: '100%' }} />
      case 'textarea':
        return <Input.TextArea rows={3} />
      default:
        return <Input />
    }
  }

  // 父字段值变化时清空当前不可见的补充字段（等价创建页 clearHiddenSupplements）
  const clearHiddenSupplements = (field) => {
    const parentName = `${prefix}_${field.fieldName}`
    const parentValue = form.getFieldValue(parentName)
    getSupplementList(field).forEach((sup) => {
      if (!isSupplementVisible(parentValue, sup)) {
        form.setFieldValue(getSupplementFormName(prefix, field.fieldName, sup.fieldName), undefined)
      }
    })
  }

  // 等价创建页 renderSupplements：随父字段值实时重算显隐，仅遍历一层
  const renderSupplements = (field) => {
    if (!shouldRenderSupplements(field)) return null
    const parentName = `${prefix}_${field.fieldName}`
    return (
      <Form.Item noStyle shouldUpdate={(prev, cur) => prev[parentName] !== cur[parentName]}>
        {({ getFieldValue }) => {
          const parentValue = getFieldValue(parentName)
          return getSupplementList(field).map((sup) => {
            const visible = isSupplementVisible(parentValue, sup)
            if (!visible) return null
            const name = getSupplementFormName(prefix, field.fieldName, sup.fieldName)
            const type = mapInteractionType(sup)
            const label = getSupplementLabel(sup, isEn)
            const options = getSupplementOptions(sup, isEn)
            const rules = getSupplementRules(sup, visible, `请填写${label}`)
            return (
              <Form.Item key={name} name={name} label={label} rules={rules}>
                {renderControlByType(type, options)}
              </Form.Item>
            )
          })
        }}
      </Form.Item>
    )
  }

  // 等价创建页 renderDynamicField
  const renderDynamicField = (field) => {
    const type = mapInteractionType(field)
    const label = getFieldLabel(field, isEn)
    const fieldName = `${prefix}_${field.fieldName}`
    const options = getFieldOptions(field, isEn)
    let control = renderControlByType(type, options)
    if (shouldRenderSupplements(field)) {
      control = React.cloneElement(control, { onChange: () => clearHiddenSupplements(field) })
    }
    return (
      <React.Fragment>
        <Form.Item name={fieldName} label={label}>
          {control}
        </Form.Item>
        {renderSupplements(field)}
      </React.Fragment>
    )
  }

  // 等价创建页 buildSaveRequest 中的补充值回收
  const handleFinish = () => {
    const values = form.getFieldsValue(true)
    const parentValue = values[`${prefix}_${parentField.fieldName}`]
    const collected = shouldRenderSupplements(parentField)
      ? collectSupplementValues(prefix, parentField, values, parentValue)
      : parentField
    onCollect && onCollect(collected)
  }

  return (
    <Form form={form} initialValues={initialValues} onFinish={handleFinish}>
      {renderDynamicField(parentField)}
      <button type="submit">submit</button>
    </Form>
  )
}

// 父字段：单选枚举「是/否」，补充字段 reason 为文本，triggerValue ['是'] contains，必填
function genParentField(overrides = {}) {
  return {
    fieldName: 'parent',
    fieldLabel: '是否需要补充',
    interactionType: 'enum_select',
    hasSupplement: true,
    enumOptions: [{ label: '是' }, { label: '否' }],
    supplementFields: [
      {
        fieldName: 'reason',
        fieldLabel: '补充原因',
        interactionType: 'text_input',
        required: true,
        supplementLogic: { triggerFieldName: 'parent', triggerValue: ['是'], matchMode: 'contains' },
      },
    ],
    ...overrides,
  }
}

const REASON_INPUT_ID = '#req_parent__reason'

async function openParentAndSelect(user, optionText) {
  const combobox = screen.getByRole('combobox')
  await user.click(combobox)
  const listbox = await screen.findByRole('listbox')
  await user.click(await within(listbox.parentElement).findByTitle(optionText))
}

describe('创建页联动补充区集成测试', () => {
  it('父字段选命中值展开补充字段、选不命中值收起（Requirement 8.1/1.2/1.3）', async () => {
    const user = userEvent.setup()
    render(<Host parentField={genParentField()} />)

    // 初始未选值：补充字段不渲染
    expect(screen.queryByText('补充原因')).toBeNull()

    // 选择命中值「是」：补充字段出现
    await openParentAndSelect(user, '是')
    expect(await screen.findByText('补充原因')).toBeTruthy()
    expect(document.querySelector(REASON_INPUT_ID)).toBeTruthy()

    // 改选不命中值「否」：补充字段消失
    await openParentAndSelect(user, '否')
    await waitFor(() => expect(screen.queryByText('补充原因')).toBeNull())
  })

  it('回显：用 supplementFields[].fieldValue 初始化补充控件（Requirement 5.4/9.1）', () => {
    const parentField = genParentField()
    parentField.supplementFields[0].fieldValue = '已有原因'
    const initialValues = {
      req_parent: '是',
      ...buildSupplementInitValues('req', parentField),
    }
    render(<Host parentField={parentField} initialValues={initialValues} />)

    // 补充字段可见且带初始值
    expect(screen.getByText('补充原因')).toBeTruthy()
    const input = document.querySelector(REASON_INPUT_ID)
    expect(input).toBeTruthy()
    expect(input.value).toBe('已有原因')
  })

  it('提交回收：可见补充值嵌在 supplementFields[].fieldValue，结构不平铺（Requirement 5.2/5.3）', async () => {
    const user = userEvent.setup()
    const parentField = genParentField()
    parentField.supplementFields[0].fieldValue = '已有原因'
    const initialValues = {
      req_parent: '是',
      ...buildSupplementInitValues('req', parentField),
    }
    const onCollect = jest.fn()
    render(<Host parentField={parentField} initialValues={initialValues} onCollect={onCollect} />)

    await user.click(screen.getByRole('button', { name: 'submit' }))

    await waitFor(() => expect(onCollect).toHaveBeenCalled())
    const collected = onCollect.mock.calls[0][0]
    // 值回填到嵌套 supplementFields[].fieldValue
    expect(Array.isArray(collected.supplementFields)).toBe(true)
    expect(collected.supplementFields).toHaveLength(1)
    expect(collected.supplementFields[0].fieldName).toBe('reason')
    expect(collected.supplementFields[0].fieldValue).toBe('已有原因')
    // 不平铺：不出现补充字段表单名键
    expect(Object.prototype.hasOwnProperty.call(collected, 'req_parent__reason')).toBe(false)
  })

  it('提交回收：父值使补充字段隐藏时 fieldValue 置空（Requirement 6.1/6.2）', async () => {
    const user = userEvent.setup()
    const parentField = genParentField()
    parentField.supplementFields[0].fieldValue = '已有原因'
    // required 会阻塞可见态提交，这里关闭必填以聚焦隐藏清空回收
    parentField.supplementFields[0].required = false
    const initialValues = {
      req_parent: '是',
      ...buildSupplementInitValues('req', parentField),
    }
    const onCollect = jest.fn()
    render(<Host parentField={parentField} initialValues={initialValues} onCollect={onCollect} />)

    // 改选不命中值「否」，补充字段隐藏并被清空
    await openParentAndSelect(user, '否')
    await waitFor(() => expect(screen.queryByText('补充原因')).toBeNull())

    await user.click(screen.getByRole('button', { name: 'submit' }))
    await waitFor(() => expect(onCollect).toHaveBeenCalled())
    const collected = onCollect.mock.calls[0][0]
    expect(collected.supplementFields[0].fieldValue).toBe('')
  })

  it('旧数据：hasSupplement 非 true 时仅渲染父字段（Requirement 9.1/9.2）', () => {
    // hasSupplement 缺失
    const legacyMissing = genParentField({ hasSupplement: undefined })
    const { unmount } = render(<Host parentField={legacyMissing} />)
    expect(screen.getByText('是否需要补充')).toBeTruthy()
    expect(screen.queryByText('补充原因')).toBeNull()
    unmount()

    // hasSupplement=false 且 supplementFields 存在，也不渲染补充区
    const legacyFalse = genParentField({ hasSupplement: false })
    render(<Host parentField={legacyFalse} />)
    expect(screen.getByText('是否需要补充')).toBeTruthy()
    expect(screen.queryByText('补充原因')).toBeNull()
  })
})
