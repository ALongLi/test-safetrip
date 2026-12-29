/**
 * 字段行的进出归一化，搬运自 cloudweb 的
 * `src/views/contract/contract-scene/Details/index.jsx`
 * （`processInputValidators` / `loopDataSource` / `processOutputValidators` 三个函数）。
 *
 * 搬运层 `EditTableScene` 是受控组件，但它**要求行数据已经归一化过**：
 * rowKey 是 `id`，新增子字段按 `level` 判层级，校验器下拉读的是 `validate`。
 * cloudweb 侧这三件事在页面层做，所以搬组件时必须把它们一起搬过来，
 * 否则后端下发的 `FieldNode`（只有 name / path / type / validatorConfigList…）
 * 进表格后 `entity.id` 为空，pro-table 的 `getRowData` 会抛「rowIndex is required」。
 */
import { generateNoPrefix as generateUUID } from '@/util/common'

/** 字段级 validatorConfigList → 下拉用的 validate（configNo 数组），递归 */
export function processInputValidators(processedFields) {
  if (!processedFields) return processedFields
  return processedFields.map((field) => {
    const hasChildren = Object.prototype.hasOwnProperty.call(field, 'children')
    const { validatorConfigList } = field
    const result = { ...field }
    if (validatorConfigList && Object.keys(validatorConfigList).length > 0) {
      const configNos = validatorConfigList.map((item) => item.configNo)
      result.validate = configNos
    }
    if (hasChildren) {
      result.children = processInputValidators(field.children)
    }
    return result
  })
}

/**
 * 补 id / level，叶子节点标 disabled，递归
 *
 * 改造点：cloudweb 的 `loopDataSource` 不写 `level`（只有导入用的 loopDataForimport 写），
 * 它依赖契约详情自带该字段。本仓的 `FieldNode` 没有 level，缺了它
 * `onAdd` 的 `Number(record?.level) < 5` 恒为 NaN < 5 === false，新增子字段会被挡掉，
 * 故这里按深度补齐。
 */
export function loopDataSource(data, level = 0) {
  return (Array.isArray(data) ? data : []).map((item) => {
    const id = item.id || generateUUID()
    if (item.children?.length > 0) {
      return {
        ...item,
        id,
        level,
        required: item.required,
        children: loopDataSource(item.children, level + 1),
      }
    }
    return {
      ...item,
      id,
      level,
      required: item.required,
      disabled: true,
    }
  })
}

/** 后端下发的字段树 → 表格可用的行 */
export function toTableRows(fields) {
  return loopDataSource(processInputValidators(Array.isArray(fields) ? fields : []) || [])
}

/**
 * 表格行 → 提交体的字段树
 * 过滤空校验器、把 validateBranches[i].expressionJson 统一成字符串（后端要串），递归
 */
export function processOutputValidators(fields) {
  if (!fields) return []
  return fields.map((field) => {
    const hasChildren = Object.prototype.hasOwnProperty.call(field, 'children')
    // params 与 validate 不直接进提交体：前者是前端态，后者下面重新算
    const { validate, params, ...restField } = field

    const filteredValidate = Array.isArray(field.validate)
      ? field.validate.filter((item) => {
          const configNo = typeof item === 'string' ? item : item.configNo
          return configNo && configNo.trim() !== ''
        })
      : field.validate

    // validateBranches[i].expressionJson 在前端是对象，后端要求传字符串
    const normalizedValidateBranches = Array.isArray(field.validateBranches)
      ? field.validateBranches.map((branch) => ({
          ...branch,
          expressionJson:
            typeof branch.expressionJson === 'string'
              ? branch.expressionJson
              : JSON.stringify(branch.expressionJson || {}),
        }))
      : field.validateBranches

    const result = {
      ...restField,
      // 校验规则已迁移到按分支维护的 validateBranches，不再透传字段级遗留的 validatorConfigList
      validatorConfigList: [],
      validate: filteredValidate,
      validatorConfigs: {},
      validateBranches: normalizedValidateBranches || [],
    }

    if (hasChildren) {
      result.children = processOutputValidators(field.children)
    }
    return result
  })
}

/**
 * 表格行 → 提交体，并剔除纯前端字段
 *
 * 剔两类：
 * 1. id / level / disabled / recordId / index —— 搬运层的渲染态
 * 2. validate / validatorConfigs —— processOutputValidators 产出的 cloudweb 前端态。
 *    本仓 FieldNodeRequest 没有这两个字段（只有 nodeId / configNo / validateBranches /
 *    enumConfig / name / path / type / required / desc / remark / rule / opType /
 *    accessRemark / validatorConfigList / children），下发未声明的键有被反序列化拒绝的风险
 */
export function toPayloadFields(rows) {
  const stripLocal = (list) =>
    (Array.isArray(list) ? list : []).map((row) => {
      const {
        id,
        level,
        disabled,
        recordId,
        index,
        validate,
        validatorConfigs,
        ...rest
      } = row || {}
      if (Array.isArray(rest.children) && rest.children.length > 0) {
        rest.children = stripLocal(rest.children)
      }
      return rest
    })
  return stripLocal(processOutputValidators(Array.isArray(rows) ? rows : []))
}
