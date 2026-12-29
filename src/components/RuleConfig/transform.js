/**
 * 搬运自 cloudweb 的 `src/components/RuleConfig/transform.js`
 *
 * 改造点：只搬 `generateCloneId` 一个导出。原文件另有
 * graphData2domData / subtrfixGraphData / formatDomData / formatBackDomData 四个函数，
 * 它们依赖 `@/components/Graph2/util` 的 getData（决策图编排，本仓没有该模块），
 * 而本期消费方（ValidatorBranch 的「复制分支」）只用到 generateCloneId，
 * 该函数本身不碰 getData，故不连带搬运 Graph2。
 * 若后续要补齐其余四个函数，需先把 Graph2 一并搬过来。
 *
 * generateid 的来源也不同：cloudweb 在 `@/components/AndOr/utility`，本仓在 `@/util/common`
 * （同一实现，NewAndOr 搬运时已落地）。
 */
import { generateid } from '@/util/common'

export const generateCloneId = (rootNode) => {
  const key = generateid()

  rootNode.name = key
  rootNode.id = key
  if (rootNode.type === 'ASSIGN') {
    // 赋值节点·
    rootNode.assignmentNode.name = 'AS_' + generateid()
  }
  if (rootNode.ruleNode) {
    rootNode.ruleNode.forEach((item) => {
      generateCloneId(item)
    })
  }
}
