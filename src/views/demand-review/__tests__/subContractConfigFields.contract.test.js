// Feature: review-override-consistency-config, Requirement 4.5:
// PENDING_BE_FIELD 与 src/services/api.json 的字段名一致性守卫。
//
// 后端 schema 未发布（requirements 的 CA-1 / CA-3），三个字段名是前端按约定暂定的。
// 本测试是「现在就能跑、后端发布后才会报警」的预警机制：
//   - api.json 里还没有这三个字段 → 无可比对项，守卫通过；
//   - api.json 里出现了同义字段（大小写 / 下划线 / 后缀差异）但字面量与前端常量不一致 → 立即失败，
//     并在失败信息里打印 api.json 里的实际名字。
// 因此它不是 it.skip，也不是可选项。

import {
  AGENT_GENERATED_FLAG,
  PENDING_BE_FIELD,
  SUB_CONTRACT_FIELD,
} from '@/views/demand-review/constants'
import apiDoc from '@/services/api.json'

// 把字段名归一为「只剩小写字母数字」的形态，用于跨命名风格找到同义字段。
// unauthorizedCondition / unauthorized_condition / UnauthorizedCondition 归一后同形，
// 从而使「后端发布了同一语义但不同写法的字段名」这件事可被发现。
const normalize = (name) =>
  String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')

// 递归收集 OpenAPI 文档里所有出现过的属性名（schema 的 properties 键名）
function collectPropertyNames(node, acc = new Set()) {
  if (!node || typeof node !== 'object') return acc
  if (Array.isArray(node)) {
    node.forEach((item) => collectPropertyNames(item, acc))
    return acc
  }
  const { properties } = node
  if (properties && typeof properties === 'object' && !Array.isArray(properties)) {
    Object.keys(properties).forEach((key) => acc.add(key))
  }
  Object.keys(node).forEach((key) => collectPropertyNames(node[key], acc))
  return acc
}

const API_PROPERTY_NAMES = collectPropertyNames(apiDoc)

// 归一名 → api.json 里实际出现过的写法集合
const API_NAMES_BY_NORMALIZED = (() => {
  const map = new Map()
  API_PROPERTY_NAMES.forEach((name) => {
    const key = normalize(name)
    if (!map.has(key)) map.set(key, new Set())
    map.get(key).add(name)
  })
  return map
})()

// 登记项的候选比对集合：既按常量取值找，也按登记键名找。
// 后者覆盖「后端把标识字段发成 agentGeneratedFlag、而前端常量是 agentGenerated」这类后缀差异，
// 否则仅按取值查找永远找不到，守卫就形同虚设。
function findApiCandidates(registryKey, fieldName) {
  const candidates = new Set()
  ;[fieldName, registryKey].forEach((hint) => {
    const hit = API_NAMES_BY_NORMALIZED.get(normalize(hint))
    if (hit) hit.forEach((name) => candidates.add(name))
  })
  return [...candidates]
}

describe('R4.5 PENDING_BE_FIELD 字段名契约守卫', () => {
  it('api.json 已解析为非空 OpenAPI 文档且属性名可被收集（守卫不得退化为空跑）', () => {
    expect(Object.keys(apiDoc.components?.schemas || {}).length).toBeGreaterThan(0)
    expect(Object.keys(apiDoc.paths || {}).length).toBeGreaterThan(0)
    // 收集器一旦失效，后面的比对会静默通过，所以这里给一个量级下限
    expect(API_PROPERTY_NAMES.size).toBeGreaterThan(100)
  })

  it('PENDING_BE_FIELD 中已出现在 api.json 的字段名，取值必须与 api.json 完全一致', () => {
    const mismatches = []

    Object.entries(PENDING_BE_FIELD).forEach(([registryKey, fieldName]) => {
      const candidates = findApiCandidates(registryKey, fieldName)
      // 未出现在 api.json → 后端尚未发布该字段，无可比对项，本项跳过
      if (candidates.length === 0) return
      if (candidates.length === 1 && candidates[0] === fieldName) return
      mismatches.push(
        `PENDING_BE_FIELD.${registryKey}: 前端取值 '${fieldName}'，` +
          `api.json 实际为 ${candidates.map((name) => `'${name}'`).join(' / ')}`
      )
    })

    // 失败时直接列出不一致项与 api.json 里的实际名字，便于定位要改的常量
    expect(mismatches).toEqual([])
  })

  it('登记表与常量定义的对应关系没有漂移', () => {
    // 三个登记键逐一指向常量，而非内联字面量
    expect(PENDING_BE_FIELD.unauthorizedCondition).toBe(SUB_CONTRACT_FIELD.UNAUTHORIZED_CONDITION)
    expect(PENDING_BE_FIELD.decisionConsistencyConfigs).toBe(
      SUB_CONTRACT_FIELD.DECISION_CONSISTENCY_CONFIGS
    )
    expect(PENDING_BE_FIELD.agentGeneratedFlag).toBe(AGENT_GENERATED_FLAG)

    // 取值集合双向相等：常量新增字段必须登记，登记项也不得出现常量之外的字面量
    const registered = [...new Set(Object.values(PENDING_BE_FIELD))].sort()
    const declared = [
      ...new Set([...Object.values(SUB_CONTRACT_FIELD), AGENT_GENERATED_FLAG]),
    ].sort()
    expect(registered).toEqual(declared)
  })
})
