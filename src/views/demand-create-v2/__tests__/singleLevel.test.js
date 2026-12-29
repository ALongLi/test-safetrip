// Feature: linked-dropdown-fields, Requirement 9.3: 只支持父->补充一层联动，补充字段自身的 supplementFields 被忽略

jest.mock('@/util/shark', () => ({ translate: (key) => key }))

import {
  buildSupplementInitValues,
  collectSupplementValues,
  getSupplementList,
  getSupplementFormName,
} from '../helpers'

// 构造一个父字段，其补充字段 sup 自身也带 hasSupplement + 嵌套 supplementFields（孙级）
function genParentWithGrandchild() {
  const grandchild = {
    fieldName: 'grand',
    fieldLabel: '孙级字段',
    interactionType: 'text_input',
    fieldValue: '孙级原值',
    supplementLogic: { triggerFieldName: 'sup', triggerValue: ['触发'], matchMode: 'contains' },
  }
  const sup = {
    fieldName: 'sup',
    fieldLabel: '补充字段',
    interactionType: 'text_input',
    fieldValue: '补充原值',
    supplementLogic: { triggerFieldName: 'parent', triggerValue: ['开'], matchMode: 'contains' },
    // 补充字段自身携带联动配置与孙级 supplementFields
    hasSupplement: true,
    supplementFields: [grandchild],
  }
  return {
    fieldName: 'parent',
    fieldLabel: '父字段',
    interactionType: 'enum_select',
    hasSupplement: true,
    supplementFields: [sup],
  }
}

describe('一层联动约束 - Requirement 9.3 (补充字段自身的 supplementFields 被忽略)', () => {
  it('getSupplementList 只返回直接一层补充字段，不下钻孙级', () => {
    const parentField = genParentWithGrandchild()
    const list = getSupplementList(parentField)
    expect(list).toHaveLength(1)
    expect(list[0].fieldName).toBe('sup')
    // 直接一层里不含孙级字段
    expect(list.some((f) => f.fieldName === 'grand')).toBe(false)
  })

  it('buildSupplementInitValues 只生成父->补充一层的键，不含任何孙级键', () => {
    const prefix = 'req'
    const parentField = genParentWithGrandchild()
    const values = buildSupplementInitValues(prefix, parentField)

    // 只有父->补充一层键
    const supKey = getSupplementFormName(prefix, parentField.fieldName, 'sup')
    expect(Object.keys(values)).toEqual([supKey])
    expect(values[supKey]).toBe('补充原值')

    // 不递归：不出现任何孙级键（sup 作为父名的键、或 grand 结尾的键）
    const grandUnderSup = getSupplementFormName(prefix, 'sup', 'grand')
    expect(Object.prototype.hasOwnProperty.call(values, grandUnderSup)).toBe(false)
    Object.keys(values).forEach((k) => {
      expect(k.endsWith('__grand')).toBe(false)
    })
  })

  it('collectSupplementValues 只回收 sup.fieldValue，不遍历 sup 的孙级 supplementFields', () => {
    const prefix = 'req'
    const parentField = genParentWithGrandchild()
    const supKey = getSupplementFormName(prefix, parentField.fieldName, 'sup')

    // 父值命中，使 sup 可见；表单里给 sup 新值，同时故意混入一个孙级键
    const formValues = {
      [supKey]: '补充新值',
      [getSupplementFormName(prefix, 'sup', 'grand')]: '孙级新值',
    }
    const collected = collectSupplementValues(prefix, parentField, formValues, '开')

    expect(collected.supplementFields).toHaveLength(1)
    const back = collected.supplementFields[0]
    // 回收只设置 sup.fieldValue
    expect(back.fieldName).toBe('sup')
    expect(back.fieldValue).toBe('补充新值')

    // 孙级 supplementFields 原样保留，未被当作联动处理（fieldValue 未被回收改写）
    expect(Array.isArray(back.supplementFields)).toBe(true)
    expect(back.supplementFields).toHaveLength(1)
    expect(back.supplementFields[0].fieldName).toBe('grand')
    expect(back.supplementFields[0].fieldValue).toBe('孙级原值')
  })
})
