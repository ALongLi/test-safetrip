/*
 * @Author: ziqian.wang
 * @Date: 2021/8/18
 * @LastEditTime: 2022-09-29
 * @LastEditors:Zhenwang Yang
 * @Description: 迁移到京东云部署
 */
import React from 'react'
import { Input, Modal, Table } from 'antd'
import ModalView from '@/components/ModalView'
import { convertExpressionToStr } from '@/util/expression'
import { t } from '@/components/DataProxyExpr/locale'

// import { requestNSE as request } from '@/config/request'
import { BackAppEnum } from '@/config/enum'
import { request } from '@/config/request'


const { TextArea } = Input

export const testModalShow = (values) => {
  let expression = convertExpressionToStr(values)
  const textAreaRef = React.createRef()
  ModalView.show({
    title: t('dataProxyExpr.modal.testTitle'),
    okText: t('dataProxyExpr.action.test'),
    width: '35%',
    content: (
      <TextArea ref={textAreaRef} rows={8} placeholder={t('dataProxyExpr.placeholder.testData')} />
    ),
    onOk: () => testModalOk(expression, textAreaRef.current.resizableTextArea.textArea.value),
  })
}

const testModalOk = async (expr, data) => {
  let params = {
    url: 'expression/complex/test',
    param: {
      expr,
      data,
    },
    type: BackAppEnum.NSECONFIG,
    showMsg: true,
  }
  let { body } = await request(params)
  Modal.info({
    // width: 1000,
    icon: null,
    title: t('dataProxyExpr.modal.testResult', [String(body?.finalResult)]),
    content: (
      <pre>
        <code>{JSON.stringify(body?.conditionResults, null, 2)}</code>
      </pre>
    ),
  })
}

export const getDefaultLayout = (layout) => {
  const formItemLayout = layout
    ? layout
    : {
      labelCol: {
        xs: { span: 3 },
        sm: { span: 1 },
      },
      wrapperCol: {
        xs: { span: 21 },
        sm: { span: 23 },
      },
    }
  return formItemLayout
}

export const getDefaultLayoutWithOutLabel = (formItemLayout) => {
  const formItemLayoutWithOutLabel = {
    wrapperCol: {
      xs: { span: formItemLayout.wrapperCol.xs.span, offset: formItemLayout.labelCol.xs.span },
      sm: { span: formItemLayout.wrapperCol.sm.span, offset: formItemLayout.labelCol.sm.span },
    },
  }
  return formItemLayoutWithOutLabel
}

export const addRow = (onChange, add, value, index) => {
  if (index != undefined) {
    add({}, index + 1)
  } else {
    add()
  }

  if (!value?.conditions) {
    value.conditions = []
  } else if (index != undefined) {
    value.conditions.splice(index + 1, 0, {})
  } else {
    value.conditions.push({})
  }

  onChange(value)
}

export const removeRow = (onChange, remove, field, value, index) => {
  remove(field.name)

  if (!value.conditions) {
    value.conditions = []
  } else {
    value.conditions.splice(index, 1)
  }

  onChange(value)
}

export const initValue = (value, defaultValue) => {
  if (defaultValue && !value) {
    value = { ...defaultValue }
  } else if (!value) {
    value = {
      expr: '',
      conditions: [],
    }
  } else if (!value.expr) {
    value.expr = ''
  } else if (!value.conditions) {
    value.conditions = []
  }
  return value
}

export const onConditionChange = (val, index, value, onChange) => {
  value.conditions[index] = { ...val }
  onChange(value)
}

export const onExprChange = (val, value, onChange) => {
  value.expr = val
  onChange(value)
}
