/**
 * 按 code 在字段/属性树里找节点，搬运自 cloudweb 的
 * `src/components/AndOrBus/components/Cascade/index.tsx`（同名导出，TS → JS）。
 *
 * 只搬这一个函数：Cascade 本体是 AndOrBus 的级联左值选择器，本仓没有 AndOrBus，
 * 而 AndOrConfig 只用到 findItem。
 *
 * 改造点：`recursion(children)` 在 children 为 undefined 时原实现会抛
 * （for...of undefined）。cloudweb 侧靠树数据恒带 children 数组侥幸不炸，
 * 本仓的字段树来源更多（含草稿字段），这里补一层数组判断。
 */
export function findItem(code, data) {
  let res = null
  ;(function recursion(list) {
    if (!Array.isArray(list)) return
    for (const item of list) {
      if (res) return
      const { code: itemCode, children } = item || {}
      if (String(code) === String(itemCode)) {
        res = item
      } else {
        recursion(children)
      }
    }
  })(data)
  return res
}
