
export function convertExpressionToStr(value) {
  if (!value) {
    return `{"expr":"","conditions":[]}`
  }
  let obj = {
    expr: value.expr,
    conditions: [],
  }
  if (value.conditions) {
    value.conditions.map((condition) => {
      if (condition) {
        obj.conditions.push(convertConditionToExprObj(condition))
      }
    })
  }
  return JSON.stringify(obj)
}
export function convertConditionToExprObj(value) {
  // {"id":"A","condition":{"field":{"type":"STRING","value":"1"},"predicate":"EQUAL","values":[{"type":"FIXED","value":"2"}]}}
  if (!value) {
    return ''
  }
  let obj = {
    id: value.id,
    condition: {
      field: {
        type: value.field_type,
        value: value.field_value,
      },
      predicate: value.predicate,
      values: [],
    },
  }
  if (value.predicate != 'IS_NULL' && value.predicate != 'IS_NOT_NULL') {
    obj.condition.values.push({
      type: value.values_type,
      value: value.values_value,
    })
  }
  return obj
}

export function convertStrToExpression(str) {
  if (!str) {
    return { expr: '', conditions: [] }
  }
  let obj = {}
  try {
    obj = JSON.parse(str)
  } catch (error) {
    obj = { expr: '', conditions: [] }
  }

  let expression = {
    expr: obj.expr,
    conditions: [],
  }
  if (obj.conditions) {
    obj.conditions.map((condition) => {
      let model = {
        id: condition.id,
        field_type:
          condition.condition && condition.condition.field ? condition.condition.field.type : '',
        field_value:
          condition.condition && condition.condition.field ? condition.condition.field.value : '',
        predicate: condition.condition ? condition.condition.predicate : '',
        values_type:
          condition.condition && condition.condition.values && condition.condition.values[0]
            ? condition.condition.values[0].type
            : '',
        values_value:
          condition.condition && condition.condition.values && condition.condition.values[0]
            ? condition.condition.values[0].value
            : '',
      }
      expression.conditions.push(model)
    })
  }

  return expression
}

//转换成流图中路由节点需要的格式 --不需要了，改用上面的原始形式
export function convertExpressionToRouteNodeStr(value){
  if (!value) {
    return {"expr":"","condition":""}
  }
  let obj = {
    expr: value.expr,
    condition: [],
  }
  if (value.conditions) {
    value.conditions.map((condition) => {
      if (condition) {
        obj.condition.push(convertConditionToRouteExpr(condition))
      }
    })
  }
  obj.condition = JSON.stringify(obj.condition)
  return obj
  
}

export function convertConditionToRouteExpr(value) {
  if (!value) {
    return ''
  }
  let obj = {
    code: value?.id,
    filedNameType:value?.field_type,
    filedName:value?.field_value,
    operator:value?.predicate,
    fieldValueType:value?.values_type,
    fieldValue:value?.values_value
  }
  return obj
}