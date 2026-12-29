import React from 'react'
import { Input, Form, Button, Typography, Divider, Select,Space } from 'antd'
import { Condition } from '@/components/Condition/List'
import {
  MinusCircleOutlined,
  PlusOutlined,
  SafetyCertificateOutlined,
  PlusCircleOutlined,
} from '@ant-design/icons'
import {
  testModalShow,
  getDefaultLayout,
  getDefaultLayoutWithOutLabel,
  addRow,
  removeRow,
  onConditionChange,
  onExprChange,
} from '../service'
import { checkOneCondition, checkExpr } from '../check'


import './index.scss'
import './index.ctc.css'

const { Title } = Typography
export const Expression = (props) => {
  let { title, name, layout, value = {}, onChange, type = 'edit' } = props
  const formItemLayout = getDefaultLayout(layout)
  const formItemLayoutWithOutLabel = getDefaultLayoutWithOutLabel(formItemLayout)

  return (
    <>
      {title && (
        <>
          <Title level={5}>{title}</Title>
          <Divider />
        </>
      )}
      <Form.List name={[name, 'condit','conditions']}>
        {(subFields, { add, remove }, { errors }) => (
          <>
            {subFields.map((subField, index) => (
              <Form.Item
                key={subField.key}
                label={index === 0 ? '条件' : ''}
                style={{ marginBottom: '10px', width: '100%' }}
                {...formItemLayoutWithOutLabel}
                {...(index === 0 ? formItemLayout : formItemLayoutWithOutLabel)}>
                <Form.Item
                  {...subField}

                  validateTrigger={['onChange', 'onBlur']}
                  rules={[
                    {
                      validator: (rule, val, callback) =>
                        checkOneCondition(rule, val, callback, value, index),
                    },
                  ]}>
                  <Condition
                    disabled={type === 'view'}
                    className="fww"
                    onChange={(val) => onConditionChange(val, index, value, onChange)}></Condition>
                </Form.Item>

                {type !== 'view' && (
                  <>
                    <PlusCircleOutlined
                      onClick={() => addRow(onChange, add, value, index)}
                      className="dynamic-add-button"
                    />
                    <MinusCircleOutlined
                      onClick={() => removeRow(onChange, remove, subField, value, index)}
                      className="dynamic-delete-button"
                    />
                  </>
                )}
              </Form.Item>
            ))}

            <Form.Item {...formItemLayoutWithOutLabel}>
              <Button
                id="addCondition"
                type="dashed"
                onClick={() => addRow(onChange, add, value)}
                disabled={type === 'view'}
                icon={<PlusOutlined />}>
                新增
              </Button>
              <Form.ErrorList errors={errors} />
            </Form.Item>
          </>
        )}
      </Form.List>
      <Form.Item label="运算" {...formItemLayout}>
        <Form.Item
          name={[name, 'condit','expr']}
          validateTrigger={['onChange', 'onBlur']}
          initialValue={value?.expr || ''}
          rules={[
            {
              validator: (rule, val, callback) => checkExpr(rule, val, callback, value),
            },
          ]}>
          <Input
            disabled={type === 'view'}
            style={{ width: '90%' }}
            // onChange={(e) => onExprChange(e.target.value, value, onChange)}
          />
        </Form.Item>
        <Button
          id="testBtn"
          size="small"
          icon={<SafetyCertificateOutlined />}
          onClick={() => testModalShow(value)}
          disabled={type === 'view'}
          className="operation-test-button">
          测试
        </Button>
      </Form.Item>
    </>
  )
}
