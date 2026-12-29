// 搬运自 cloudweb/src/components/NewAndOr/util/check.jsx（226 行），与原文件保持逐行可比对。
// 本文件只接受改造点清单上可枚举的改动：
//   - import 路径改 `@/` 别名：常量指向 NewAndOr 自己的 config/common，
//     `{ map, list }` 加工指向同目录的 attrFeature（HTTP 封装在 @/services/nse-expression）
//   - 改造点 6：subtrfixGraphData 增加 isCustom 入参（见函数上方注释）
//   - 其余仅为 prettier 归一（单引号、无分号、printWidth 100），无语义改动
// `getTreeDataByConfig` 在 cloudweb 原文件里也是未被使用的 import，照搬以保持 diff 可比对。
import { treePrefixEnum } from '@/components/NewAndOr/config/common'
import {
  getAttrFeatureOnlyUse,
  queryFieldListAsTree,
  getTreeDataByConfig,
} from '@/components/NewAndOr/util/attrFeature'

export const checkNotEmpty = (data, operatorData) => {
  let isNotEmpty = true
  const errMsg = []
  data.conditions?.forEach((item) => {
    item.conditions.forEach((childItem) => {
      const { leftValue = '', operator = '', rightValue = '' } = childItem
      if (leftValue == '' && operator == '' && rightValue == '') {
        //都不填，也是允许的，
        isNotEmpty = true
        return
      }
      if (!leftValue || !operator) isNotEmpty = false
      if (operator && operatorData?.map?.[operator]?.paramsLength > 0 && !rightValue) {
        //如果表达式中需要右值(paramsLength>0)，但右值为空，则检查失败
        isNotEmpty = false
      }
    })
  })

  if (!isNotEmpty) {
    errMsg.push('条件不可部分为空')
    return { isNotEmpty, message: errMsg }
  }
  return { isNotEmpty }
}

export const checkExpressVal = async (
  data,
  operatorData,
  masterFlowNo,
  configType,
  configNo,
  epNo,
  localTreeData
) => {
  let isCheck = true
  const errMsg = []
  const emptyLeftMsg = []
  let attrResult = {}

  if (localTreeData) {
    // 如果传入了本地数据源（如外部传入的leftOptions），则直接使用，不再调用接口获取特征属性详情
    attrResult = localTreeData
  } else {
    let expressionParameters = []
    // 待下线暂时阻塞，先注释掉，调试替换接口
    //把用到的左值放到数组中，去掉重复，格式如;[{code:xxx,ruleType:xxxxx}]
    data.conditions.forEach((item) => {
      item.conditions.forEach((conItem) => {
        const leftval = conItem.leftValue.split('-')[1]
        const leftType = conItem.leftType
        const existsParam = expressionParameters.filter((paramItem) => {
          return paramItem.code == leftval && paramItem.ruleType == leftType
        })
        if (existsParam.length == 0) {
          expressionParameters.push({ code: leftval, ruleType: leftType })
        }
      })
    })
    //const attrResult = await getAttrFeatureV2({ masterDecisionFlowNo: masterFlowNo })
    if (configType == 'BIZ_SCENE_CONTRACT') {
      //业务契约进来的，换个接口
      attrResult = await queryFieldListAsTree({
        epNo,
        isOnline: true,
        validateType: 'REQUEST',
        // 与取左值树时同参，否则校验时 appid 这类字段查不到会被判成"左值不存在"
        withAppId: true,
        // 同上：草稿里新加的字段能选中，却会在保存时被判成"不存在"
        isDraft: true,
      })
    } else {
      attrResult = await getAttrFeatureOnlyUse({
        masterDecisionFlowNo: masterFlowNo,
        expressionParameters,
      })
    }
  }
  data?.conditions?.forEach((item) => {
    item?.conditions?.forEach((childItem) => {
      const { leftValue = '', operator = '', rightValue = '', leftType = '' } = childItem
      const checkLeft = leftValue.indexOf('-') > -1 ? leftValue.split('-')[1] : leftValue
      if (!leftValue && !operator && !rightValue) return
      //左值数据类型
      if (configType !== 'counter') {
        if (!attrResult?.map[`${leftValue}`]) {
          isCheck = false
          emptyLeftMsg.push(`左值:${checkLeft}不存在或新建不足5分钟,`)
          return
        }
      }

      const dataType = attrResult?.map[`${leftValue}`]?.dataType
      const rules = operatorData?.map?.[operator]?.rules?.[dataType]
      if (rules && Array.isArray(rules)) {
        rules.forEach((item) => {
          const reg = new RegExp(item)
          if (!reg.test(rightValue)) {
            isCheck = false
            errMsg.push(`左值:${checkLeft}校验不合法,`)
          }
        })
      }
    })
  })
  if (emptyLeftMsg.length > 0) {
    emptyLeftMsg.push('请稍后再试。')
  }
  return { isCheck, valErr: [...errMsg, ...emptyLeftMsg] }
}

//返显时处理
export const prefixData = function (data, isCustom = false) {
  let newConditions = data?.conditions?.map((item) => {
    return {
      ...item,
      conditions: item?.conditions
        ?.map((childItem) => {
          const { leftValue = '', leftType = '', operator = '', rightValue = '' } = childItem
          let newLeft = leftValue
          // 如果isCustom为true，说明是外部传入的自定义左值选项，此时不添加前缀，直接使用leftValue
          // 否则，根据leftType添加前缀，例如 "attr-value"
          if (!isCustom) {
            const prefix = treePrefixEnum[leftType]
            if (prefix) {
              newLeft = leftValue.indexOf('-') > -1 ? leftValue : `${prefix}-${leftValue}`
            }
          }

          //  const flagStatus=
          return {
            ...childItem,
            leftValue: newLeft, //返显时还要补全前缀
          }
        })
        .filter(Boolean),
    }
  })
  const res = {
    ...data,
    conditions: newConditions.filter((item) => item?.conditions?.length > 0) || [],
  }
  return res
}
//提交时处理 配置信息 条件表达式提交
// 【改造点 6（实测缺陷修复），与 cloudweb 的有意偏离，同步时请勿覆盖】
// cloudweb 原实现签名为 subtrfixGraphData(data)，对左值**无条件**按 `-` 截断、只取
// leftValue.split('-')[1]。该写法只对「prefixData 加过 `${prefix}-` 前缀」的属性/特征左值成立；
// 自定义左值（isCustom 为真，由外部 leftOptions 注入）本就不带前缀，且契约字段 path 自身可能含 `-`
// （如 eventBody.order-no 会被截成 no），往返即被破坏。
// 故此处增加 isCustom 入参：为真时跳过截断，原样保留 leftValue；缺省 false，行为与 cloudweb 一致。
export const subtrfixGraphData = function (data, isCustom = false) {
  let newConditions = data?.conditions?.map((item) => {
    return {
      ...item,
      conditions: item?.conditions
        ?.map((childItem) => {
          const { flagStatus, ...newItem } = childItem
          const { leftValue = '', leftType = '', operator = '', rightValue = '' } = newItem
          //提交给后端时只截取横线(-)后；自定义左值不带前缀，不能截断（改造点 6）
          const newLeft =
            !isCustom && leftValue.indexOf('-') > -1 ? leftValue.split('-')[1] : leftValue

          return {
            ...newItem,
            leftValue: newLeft,
          }
        })
        .filter(Boolean),
    }
  })
  const res = {
    ...data,
    conditions: newConditions.filter((item) => item?.conditions?.length > 0) || [],
  }
  console.log('提交时的res----', res)
  return res
}

// 提交条件信息时  处理高亮配置的信息

export const extractLightOfflineObjs = function (data) {
  const resultArray = []

  // 遍历conditions数组
  data.conditions.forEach((condition) => {
    // 遍历每个condition中的子条件数组
    condition.conditions.forEach((subCondition) => {
      // 检查flagStatus是否等于'light'
      if (subCondition?.flagStatus === 'light') {
        // 提取offlineObj并放入结果数组
        const newObj = {
          ruleType: subCondition.leftType,
          ruleNo:
            subCondition.leftValue.indexOf('-') > -1
              ? subCondition.leftValue.split('-')[1]
              : subCondition.leftValue,
        }
        resultArray.push(newObj)
      }
    })
  })
  // 使用 Set 进行数组去重
  const uniqueResultArray = Array.from(new Set(resultArray.map(JSON.stringify)), JSON.parse)
  return uniqueResultArray
}
/**
 * 流量的前置统计条件允许为空。组件校验左值、运算符、右值可同时为空，校验通过；左值、运算符、右值任一不为空则校验不通过
 * @param {*} graphData
 * @returns
 */
export const filterGraphData = (graphData) => {
  let newConditions = graphData?.conditions?.map((item) => {
    return {
      ...item,
      conditions: item?.conditions
        ?.map((childItem) => {
          const { leftValue = '', operator = '', rightValue = '' } = childItem
          //流量统计条件优化 流量的前置统计条件允许为空
          if (!leftValue && !operator && !rightValue) {
            return null
          }
          return childItem
        })
        .filter(Boolean),
    }
  })
  const res = {
    ...graphData,
    conditions: newConditions.filter((item) => item?.conditions?.length > 0) || [],
  }
  return res
}
