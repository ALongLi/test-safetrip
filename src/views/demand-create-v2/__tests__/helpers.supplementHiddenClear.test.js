// Feature: linked-dropdown-fields, Property 8: 当父值使补充字段不可见时 collectSupplementValues 回收后 fieldValue 恒为空

jest.mock('@/util/shark', () => ({ translate: (key) => key }))

import { collectSupplementValues, getSupplementFormName } from '../helpers'

// 触发值取自该池；父值取自与其不相交的另一池，保证 contains/equals 两模式均不命中
const TRIGGER_POOL = ['A', 'B', 'C', 'D']
const MISS_POOL = ['X', 'Y', 'Z', 'W']

function randInt(n) {
  return Math.floor(Math.random() * n)
}

function pick(arr) {
  return arr[randInt(arr.length)]
}

function randSubset(pool, minLen) {
  const len = minLen + randInt(pool.length - minLen + 1)
  const out = []
  for (let i = 0; i < len; i++) out.push(pick(pool))
  return out
}

function genMatchMode() {
  switch (randInt(3)) {
    case 0:
      return 'contains'
    case 1:
      return 'equals'
    default:
      return undefined // 缺失兜底 -> contains
  }
}

// 生成一个不命中触发值的父值（与 TRIGGER_POOL 不相交）
function genMissParentValue() {
  switch (randInt(3)) {
    case 0:
      return pick(MISS_POOL) // 单值
    case 1:
      return randSubset(MISS_POOL, 1) // 多选数组
    default:
      return pick(MISS_POOL)
  }
}

// 生成任意表单值（可见时才会被采纳；这里用于验证隐藏项仍被清空）
function genFormValue() {
  switch (randInt(6)) {
    case 0:
      return pick(TRIGGER_POOL)
    case 1:
      return randSubset(TRIGGER_POOL, 1)
    case 2:
      return randInt(1000)
    case 3:
      return '任意文本' + randInt(100)
    case 4:
      return { nested: pick(TRIGGER_POOL) }
    default:
      return { format: () => '2024-01-01 00:00:00' } // 伪 dayjs
  }
}

const TYPES = [
  'enum_select',
  'text_input',
  'date_picker',
  'text_area',
  'extra_select_area',
]

function genSupplement(idx) {
  return {
    fieldName: 'sup' + idx,
    fieldLabel: '补充' + idx,
    interactionType: pick(TYPES),
    required: randInt(2) === 0,
    supplementLogic: {
      triggerFieldName: 'parent',
      triggerValue: randSubset(TRIGGER_POOL, 1),
      matchMode: genMatchMode(),
    },
  }
}

describe('collectSupplementValues - Property 8 (隐藏补充字段值被清空)', () => {
  it('随机 ≥100 次迭代：父值不命中时所有补充字段回收后 fieldValue 恒为空', () => {
    const prefix = 'req'
    for (let i = 0; i < 150; i++) {
      const supCount = 1 + randInt(4)
      const supplementFields = []
      for (let s = 0; s < supCount; s++) supplementFields.push(genSupplement(s))
      const parentField = { fieldName: 'parent', supplementFields }
      const parentValue = genMissParentValue()

      // 表单里对每个补充字段名塞入任意值
      const values = {}
      supplementFields.forEach((sup) => {
        const name = getSupplementFormName(prefix, parentField.fieldName, sup.fieldName)
        values[name] = genFormValue()
      })

      const result = collectSupplementValues(prefix, parentField, values, parentValue)

      expect(result.supplementFields).toHaveLength(supCount)
      result.supplementFields.forEach((sup) => {
        expect(sup.fieldValue).toBe('')
      })
      // 嵌套结构保持，未平铺到 extraFields
      expect(result.fieldName).toBe('parent')
    }
  })

  it('混合场景：可见项保留值、隐藏项被清空', () => {
    const prefix = 'req'
    const parentField = {
      fieldName: 'parent',
      supplementFields: [
        {
          fieldName: 'visibleSup',
          interactionType: 'text_input',
          supplementLogic: { triggerValue: ['A'], matchMode: 'contains' },
        },
        {
          fieldName: 'hiddenSup',
          interactionType: 'text_input',
          supplementLogic: { triggerValue: ['B'], matchMode: 'contains' },
        },
      ],
    }
    // 父值命中 visibleSup（A），不命中 hiddenSup（B）
    const parentValue = 'A'
    const values = {
      [getSupplementFormName(prefix, 'parent', 'visibleSup')]: '保留的值',
      [getSupplementFormName(prefix, 'parent', 'hiddenSup')]: '应被清空的值',
    }

    const result = collectSupplementValues(prefix, parentField, values, parentValue)
    const visible = result.supplementFields.find((s) => s.fieldName === 'visibleSup')
    const hidden = result.supplementFields.find((s) => s.fieldName === 'hiddenSup')

    expect(visible.fieldValue).toBe('保留的值')
    expect(hidden.fieldValue).toBe('')
  })
})
