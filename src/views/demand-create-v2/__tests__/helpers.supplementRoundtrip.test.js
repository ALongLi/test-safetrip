// Feature: linked-dropdown-fields, Property 7: buildSupplementInitValues 后以可见父值经 collectSupplementValues 回收，fieldValue 语义等价且始终嵌在 supplementFields 内

jest.mock('@/util/shark', () => ({ translate: (key) => key }))

import dayjs from 'dayjs'
import {
  buildSupplementInitValues,
  collectSupplementValues,
  getSupplementFormName,
  mapInteractionType,
} from '../helpers'

// 让全部补充字段命中的固定父值
const PARENT_MATCH = 'MATCH'
const ENUM_POOL = ['甲', '乙', '丙', '丁']

function randInt(n) {
  return Math.floor(Math.random() * n)
}

function pick(arr) {
  return arr[randInt(arr.length)]
}

function randStr() {
  return Math.random().toString(36).slice(2, 8)
}

// 生成规范化的日期字符串（'YYYY-MM-DD HH:mm:ss'），保证 dayjs 往返稳定
function randDateStr() {
  const base = Date.UTC(2000, 0, 1)
  const ts = base + randInt(20 * 365 * 24 * 3600) * 1000
  return dayjs(ts).format('YYYY-MM-DD HH:mm:ss')
}

// 随机生成一个补充字段（覆盖 文本/枚举/多选/日期字符串 等类型）
function genSupplement(idx) {
  const fieldName = `sup_${idx}_${randStr()}`
  const base = {
    fieldName,
    fieldLabel: `补充${idx}`,
    supplementLogic: { triggerFieldName: 'parent', triggerValue: [PARENT_MATCH], matchMode: 'contains' },
  }
  switch (randInt(6)) {
    case 0:
      // 单选下拉：字符串值
      return {
        ...base,
        interactionType: 'enum_select',
        enumOptions: ENUM_POOL.map((l) => ({ label: l })),
        fieldValue: pick(ENUM_POOL),
      }
    case 1: {
      // 多选下拉：数组值
      const len = 1 + randInt(3)
      const arr = []
      for (let i = 0; i < len; i++) arr.push(pick(ENUM_POOL))
      return {
        ...base,
        interactionType: 'extra_select_area',
        multipleValue: true,
        enumOptions: ENUM_POOL.map((l) => ({ label: l })),
        fieldValue: arr,
      }
    }
    case 2:
      // 单行文本：字符串
      return { ...base, interactionType: 'text_input', fieldValue: randStr() }
    case 3:
      // 多行文本：对象（经 JSON.stringify 往返为字符串）
      return {
        ...base,
        interactionType: 'text_area',
        fieldValue: { a: randStr(), b: randInt(100) },
      }
    case 4:
      // 日期
      return { ...base, interactionType: 'date_picker', fieldValue: randDateStr() }
    default:
      // 日期时间
      return { ...base, interactionType: 'datetime', fieldValue: randDateStr() }
  }
}

// 独立计算每个补充字段回收后应有的语义等价 fieldValue
function expectedRoundtrip(sup) {
  const type = mapInteractionType(sup)
  const v = sup.fieldValue
  if (type === 'date' || type === 'dateTime') {
    if (!v) return ''
    const d = dayjs(v)
    return d.isValid() ? d.format('YYYY-MM-DD HH:mm:ss') : ''
  }
  if ((type === 'text' || type === 'textarea') && v && typeof v === 'object') {
    return JSON.stringify(v)
  }
  return v === undefined ? '' : v
}

function genParentField() {
  const count = 1 + randInt(5)
  const supplementFields = []
  for (let i = 0; i < count; i++) supplementFields.push(genSupplement(i))
  return {
    fieldName: `parent_${randStr()}`,
    fieldLabel: '父字段',
    hasSupplement: true,
    supplementFields,
  }
}

describe('build/collect 往返 - Property 7 (补充值回填往返一致)', () => {
  it('随机 ≥100 次迭代：可见补充字段回收后 fieldValue 与初始语义等价且嵌在 supplementFields 内', () => {
    for (let iter = 0; iter < 150; iter++) {
      const prefix = pick(['req', 'sol'])
      const parentField = genParentField()

      // 回显：fieldValue -> 表单值
      const formValues = buildSupplementInitValues(prefix, parentField)

      // 回收：表单值 -> supplementFields[].fieldValue（父值使全部补充字段可见）
      const collected = collectSupplementValues(prefix, parentField, formValues, PARENT_MATCH)

      // 结构：补充值嵌在返回父字段的 supplementFields 内
      expect(Array.isArray(collected.supplementFields)).toBe(true)
      expect(collected.supplementFields).toHaveLength(parentField.supplementFields.length)

      // 返回对象不含 extraFields 平铺键（形如 `${prefix}_${parent}__${sup}`）
      const flatKeys = parentField.supplementFields.map((sup) =>
        getSupplementFormName(prefix, parentField.fieldName, sup.fieldName)
      )
      flatKeys.forEach((k) => {
        expect(Object.prototype.hasOwnProperty.call(collected, k)).toBe(false)
      })

      parentField.supplementFields.forEach((sup, i) => {
        const back = collected.supplementFields[i]
        expect(back.fieldName).toBe(sup.fieldName)
        expect(back.fieldValue).toEqual(expectedRoundtrip(sup))
      })
    }
  })
})
