// Feature: linked-dropdown-fields, Property 1: shouldRenderSupplements 返回 true 当且仅当 hasSupplement===true 且 supplementFields 非空数组

// helpers -> locale -> @/util/shark 会引入携程服务端埋点模块（jsdom 下 setInterval().unref 不可用），
// 本用例只测纯函数 shouldRenderSupplements，与 i18n 无关，故打桩 shark 以隔离该依赖链
jest.mock('@/util/shark', () => ({ translate: (key) => key }))

import { shouldRenderSupplements } from '../helpers'

// 参考实现：与被测函数逻辑等价的独立表达
function referenceShouldRender(field) {
  return (
    field &&
    field.hasSupplement === true &&
    Array.isArray(field.supplementFields) &&
    field.supplementFields.length > 0
  )
}

// 简易随机整数
function randInt(max) {
  return Math.floor(Math.random() * max)
}

function pick(arr) {
  return arr[randInt(arr.length)]
}

// hasSupplement 生成器：true / false / 缺失 / 非布尔
const HAS_SUPPLEMENT_VARIANTS = [true, false, undefined, 'true', 1, 0, null, {}]

// supplementFields 生成器：非空数组 / 空数组 / 缺失 / 非数组
const SUPPLEMENT_FIELDS_VARIANTS = [
  [{ fieldName: 'a' }],
  [{ fieldName: 'a' }, { fieldName: 'b' }],
  [],
  undefined,
  null,
  {},
  'not-array',
  123,
]

function generateField() {
  const field = {}
  const hasVariant = pick(HAS_SUPPLEMENT_VARIANTS)
  const fieldsVariant = pick(SUPPLEMENT_FIELDS_VARIANTS)
  // 随机决定是否附带该属性，覆盖“缺失”场景
  if (!(hasVariant === undefined && Math.random() < 0.5)) {
    field.hasSupplement = hasVariant
  }
  if (!(fieldsVariant === undefined && Math.random() < 0.5)) {
    field.supplementFields = fieldsVariant
  }
  // 随机附带无关属性，模拟真实字段配置
  if (Math.random() < 0.5) field.fieldName = 'f' + randInt(1000)
  return field
}

describe('Property 1: shouldRenderSupplements 补充区渲染门控', () => {
  it('对任意生成的 field 配置，结果等价于参考实现（≥100 次迭代）', () => {
    for (let i = 0; i < 200; i++) {
      const field = generateField()
      const expected = !!referenceShouldRender(field)
      const actual = shouldRenderSupplements(field)
      expect(actual).toBe(expected)
    }
  })

  it('边界用例：旧数据无 hasSupplement / supplementFields 字段 → false', () => {
    expect(shouldRenderSupplements({})).toBe(false)
    expect(shouldRenderSupplements({ fieldName: 'x' })).toBe(false)
  })

  it('边界用例：hasSupplement true 但 supplementFields 为空数组 → false', () => {
    expect(shouldRenderSupplements({ hasSupplement: true, supplementFields: [] })).toBe(false)
  })

  it('边界用例：hasSupplement true 且 supplementFields 非空数组 → true', () => {
    expect(
      shouldRenderSupplements({ hasSupplement: true, supplementFields: [{ fieldName: 'a' }] })
    ).toBe(true)
  })

  it('边界用例：hasSupplement 非布尔真值（如字符串 true）→ false', () => {
    expect(
      shouldRenderSupplements({ hasSupplement: 'true', supplementFields: [{ fieldName: 'a' }] })
    ).toBe(false)
  })

  it('边界用例：supplementFields 为非数组（对象/字符串/null）→ false', () => {
    expect(shouldRenderSupplements({ hasSupplement: true, supplementFields: {} })).toBe(false)
    expect(shouldRenderSupplements({ hasSupplement: true, supplementFields: 'a' })).toBe(false)
    expect(shouldRenderSupplements({ hasSupplement: true, supplementFields: null })).toBe(false)
  })

  it('边界用例：field 为 null / undefined → false', () => {
    expect(shouldRenderSupplements(null)).toBe(false)
    expect(shouldRenderSupplements(undefined)).toBe(false)
  })
})
