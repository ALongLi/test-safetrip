// Feature: linked-dropdown-fields, Property 5: getSupplementOptions 的 value 恒为中文 label，显示文案英文取 labelEn（缺失回退 label）中文取 label

jest.mock('@/util/shark', () => ({ translate: (key) => key }))

import { getSupplementOptions } from '../helpers'

// 独立参考实现：对齐 getFieldOptions 实际逻辑
// value 恒为中文 label；显示文案先按语言取，再 || o.label || o.labelEn || '' 兜底
function refOptions(field, isEn) {
  const opts = Array.isArray(field?.enumOptions) ? field.enumOptions : []
  return opts.map((o) => ({
    value: o.label,
    label: (isEn ? o.labelEn : o.label) || o.label || o.labelEn || '',
  }))
}

// 手写随机生成器
function randInt(n) {
  return Math.floor(Math.random() * n)
}

// 生成 label / labelEn 的 {存在, 缺失, 空串} 三种状态
function genText(prefix) {
  switch (randInt(3)) {
    case 0:
      return prefix + randInt(1000) // 存在
    case 1:
      return '' // 空串
    default:
      return undefined // 缺失
  }
}

function genOption() {
  const o = {}
  const labelState = randInt(3)
  const labelEnState = randInt(3)
  if (labelState !== 2) o.label = labelState === 1 ? '' : 'zh' + randInt(1000)
  if (labelEnState !== 2) o.labelEn = labelEnState === 1 ? '' : 'en' + randInt(1000)
  return o
}

// enumOptions 的 {非空, 空, 缺失/非数组} 组合
function genEnumOptions() {
  switch (randInt(4)) {
    case 0: {
      const len = 1 + randInt(4)
      const arr = []
      for (let i = 0; i < len; i++) arr.push(genOption())
      return arr // 非空数组
    }
    case 1:
      return [] // 空数组
    case 2:
      return undefined // 缺失
    default:
      return 'not-an-array' // 非数组
  }
}

describe('getSupplementOptions - Property 5 (语言相关的选项文案)', () => {
  it('随机 ≥100 次迭代：与独立参考实现一致（value 恒为中文 label，显示按语言 + 兜底）', () => {
    for (let i = 0; i < 200; i++) {
      const enumOptions = genEnumOptions()
      const isEn = randInt(2) === 0
      const field = { enumOptions }
      const actual = getSupplementOptions(field, isEn)
      const expected = refOptions(field, isEn)
      expect(actual).toEqual(expected)
    }
  })

  it('value 恒等于中文 label（o.label）', () => {
    const field = {
      enumOptions: [
        { label: '中文A', labelEn: 'enA' },
        { label: '中文B', labelEn: 'enB' },
      ],
    }
    expect(getSupplementOptions(field, true).map((o) => o.value)).toEqual(['中文A', '中文B'])
    expect(getSupplementOptions(field, false).map((o) => o.value)).toEqual(['中文A', '中文B'])
  })

  it('英文模式取 labelEn，缺失/空串回退 label', () => {
    const field = {
      enumOptions: [
        { label: '中文A', labelEn: 'enA' },
        { label: '中文B' }, // labelEn 缺失
        { label: '中文C', labelEn: '' }, // labelEn 空串
      ],
    }
    expect(getSupplementOptions(field, true).map((o) => o.label)).toEqual(['enA', '中文B', '中文C'])
  })

  it('中文模式取 label', () => {
    const field = {
      enumOptions: [
        { label: '中文A', labelEn: 'enA' },
        { label: '中文B', labelEn: 'enB' },
      ],
    }
    expect(getSupplementOptions(field, false).map((o) => o.label)).toEqual(['中文A', '中文B'])
  })

  it('label 缺失时英文/中文均回退 labelEn', () => {
    const field = { enumOptions: [{ labelEn: 'enOnly' }] }
    expect(getSupplementOptions(field, true)).toEqual([{ value: undefined, label: 'enOnly' }])
    expect(getSupplementOptions(field, false)).toEqual([{ value: undefined, label: 'enOnly' }])
  })

  it('非数组 enumOptions 返回 []', () => {
    expect(getSupplementOptions({ enumOptions: undefined }, true)).toEqual([])
    expect(getSupplementOptions({ enumOptions: null }, false)).toEqual([])
    expect(getSupplementOptions({ enumOptions: 'x' }, true)).toEqual([])
    expect(getSupplementOptions({}, false)).toEqual([])
    expect(getSupplementOptions(undefined, true)).toEqual([])
  })

  it('空数组 enumOptions 返回 []', () => {
    expect(getSupplementOptions({ enumOptions: [] }, true)).toEqual([])
    expect(getSupplementOptions({ enumOptions: [] }, false)).toEqual([])
  })
})
