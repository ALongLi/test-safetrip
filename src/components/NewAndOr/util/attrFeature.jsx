/**
 * and|or 新版相关数据加工（搬运自 cloudweb/src/services/graph/andOrNew.jsx，223 行）
 *
 * 职责切分：HTTP 封装在 `@/services/nse-expression`（纯 .js），本文件只做
 * `{ map, list }` 加工与 JSX 装饰（`item.title = <b>…</b>`）。放在 NewAndOr/util 下而不是
 * `src/services` 下，是因为加工需要赋 JSX，而本项目 `src/services` 全是无 JSX 的 `.js`，
 * 没有 `.jsx` service 的先例。对外导出的 5 个函数名与 cloudweb 完全一致，
 * 搬运层（NewAndOr/index.jsx、util/check.jsx、AttrFeatTreeSelect）只改 import 路径不改符号。
 */
import React from 'react'
import {
  getOperators,
  getExpressionParameters,
  checkExpressionParameterExist,
  queryFieldListAsTreeNode,
} from '@/services/nse-expression'

//获取所有表达式
export async function getOperatorsV2(param) {
  let map = {},
    list = []
  const operator = await getOperators(param)
  if (operator.code == '0') {
    list = operator.body.map((item) => {
      map[item.code] = item
      return {
        ...item,
        label: item.name,
        value: item.code,
      }
    })
  }
  return {
    map,
    list,
  }
}

export async function getAttrFeatureV2(param) {
  let map = {},
    list = []
  const attrFeature = await getExpressionParameters(param)
  if (attrFeature.code == '0') {
    list = attrFeature.body
    attrFeature.body.forEach((item) => {
      item.value = item.key
      item.selectable = false
      item.title = (
        <b style={{ color: '#003DD8' }}>{`${item.title}${item.shared == true ? '(共享)' : ''}`}</b>
      )
      item.children.forEach((childrenItem) => {
        childrenItem.value = childrenItem.key
        if (childrenItem.type == 'node') {
          map[childrenItem.code] = childrenItem
        } else if (childrenItem.type == 'root') {
          childrenItem.selectable = false
          childrenItem.title = <b style={{ color: '#003DD8' }}>{childrenItem.title}</b>
          childrenItem.children.forEach((threeItem) => {
            threeItem.value = threeItem.key
            if (threeItem.type == 'root') {
              threeItem.selectable = false
              threeItem.title = <b style={{ color: '#003DD8' }}>{threeItem.title}</b>
              threeItem.children.forEach((last) => {
                last.value = last.key
                map[last.code] = last
              })
            } else if (threeItem.type == 'node') {
              map[threeItem.code] = threeItem
            }
          })
        }
      })
    })
  }
  return {
    map,
    list,
  }
}

/**
 * 属性 / 特征左值树的 **v1 未装饰版**（搬运自 cloudweb/src/services/graph/index.js L27-56）
 *
 * 与 `getAttrFeatureV2` 打的是同一个接口（`common/getExpressionParameters`），差别只在加工：
 * v1 只建 `map`，**不给节点赋 `value` / `selectable` / `title` JSX**。
 * 唯一消费方是 `@/components/AttrFeatTreeSelect`——它自己用 `renderTreeNode` 渲染 TreeNode 并
 * 做 JSX 装饰（`<b style={{color:'#003DD8'}}>`），且 `renderNode` 会对 `title` 调 `.replace()`。
 * 若改用 `getAttrFeatureV2`，顶层节点的 `title` 已是 React 元素，模板串 `${item.title}` 会渲染成
 * `[object Object]`，故两个版本必须并存、不可合并。
 */
export async function getAttrFeature(param) {
  let map = {},
    list = []
  const attrFeature = await getExpressionParameters(param)
  if (attrFeature.code == '0') {
    list = attrFeature.body
    attrFeature.body.forEach((item) => {
      item.children.forEach((childrenItem) => {
        if (childrenItem.type == 'node') {
          map[childrenItem.code] = childrenItem
        } else if (childrenItem.type == 'root') {
          childrenItem.children.forEach((threeItem) => {
            if (threeItem.type == 'root') {
              threeItem.children.forEach((last) => {
                map[last.code] = last
              })
            } else if (threeItem.type == 'node') {
              map[threeItem.code] = threeItem
            }
          })
        }
      })
    })
  }
  return {
    map,
    list,
  }
}

export async function getAttrFeatureOnlyUse(param) {
  let map = {},
    list = []
  const attrFeature = await checkExpressionParameterExist(param)
  if (attrFeature.code == '0') {
    list = attrFeature.body
    attrFeature.body.forEach((item) => {
      item.value = item.key
      item.selectable = false
      item.title = (
        <b style={{ color: '#003DD8' }}>{`${item.title}${item.shared == true ? '(共享)' : ''}`}</b>
      )
      item.children.forEach((childrenItem) => {
        childrenItem.value = childrenItem.key
        if (childrenItem.type == 'node') {
          map[childrenItem.code] = childrenItem
          if (childrenItem.originConfigNo) {
            const prefixKey =
              childrenItem.originConfigType == 'ATTRIBUTE'
                ? 'attr-' + childrenItem.originConfigNo
                : 'feature' + childrenItem.originConfigNo
            map[prefixKey] = childrenItem
          }
        } else if (childrenItem.type == 'root') {
          childrenItem.selectable = false
          childrenItem.title = <b style={{ color: '#003DD8' }}>{childrenItem.title}</b>
          childrenItem.children.forEach((threeItem) => {
            threeItem.value = threeItem.key
            if (threeItem.type == 'root') {
              threeItem.selectable = false
              threeItem.title = <b style={{ color: '#003DD8' }}>{threeItem.title}</b>
              threeItem.children.forEach((last) => {
                last.value = last.key
                map[last.code] = last
                if (last.originConfigNo) {
                  const prefixKey =
                    last.originConfigType == 'ATTRIBUTE'
                      ? 'attr-' + last.originConfigNo
                      : 'feature' + last.originConfigNo
                  map[prefixKey] = last
                }
              })
            } else if (threeItem.type == 'node') {
              map[threeItem.code] = threeItem
              if (threeItem.originConfigNo) {
                const prefixKey =
                  threeItem.originConfigType == 'ATTRIBUTE'
                    ? 'attr-' + threeItem.originConfigNo
                    : 'feature' + threeItem.originConfigNo
                map[prefixKey] = threeItem
              }
            }
          })
        }
      })
    })
  }
  return {
    map,
    list,
  }
}

export async function queryFieldListAsTree(param) {
  let map = {},
    list = []
  const attrFeature = await queryFieldListAsTreeNode(param)
  const recursion = (data) => {
    data.forEach((item) => {
      if (item.children?.length > 0) {
        recursion(item.children)
      } else {
        map[item.code] = item
      }
    })
  }
  if (attrFeature.code == '0') {
    list = attrFeature.body
    // 与 cloudweb 对齐：递归整个 body，而不是只递归第一个根节点的 children。
    // 原实现 `recursion(attrFeature.body[0]?.children || [])` 只把第一棵子树（eventBody）
    // 的叶子写进 map，于是选中 eventBody 之外的字段（如请求来源 appid）后，
    // conditionItem 靠 map[leftValue].dataType 筛运算符会筛出空数组、运算符下拉为空。
    // 对应需求：越权配置允许选到非 eventBody 下的 appid 字段
    recursion(attrFeature.body || [])
  }
  return {
    map,
    list,
  }
}

//获取树形数据，configType 为 BIZ_SCENE_CONTRACT 时取业务场景契约字段树，否则取属性/特征树
export async function getTreeDataByConfig(param) {
  let attrResult = {
    map: {},
    list: [],
  }
  if (param.configType == 'BIZ_SCENE_CONTRACT') {
    attrResult = await queryFieldListAsTree(param)
  } else {
    attrResult = await getAttrFeatureV2(param)
  }
  return attrResult
}
