// Feature: linked-dropdown-fields, Property 2: isSupplementVisible 按 matchMode 分派——contains 时父值规范化数组与 triggerValue 非空交集为 true，equals 时父值集合与 triggerValue 集合严格相等为 true，空值/空 triggerValue 两模式均为 false

jest.mock('@/util/shark', () => ({ translate: (key) => key }))

import { isSupplementVisible } from '../helpers'

// 独立参考实现：集合交集 / 集合相等，不区分顺序
function refVisible(parentValue, triggers, matchMode) {
  if (!Array.isArray(triggers) || triggers.length === 0) return false
  if (parentValue === null || parentValue === undefined) return false
  const selected = Array.isArray(parentValue) ? parentValue : [parentValue]
  if (selected.length === 0) return false
  const mode = matchMode === 'equals' ? 'equals' : 'contains'
  if (mode === 'equals') {
    const selSet = new Set(selected)
    const trigSet = new Set(triggers)
    if (selSet.size !== trigSet.size) return false
    return [...selSet].every((v) => trigSet.has(v))
  }
  return selected.some((v) => triggers.includes(v))
}

// 手写随机生成器
const POOL = ['A', 'B', 'C', 'D', 'E']

function randInt(n) {
  return Math.floor(Math.random() * n)
}

function pick(arr) {
  return arr[randInt(arr.length)]
}

function randValues(minLen) {
  const len = minLen + randInt(3)
  const out = []
  for (let i = 0; i < len; i++) out.push(pick(POOL))
  return out
}

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function genParentValue() {
  switch (randInt(5)) {
    case 0:
      return pick(POOL) // 单值字符串
    case 1: {
      // 多选数组（含重复/乱序）
      const base = randValues(1)
      return shuffle(base.concat(pick(POOL)))
    }
    case 2:
      return null
    case 3:
      return undefined
    default:
      return [] // 空数组
  }
}

function genTriggerValue() {
  switch (randInt(3)) {
    case 0:
      return [pick(POOL)] // 单元素
    case 1:
      return shuffle(randValues(2)) // 多元素
    default:
      return [] // 空数组
  }
}

function genMatchMode() {
  switch (randInt(3)) {
    case 0:
      return 'contains'
    case 1:
      return 'equals'
    default:
      return undefined // 缺失兜底
  }
}

describe('isSupplementVisible - Property 2 (matchMode 显隐判定)', () => {
  it('随机 ≥100 次迭代：与独立参考实现一致（contains 交集 / equals 集合相等 / 空值恒 false）', () => {
    for (let i = 0; i < 200; i++) {
      const parentValue = genParentValue()
      const triggerValue = genTriggerValue()
      const matchMode = genMatchMode()
      const supplementField = { supplementLogic: { triggerValue, matchMode } }
      const actual = isSupplementVisible(parentValue, supplementField)
      const expected = refVisible(parentValue, triggerValue, matchMode)
      expect(actual).toBe(expected)
    }
  })

  it('equals：多选乱序相等 -> true', () => {
    const field = { supplementLogic: { triggerValue: ['A', 'B', 'C'], matchMode: 'equals' } }
    expect(isSupplementVisible(['C', 'A', 'B'], field)).toBe(true)
    // 含重复但集合相等仍为 true
    expect(isSupplementVisible(['B', 'A', 'C', 'A'], field)).toBe(true)
  })

  it('equals：集合不相等（多/少元素）-> false', () => {
    const field = { supplementLogic: { triggerValue: ['A', 'B'], matchMode: 'equals' } }
    expect(isSupplementVisible(['A'], field)).toBe(false)
    expect(isSupplementVisible(['A', 'B', 'C'], field)).toBe(false)
  })

  it('contains：命中任一 -> true，无交集 -> false', () => {
    const field = { supplementLogic: { triggerValue: ['A', 'B'], matchMode: 'contains' } }
    expect(isSupplementVisible('A', field)).toBe(true)
    expect(isSupplementVisible(['C', 'B'], field)).toBe(true)
    expect(isSupplementVisible(['C', 'D'], field)).toBe(false)
  })

  it('matchMode 缺失时按 contains 兜底', () => {
    const field = { supplementLogic: { triggerValue: ['A'] } }
    expect(isSupplementVisible(['A', 'B'], field)).toBe(true)
    expect(isSupplementVisible(['B'], field)).toBe(false)
  })

  it('空值/空 triggerValue 两模式均为 false', () => {
    const containsField = { supplementLogic: { triggerValue: ['A'], matchMode: 'contains' } }
    const equalsField = { supplementLogic: { triggerValue: ['A'], matchMode: 'equals' } }
    const emptyTrigContains = { supplementLogic: { triggerValue: [], matchMode: 'contains' } }
    const emptyTrigEquals = { supplementLogic: { triggerValue: [], matchMode: 'equals' } }
    ;[containsField, equalsField].forEach((f) => {
      expect(isSupplementVisible(null, f)).toBe(false)
      expect(isSupplementVisible(undefined, f)).toBe(false)
      expect(isSupplementVisible([], f)).toBe(false)
    })
    expect(isSupplementVisible('A', emptyTrigContains)).toBe(false)
    expect(isSupplementVisible(['A'], emptyTrigEquals)).toBe(false)
  })
})
