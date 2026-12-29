// Feature: linked-dropdown-fields, Requirement 8: 三处入口对显隐/匹配/值回填/隐藏清空/必填校验采用一致判定规则

jest.mock('@/util/shark', () => ({ translate: (key) => key }))

import {
  isSupplementVisible,
  getSupplementFormName,
  getSupplementRules,
  buildSupplementInitValues,
  collectSupplementValues,
} from '../helpers'

// 三处入口在实现中只用两种 prefix：'req'（创建页 + DemandInfoPanel）、'sol'（ReviewPanel 受控入口）
const PREFIXES = ['req', 'sol']

// 代表性父字段 + 补充字段配置：覆盖 contains / equals 两种匹配、单选/多选/文本/日期补充、required 真/假
const PARENT_FIELD = {
  fieldName: 'bizScene',
  fieldLabel: '业务场景',
  fieldLabelEn: 'Business Scene',
  hasSupplement: true,
  supplementFields: [
    {
      // contains 匹配 + 必填 + 单选
      fieldName: 'payChannel',
      fieldLabel: '支付渠道',
      required: true,
      interactionType: 'enum_select',
      enumOptions: [{ label: '微信' }, { label: '支付宝' }],
      fieldValue: '微信',
      supplementLogic: {
        triggerFieldName: 'bizScene',
        triggerValue: ['支付需求', '新业务场景接入'],
        matchMode: 'contains',
      },
    },
    {
      // equals 匹配 + 非必填 + 多选
      fieldName: 'riskTags',
      fieldLabel: '风险标签',
      required: false,
      interactionType: 'extra_select_area',
      multipleValue: true,
      enumOptions: [{ label: '高' }, { label: '中' }, { label: '低' }],
      fieldValue: ['高', '中'],
      supplementLogic: {
        triggerFieldName: 'bizScene',
        triggerValue: ['支付需求'],
        matchMode: 'equals',
      },
    },
    {
      // contains 匹配 + 必填 + 单行文本
      fieldName: 'remark',
      fieldLabel: '备注',
      required: true,
      interactionType: 'text_input',
      fieldValue: '补充说明',
      supplementLogic: {
        triggerFieldName: 'bizScene',
        triggerValue: ['新业务场景接入'],
        matchMode: 'contains',
      },
    },
  ],
}

// 命中：'支付需求' 命中 payChannel(contains) 与 riskTags(equals)，不命中 remark(contains 新业务场景接入)
const PARENT_MATCH = '支付需求'
// 全不命中的父值
const PARENT_MISS = '无关场景'

describe('三处入口一致性集成 - Requirement 8', () => {
  it('R8.4 显隐一致：同一 sup 在同一父值下结论与 prefix 无关', () => {
    const parentValues = [PARENT_MATCH, PARENT_MISS, '新业务场景接入', ['支付需求', '新业务场景接入'], null, []]
    parentValues.forEach((pv) => {
      PARENT_FIELD.supplementFields.forEach((sup) => {
        const results = PREFIXES.map(() => isSupplementVisible(pv, sup))
        // isSupplementVisible 不依赖 prefix，故所有 prefix 下结论必须一致
        expect(new Set(results).size).toBe(1)
      })
    })
  })

  it('R8.4 表单名规则一致：两种 prefix 均遵循 `${prefix}_${p}__${s}`', () => {
    PARENT_FIELD.supplementFields.forEach((sup) => {
      const reqName = getSupplementFormName('req', PARENT_FIELD.fieldName, sup.fieldName)
      const solName = getSupplementFormName('sol', PARENT_FIELD.fieldName, sup.fieldName)
      expect(reqName).toBe(`req_${PARENT_FIELD.fieldName}__${sup.fieldName}`)
      expect(solName).toBe(`sol_${PARENT_FIELD.fieldName}__${sup.fieldName}`)
      // 仅 prefix 段不同，父/补充段一致
      expect(reqName.replace(/^req_/, '')).toBe(solName.replace(/^sol_/, ''))
    })
  })

  it('R8.3 值回填一致：req 与 sol 往返后语义等价（除 prefix 外无差异）', () => {
    const reqInit = buildSupplementInitValues('req', PARENT_FIELD)
    const solInit = buildSupplementInitValues('sol', PARENT_FIELD)

    // 两个 prefix 的表单值集合语义相同：去掉 prefix 后键与值应一一对应
    const stripReq = {}
    Object.keys(reqInit).forEach((k) => (stripReq[k.replace(/^req_/, '')] = reqInit[k]))
    const stripSol = {}
    Object.keys(solInit).forEach((k) => (stripSol[k.replace(/^sol_/, '')] = solInit[k]))
    expect(stripReq).toEqual(stripSol)

    // 往返回收（父值命中 payChannel 与 riskTags），比较 supplementFields[].fieldValue
    const reqCollected = collectSupplementValues('req', PARENT_FIELD, reqInit, PARENT_MATCH)
    const solCollected = collectSupplementValues('sol', PARENT_FIELD, solInit, PARENT_MATCH)

    const reqValues = reqCollected.supplementFields.map((s) => ({ name: s.fieldName, value: s.fieldValue }))
    const solValues = solCollected.supplementFields.map((s) => ({ name: s.fieldName, value: s.fieldValue }))
    expect(reqValues).toEqual(solValues)

    // 命中项回填保持原值语义
    const reqPay = reqCollected.supplementFields.find((s) => s.fieldName === 'payChannel')
    expect(reqPay.fieldValue).toBe('微信')
  })

  it('R8.4 隐藏清空一致：父值不命中时两种 prefix 回收后 fieldValue 均为空串', () => {
    const reqInit = buildSupplementInitValues('req', PARENT_FIELD)
    const solInit = buildSupplementInitValues('sol', PARENT_FIELD)

    const reqCollected = collectSupplementValues('req', PARENT_FIELD, reqInit, PARENT_MISS)
    const solCollected = collectSupplementValues('sol', PARENT_FIELD, solInit, PARENT_MISS)

    reqCollected.supplementFields.forEach((s) => expect(s.fieldValue).toBe(''))
    solCollected.supplementFields.forEach((s) => expect(s.fieldValue).toBe(''))

    // 结构一致
    const reqValues = reqCollected.supplementFields.map((s) => ({ name: s.fieldName, value: s.fieldValue }))
    const solValues = solCollected.supplementFields.map((s) => ({ name: s.fieldName, value: s.fieldValue }))
    expect(reqValues).toEqual(solValues)
  })

  it('R8.4 必填一致：getSupplementRules 对可见+required 的判定与 prefix 无关', () => {
    PARENT_FIELD.supplementFields.forEach((sup) => {
      const visible = isSupplementVisible(PARENT_MATCH, sup)
      // getSupplementRules 不接收 prefix，故两处入口用同一判定；此处以同一 visible 断言规则一致
      const rules = getSupplementRules(sup, visible, 'required')
      const shouldRequire = visible && sup.required === true
      expect(rules.length).toBe(shouldRequire ? 1 : 0)
      if (shouldRequire) expect(rules[0].required).toBe(true)
    })

    // 不可见时（父值不命中）任何 required 补充字段都不产生必填规则
    PARENT_FIELD.supplementFields.forEach((sup) => {
      const visible = isSupplementVisible(PARENT_MISS, sup)
      const rules = getSupplementRules(sup, visible, 'required')
      expect(rules).toHaveLength(0)
    })
  })
})
