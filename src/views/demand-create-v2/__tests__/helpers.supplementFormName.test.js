// Feature: linked-dropdown-fields, Property 6: getSupplementFormName 等于 ${prefix}_${父fieldName}__${补充fieldName} 且双下划线可唯一反解

jest.mock('@/util/shark', () => ({ translate: (key) => key }))

import { getSupplementFormName } from '../helpers'

// 简易可复现随机数生成器（线性同余），避免引入 fast-check 等外部依赖
function createRandom(seed) {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 0x100000000
  }
}

// 生成不含双下划线的 token（字母数字，长度 1~12）
const TOKEN_CHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
function genToken(rand) {
  const len = 1 + Math.floor(rand() * 12)
  let s = ''
  for (let i = 0; i < len; i++) {
    s += TOKEN_CHARS[Math.floor(rand() * TOKEN_CHARS.length)]
  }
  return s
}

const PREFIXES = ['req', 'sol']

describe('Property 6: getSupplementFormName 格式与可解析性', () => {
  it('返回值等于 `${prefix}_${parent}__${supp}` 且双下划线可唯一反解', () => {
    const rand = createRandom(20240611)
    const iterations = 200

    for (let i = 0; i < iterations; i++) {
      const prefix = PREFIXES[Math.floor(rand() * PREFIXES.length)]
      const parent = genToken(rand)
      const supp = genToken(rand)

      const name = getSupplementFormName(prefix, parent, supp)

      // 1. 格式断言
      expect(name).toBe(`${prefix}_${parent}__${supp}`)

      // 2. 按 `__` 反解，恰好分成两段：`${prefix}_${parent}` 与 `${supp}`
      const parts = name.split('__')
      expect(parts.length).toBe(2)
      expect(parts[0]).toBe(`${prefix}_${parent}`)
      expect(parts[1]).toBe(supp)

      // 3. 前半段按第一个 `_` 分离出 prefix 与 parent（prefix 固定 req/sol）
      const sep = parts[0].indexOf('_')
      const decodedPrefix = parts[0].slice(0, sep)
      const decodedParent = parts[0].slice(sep + 1)
      expect(decodedPrefix).toBe(prefix)
      expect(decodedParent).toBe(parent)
    }
  })
})
