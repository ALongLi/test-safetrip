// Feature: linked-dropdown-fields, Requirement 8.3/8.4: ReviewPanel 受控与手动受控两入口联动，经共享 helpers

jest.mock('@/util/shark', () => ({ translate: (key) => key }))

import '@testing-library/jest-dom'
import React, { useEffect, useState } from 'react'
import { DatePicker, Form, Input, InputNumber, Select } from 'antd'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// jsdom 未实现 matchMedia，antd 栅格/响应式依赖它
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }),
})

import {
  buildSupplementInitValues,
  collectSupplementValues,
  getFieldLabel,
  getFieldOptions,
  getSupplementFormName,
  getSupplementLabel,
  getSupplementList,
  getSupplementOptions,
  getSupplementRules,
  isSupplementVisible,
  mapInteractionType,
  shouldRenderSupplements,
} from '@/views/demand-create-v2/helpers'

const isEnUS = false

// 文本回填：对象序列化，null/undefined 归空串（对齐 ReviewPanel toExtraEditText）
function toEditText(v) {
  if (v === null || v === undefined) return ''
  if (typeof v === 'object' && typeof v.format !== 'function') return JSON.stringify(v)
  return String(v)
}

// —— 入口 A：受控入口（sol，Form.Item 受控）——

// 与 ReviewPanel buildSolutionControl 等价的最小控件分发
function buildControl(type, options, disabled) {
  switch (type) {
    case 'select':
      return <Select options={options} allowClear disabled={disabled} placeholder="select" />
    case 'multiSelect':
      return (
        <Select mode="multiple" options={options} allowClear disabled={disabled} placeholder="select" />
      )
    case 'date':
    case 'dateTime':
      return <DatePicker showTime={type === 'dateTime'} disabled={disabled} />
    case 'number':
      return <InputNumber disabled={disabled} />
    case 'textarea':
      return <Input.TextArea disabled={disabled} placeholder="input" />
    default:
      return <Input disabled={disabled} placeholder="input" />
  }
}

// 与 ReviewPanel renderSupplements 等价：随父字段值实时重算显隐，隐藏项 preserve=false 卸载清空
function renderSupplements(parentField, prefix, disabled) {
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
          const rules = getSupplementRules(sup, visible, `${label} required`)
          return (
            <Form.Item key={name} name={name} label={label} rules={rules} preserve={false}>
              {buildControl(type, options, disabled)}
            </Form.Item>
          )
        })
      }}
    </Form.Item>
  )
}

function SolutionHost({ parentField, initialValues = {}, onCollect }) {
  const [form] = Form.useForm()
  const name = `sol_${parentField.fieldName}`
  const type = mapInteractionType(parentField)
  const options = getFieldOptions(parentField, isEnUS)
  return (
    <Form form={form} initialValues={initialValues} layout="vertical">
      <Form.Item name={name} label={getFieldLabel(parentField, isEnUS)}>
        {buildControl(type, options, false)}
      </Form.Item>
      {renderSupplements(parentField, 'sol', false)}
      <button type="button" onClick={() => form.setFieldValue(name, 'A')}>
        setA
      </button>
      <button type="button" onClick={() => form.setFieldValue(name, 'B')}>
        setB
      </button>
      <button
        type="button"
        onClick={() => {
          const values = form.getFieldsValue(true)
          onCollect && onCollect(collectSupplementValues('sol', parentField, values, values[name]))
        }}>
        collect
      </button>
    </Form>
  )
}

// —— 入口 B：手动受控入口（值走 supplementFields[].fieldValue）——

function ExtraFieldsHost({ initialAgent, onAgents }) {
  const [agents, setAgents] = useState([initialAgent])
  const editable = true

  useEffect(() => {
    onAgents && onAgents(agents)
  }, [agents, onAgents])

  // 与 ReviewPanel updateExtraFieldValue 等价：写回父字段 fieldValue，隐藏补充字段同步清空
  const updateExtraFieldValue = (agentCode, fieldName, value) => {
    setAgents((prev) =>
      prev.map((a) => {
        if (a.agentCode !== agentCode) return a
        const fields = Array.isArray(a.otherConfirmationFields) ? a.otherConfirmationFields : []
        return {
          ...a,
          otherConfirmationFields: fields.map((f) => {
            if (f.fieldName !== fieldName) return f
            const next = { ...f, fieldValue: value }
            if (shouldRenderSupplements(next)) {
              next.supplementFields = getSupplementList(next).map((sup) =>
                isSupplementVisible(value, sup) ? sup : { ...sup, fieldValue: '' }
              )
            }
            return next
          }),
        }
      })
    )
  }

  // 与 ReviewPanel updateSupplementValue 等价：写回 supplementFields[].fieldValue
  const updateSupplementValue = (agentCode, parentFieldName, supplementFieldName, value) => {
    setAgents((prev) =>
      prev.map((a) => {
        if (a.agentCode !== agentCode) return a
        const fields = Array.isArray(a.otherConfirmationFields) ? a.otherConfirmationFields : []
        return {
          ...a,
          otherConfirmationFields: fields.map((f) => {
            if (f.fieldName !== parentFieldName) return f
            const list = getSupplementList(f)
            return {
              ...f,
              supplementFields: list.map((sup) =>
                sup.fieldName === supplementFieldName ? { ...sup, fieldValue: value } : sup
              ),
            }
          }),
        }
      })
    )
  }

  const renderControlled = (type, options, value, disabled, onChange) => {
    switch (type) {
      case 'select':
        return (
          <Select
            value={value === '' || value === null || value === undefined ? undefined : value}
            options={options}
            allowClear
            disabled={disabled}
            onChange={(v) => onChange(v)}
          />
        )
      case 'multiSelect':
        return (
          <Select
            mode="multiple"
            value={Array.isArray(value) ? value : value ? [value] : []}
            options={options}
            allowClear
            disabled={disabled}
            onChange={(v) => onChange(v)}
          />
        )
      default:
        return (
          <Input
            value={toEditText(value)}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value)}
          />
        )
    }
  }

  // 与 ReviewPanel renderSupplementsControlled 等价：显隐读父字段当前 fieldValue，仅渲染可见项
  const renderSupplementsControlled = (agent, parentField) => {
    if (!shouldRenderSupplements(parentField)) return null
    const parentValue = parentField.fieldValue
    const disabled = !editable
    return getSupplementList(parentField)
      .filter((sup) => isSupplementVisible(parentValue, sup))
      .map((sup) => {
        const type = mapInteractionType(sup)
        const options = getSupplementOptions(sup, isEnUS)
        return (
          <Form.Item key={sup.fieldName} label={getSupplementLabel(sup, isEnUS)}>
            {renderControlled(type, options, sup.fieldValue, disabled, (v) =>
              updateSupplementValue(agent.agentCode, parentField.fieldName, sup.fieldName, v)
            )}
          </Form.Item>
        )
      })
  }

  return (
    <Form layout="vertical">
      {agents.map((agent) => (
        <div key={agent.agentCode}>
          {(agent.otherConfirmationFields || []).map((f, idx) => (
            <div key={f.fieldName || idx}>
              <Form.Item label={getFieldLabel(f, isEnUS)}>
                {renderControlled(
                  mapInteractionType(f),
                  getFieldOptions(f, isEnUS),
                  f.fieldValue,
                  !editable,
                  (v) => updateExtraFieldValue(agent.agentCode, f.fieldName, v)
                )}
              </Form.Item>
              {renderSupplementsControlled(agent, f)}
            </div>
          ))}
          <button type="button" onClick={() => updateExtraFieldValue(agent.agentCode, 'parent', 'A')}>
            parentA
          </button>
          <button type="button" onClick={() => updateExtraFieldValue(agent.agentCode, 'parent', 'B')}>
            parentB
          </button>
        </div>
      ))}
    </Form>
  )
}

// —— 测试夹具 ——

function makeParentField(overrides = {}) {
  return {
    fieldName: 'parent',
    fieldLabel: '父字段',
    interactionType: 'enum_select',
    enumOptions: [{ label: 'A' }, { label: 'B' }],
    hasSupplement: true,
    supplementFields: [
      {
        fieldName: 'sup',
        fieldLabel: '补充字段',
        interactionType: 'text_input',
        required: true,
        supplementLogic: { triggerFieldName: 'parent', triggerValue: ['A'], matchMode: 'contains' },
      },
    ],
    ...overrides,
  }
}

describe('ReviewPanel 受控入口 renderSolutionField（prefix=sol）', () => {
  test('父字段选命中→补充显示，不命中→隐藏', async () => {
    const user = userEvent.setup()
    render(<SolutionHost parentField={makeParentField()} />)

    // 初始父值为空，补充字段隐藏
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()

    await user.click(screen.getByText('setA'))
    expect(screen.getByText('补充字段')).toBeInTheDocument()
    expect(screen.getByRole('textbox')).toBeInTheDocument()

    await user.click(screen.getByText('setB'))
    await waitFor(() => expect(screen.queryByRole('textbox')).not.toBeInTheDocument())
    expect(screen.queryByText('补充字段')).not.toBeInTheDocument()
  })

  test('preserve=false：父值切换致补充卸载后再显示，表单值被清空', async () => {
    const user = userEvent.setup()
    render(<SolutionHost parentField={makeParentField()} />)

    await user.click(screen.getByText('setA'))
    await user.type(screen.getByRole('textbox'), 'hello')
    expect(screen.getByRole('textbox')).toHaveValue('hello')

    // 切到不命中值 → 补充卸载
    await user.click(screen.getByText('setB'))
    await waitFor(() => expect(screen.queryByRole('textbox')).not.toBeInTheDocument())

    // 切回命中值 → 补充重挂载且值已清空
    await user.click(screen.getByText('setA'))
    expect(screen.getByRole('textbox')).toHaveValue('')
  })

  test('buildSupplementInitValues(sol) 回显补充字段值', () => {
    const parentField = makeParentField()
    parentField.supplementFields[0].fieldValue = 'preset'
    const initialValues = { sol_parent: 'A', ...buildSupplementInitValues('sol', parentField) }

    render(<SolutionHost parentField={parentField} initialValues={initialValues} />)

    expect(screen.getByText('补充字段')).toBeInTheDocument()
    expect(screen.getByRole('textbox')).toHaveValue('preset')
  })

  test('collectSupplementValues(sol) 回收：可见项写回值，隐藏项置空', async () => {
    const user = userEvent.setup()
    const onCollect = jest.fn()
    render(<SolutionHost parentField={makeParentField()} onCollect={onCollect} />)

    // 命中并录入 → 回收得到录入值，仍嵌在 supplementFields 内
    await user.click(screen.getByText('setA'))
    await user.type(screen.getByRole('textbox'), 'hello')
    await user.click(screen.getByText('collect'))
    let result = onCollect.mock.calls[onCollect.mock.calls.length - 1][0]
    expect(result.supplementFields[0].fieldValue).toBe('hello')

    // 切到不命中 → 回收隐藏项 fieldValue 置空
    await user.click(screen.getByText('setB'))
    await user.click(screen.getByText('collect'))
    result = onCollect.mock.calls[onCollect.mock.calls.length - 1][0]
    expect(result.supplementFields[0].fieldValue).toBe('')
  })
})

describe('ReviewPanel 手动受控入口 renderExtraFieldControl（值走 supplementFields[].fieldValue）', () => {
  function makeAgent() {
    return {
      agentCode: 'agent-1',
      otherConfirmationFields: [
        makeParentField({ fieldValue: 'A' }),
      ],
    }
  }

  test('父字段 fieldValue 命中→补充可见且可编辑写回 supplementFields[].fieldValue', async () => {
    const user = userEvent.setup()
    let latest = null
    render(<ExtraFieldsHost initialAgent={makeAgent()} onAgents={(a) => (latest = a)} />)

    // 命中：补充字段可见
    expect(screen.getByText('补充字段')).toBeInTheDocument()
    const input = screen.getByRole('textbox')
    expect(input).toBeInTheDocument()

    // 编辑写回 supplementFields[].fieldValue
    await user.type(input, 'x')
    await waitFor(() =>
      expect(latest[0].otherConfirmationFields[0].supplementFields[0].fieldValue).toBe('x')
    )
  })

  test('父值改为不命中→补充隐藏且 fieldValue 被清空', async () => {
    const user = userEvent.setup()
    let latest = null
    render(<ExtraFieldsHost initialAgent={makeAgent()} onAgents={(a) => (latest = a)} />)

    // 先录入补充值
    await user.type(screen.getByRole('textbox'), 'y')
    await waitFor(() =>
      expect(latest[0].otherConfirmationFields[0].supplementFields[0].fieldValue).toBe('y')
    )

    // 父值切到不命中 → 补充隐藏
    await user.click(screen.getByText('parentB'))
    await waitFor(() => expect(screen.queryByText('补充字段')).not.toBeInTheDocument())

    // 隐藏补充字段的 fieldValue 被清空
    expect(latest[0].otherConfirmationFields[0].supplementFields[0].fieldValue).toBe('')

    // 父值切回命中 → 补充重新可见（值为空）
    await user.click(screen.getByText('parentA'))
    expect(screen.getByText('补充字段')).toBeInTheDocument()
    expect(screen.getByRole('textbox')).toHaveValue('')
  })
})
