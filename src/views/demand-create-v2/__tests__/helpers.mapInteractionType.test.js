// Feature: linked-dropdown-fields, Property 3: mapInteractionType 归一化的类别唯一确定控件类别，含 enumOptions 或枚举类且 multipleValue 时为多选

// helpers -> locale -> @/util/shark 会引入携程服务端埋点模块（jsdom 下 setInterval().unref 不可用），
// 本用例只测纯函数 mapInteractionType，与 i18n 无关，故打桩 shark 以隔离该依赖链
jest.mock('@/util/shark', () => ({ translate: (key) => key }))

import { mapInteractionType } from '../helpers'

// 命中下拉的 token（大小写不敏感）
const SELECT_TOKENS = [
  'select',
  'enum',
  'enum_select',
  'extra_select_area',
  'dropdown',
  'multiselect',
]

// 独立参考实现：与被测函数逻辑等价的独立表达
function refMapInteractionType(field) {
  const t = String(field?.interactionType || '')
    .trim()
    .toLowerCase()
  const hasEnum = Array.isArray(field?.enumOptions) && field.enumOptions.length > 0
  const multi = field?.multipleValue === true
  if (hasEnum || SELECT_TOKENS.includes(t)) {
    return multi ? 'multiSelect' : 'select'
  }
  switch (t) {
    case 'datetime':
    case 'date-time':
      return 'dateTime'
    case 'date':
    case 'date_picker':
      return 'date'
    case 'number':
    case 'integer':
    case 'int':
    case 'float':
    case 'double':
      return 'number'
    case 'text_area':
    case 'textarea':
    case 'multiline':
      return 'textarea'
    case 'text_input':
    default:
      return 'text'
  }
}

// 手写随机生成器
const TOKEN_POOL = [
  'select',
  'enum',
  'enum_select',
  'extra_select_area',
  'dropdown',
  'multiselect',
  'datetime',
  'date-time',
  'date',
  'date_picker',
  'number',
  'integer',
  'int',
  'float',
  'double',
  'text_area',
  'textarea',
  'multiline',
  'text_input',
  'unknown_token',
  '',
]

function randInt(n) {
  return Math.floor(Math.random() * n)
}

function pick(arr) {
  return arr[randInt(arr.length)]
}

// 随机改写大小写，覆盖大小写不敏感
function randCase(str) {
  return str
    .split('')
    .map((c) => (Math.random() < 0.5 ? c.toUpperCase() : c.toLowerCase()))
    .join('')
}

// 随机加前后空格，覆盖 trim
function randPad(str) {
  const pads = ['', ' ', '  ', '\t']
  return pick(pads) + str + pick(pads)
}

function genInteractionType() {
  const base = pick(TOKEN_POOL)
  switch (randInt(4)) {
    case 0:
      return base // 原样
    case 1:
      return randCase(base) // 大小写变体
    case 2:
      return randPad(base) // 前后空格
    default:
      return randPad(randCase(base)) // 大小写 + 空格
  }
}

function genMultipleValue() {
  switch (randInt(3)) {
    case 0:
      return true
    case 1:
      return false
    default:
      return undefined // 缺失
  }
}

function genEnumOptions() {
  switch (randInt(3)) {
    case 0:
      return [{ label: 'A' }, { label: 'B' }] // 非空
    case 1:
      return [] // 空
    default:
      return undefined // 缺失
  }
}

function genField() {
  const field = { interactionType: genInteractionType() }
  const mv = genMultipleValue()
  if (mv !== undefined) field.multipleValue = mv
  const opts = genEnumOptions()
  if (opts !== undefined) field.enumOptions = opts
  return field
}

describe('mapInteractionType - Property 3 (交互类型归一化驱动控件)', () => {
  it('随机 ≥100 次迭代：与独立参考实现一致（大小写/空格不敏感、枚举与多选归一）', () => {
    for (let i = 0; i < 200; i++) {
      const field = genField()
      expect(mapInteractionType(field)).toBe(refMapInteractionType(field))
    }
  })

  it('五个新 token 显式断言（enum_select / text_input / date_picker / text_area / extra_select_area）', () => {
    expect(mapInteractionType({ interactionType: 'enum_select' })).toBe('select')
    expect(mapInteractionType({ interactionType: 'enum_select', multipleValue: true })).toBe(
      'multiSelect'
    )
    expect(mapInteractionType({ interactionType: 'text_input' })).toBe('text')
    expect(mapInteractionType({ interactionType: 'date_picker' })).toBe('date')
    expect(mapInteractionType({ interactionType: 'text_area' })).toBe('textarea')
    expect(mapInteractionType({ interactionType: 'extra_select_area' })).toBe('select')
    expect(mapInteractionType({ interactionType: 'extra_select_area', multipleValue: true })).toBe(
      'multiSelect'
    )
  })

  it('有非空 enumOptions 时无论 token 均为下拉，multipleValue 决定单/多选', () => {
    const opts = [{ label: 'A' }]
    expect(mapInteractionType({ interactionType: 'text_input', enumOptions: opts })).toBe('select')
    expect(
      mapInteractionType({ interactionType: 'date_picker', enumOptions: opts, multipleValue: true })
    ).toBe('multiSelect')
  })

  it('大小写与前后空格不敏感', () => {
    expect(mapInteractionType({ interactionType: '  ENUM_Select ' })).toBe('select')
    expect(mapInteractionType({ interactionType: 'TEXT_Area' })).toBe('textarea')
    expect(mapInteractionType({ interactionType: ' Date_Picker ' })).toBe('date')
  })

  it('缺失/未知 token 归一为 text', () => {
    expect(mapInteractionType({})).toBe('text')
    expect(mapInteractionType({ interactionType: 'unknown_token' })).toBe('text')
    expect(mapInteractionType(null)).toBe('text')
  })
})
