// Feature: linked-dropdown-fields, Property 9: getSupplementRules 含必填规则当且仅当 visible===true 且 required===true

jest.mock('@/util/shark', () => ({ translate: (key) => key }))

import { getSupplementRules } from '../helpers'

// 独立参考实现：仅 visible === true 且 field.required === true 才返回必填规则
function refRules(field, visible, msg) {
  if (visible === true && field?.required === true) {
    return [{ required: true, message: msg }]
  }
  return []
}

function randInt(n) {
  return Math.floor(Math.random() * n)
}

// required 取值覆盖：true / false / 缺失 / 非布尔（字符串/数字/null/undefined）
function genRequired() {
  switch (randInt(6)) {
    case 0:
      return { required: true }
    case 1:
      return { required: false }
    case 2:
      return {} // 缺失
    case 3:
      return { required: 'true' } // 非布尔字符串
    case 4:
      return { required: 1 } // 非布尔数字
    default:
      return { required: null }
  }
}

// visible 覆盖 true / false（属性判定仅 true 生效）
function genVisible() {
  return randInt(2) === 0
}

describe('getSupplementRules - Property 9 (必填校验按可见性与 required 门控)', () => {
  it('随机 ≥100 次迭代：与独立参考实现一致', () => {
    for (let i = 0; i < 200; i++) {
      const field = genRequired()
      const visible = genVisible()
      const msg = '必填提示' + randInt(1000)
      expect(getSupplementRules(field, visible, msg)).toEqual(refRules(field, visible, msg))
    }
  })

  it('visible=true 且 required=true：返回必填规则且 message 正确', () => {
    const rules = getSupplementRules({ required: true }, true, '请填写')
    expect(rules).toEqual([{ required: true, message: '请填写' }])
  })

  it('visible=false 且 required=true：返回 []', () => {
    expect(getSupplementRules({ required: true }, false, '请填写')).toEqual([])
  })

  it('visible=true 且 required=false：返回 []', () => {
    expect(getSupplementRules({ required: false }, true, '请填写')).toEqual([])
  })

  it('visible=true 且 required 缺失：返回 []', () => {
    expect(getSupplementRules({}, true, '请填写')).toEqual([])
  })

  it('visible=true 且 required 非布尔（"true" 字符串）：返回 []', () => {
    expect(getSupplementRules({ required: 'true' }, true, '请填写')).toEqual([])
  })

  it('field 为 null/undefined：返回 []', () => {
    expect(getSupplementRules(null, true, '请填写')).toEqual([])
    expect(getSupplementRules(undefined, true, '请填写')).toEqual([])
  })
})
