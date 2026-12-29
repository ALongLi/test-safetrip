// Feature: linked-dropdown-fields, Property 4: getSupplementLabel 英文取 fieldLabelEn（缺失回退 fieldLabel/fieldName），中文取 fieldLabel；父/补充字段共用同套命名

jest.mock('@/util/shark', () => ({ translate: (key) => key }))

import { getSupplementLabel } from '../helpers'

// 独立参考实现：对齐 getFieldLabel 实际逻辑
// getFieldLabel(field, isEn) = (isEn ? field.fieldLabelEn : field.fieldLabel) || field.fieldLabel || field.fieldName || ''
function refLabel(field, isEn) {
  if (!field) return ''
  return (isEn ? field.fieldLabelEn : field.fieldLabel) || field.fieldLabel || field.fieldName || ''
}

// 手写随机生成器：每个属性取 {存在, 缺失, 空字符串} 三态
function randInt(n) {
  return Math.floor(Math.random() * n)
}

// 0 -> 存在具体值；1 -> 缺失（不设置该键）；2 -> 空字符串
function genProp(obj, key, value) {
  switch (randInt(3)) {
    case 0:
      obj[key] = value
      break
    case 1:
      break // 缺失
    default:
      obj[key] = ''
  }
}

function genField() {
  const field = {}
  genProp(field, 'fieldLabel', 'CN标签' + randInt(1000))
  genProp(field, 'fieldLabelEn', 'EnLabel' + randInt(1000))
  genProp(field, 'fieldName', 'field_' + randInt(1000))
  return field
}

function genIsEn() {
  return randInt(2) === 0
}

describe('getSupplementLabel - Property 4 (语言相关的标签选择)', () => {
  it('随机 ≥100 次迭代：与独立参考实现一致（委托 getFieldLabel）', () => {
    for (let i = 0; i < 200; i++) {
      const field = genField()
      const isEn = genIsEn()
      expect(getSupplementLabel(field, isEn)).toBe(refLabel(field, isEn))
    }
  })

  it('英文：优先取 fieldLabelEn', () => {
    const field = { fieldLabel: '名称', fieldLabelEn: 'Name', fieldName: 'name' }
    expect(getSupplementLabel(field, true)).toBe('Name')
  })

  it('英文缺 fieldLabelEn：回退 fieldLabel', () => {
    const field = { fieldLabel: '名称', fieldName: 'name' }
    expect(getSupplementLabel(field, true)).toBe('名称')
  })

  it('英文缺 fieldLabelEn 且缺 fieldLabel：回退 fieldName', () => {
    const field = { fieldName: 'name' }
    expect(getSupplementLabel(field, true)).toBe('name')
  })

  it('英文 fieldLabelEn 为空字符串：回退 fieldLabel', () => {
    const field = { fieldLabelEn: '', fieldLabel: '名称', fieldName: 'name' }
    expect(getSupplementLabel(field, true)).toBe('名称')
  })

  it('中文：取 fieldLabel', () => {
    const field = { fieldLabel: '名称', fieldLabelEn: 'Name', fieldName: 'name' }
    expect(getSupplementLabel(field, false)).toBe('名称')
  })

  it('中文缺 fieldLabel：回退 fieldName（忽略 fieldLabelEn）', () => {
    const field = { fieldLabelEn: 'Name', fieldName: 'name' }
    expect(getSupplementLabel(field, false)).toBe('name')
  })

  it('中文 fieldLabel 为空字符串：回退 fieldName', () => {
    const field = { fieldLabel: '', fieldName: 'name' }
    expect(getSupplementLabel(field, false)).toBe('name')
  })

  it('全部缺失/为空：返回空字符串', () => {
    expect(getSupplementLabel({}, true)).toBe('')
    expect(getSupplementLabel({}, false)).toBe('')
    expect(getSupplementLabel({ fieldLabel: '', fieldLabelEn: '', fieldName: '' }, true)).toBe('')
    expect(getSupplementLabel({ fieldLabel: '', fieldLabelEn: '', fieldName: '' }, false)).toBe('')
  })
})
