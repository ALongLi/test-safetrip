import { DeleteOutlined } from '@ant-design/icons'
import ProForm, {
  ProFormDependency,
  ProFormList,
  ProFormSelect,
  ProFormText,
} from '@ant-design/pro-form'
import { Card, Col, Row, Tooltip } from 'antd'
import { exprCommonCheck, field_types, FINAL_RESULTS_OPT, interventionOptions } from './util'
import { useAsyncEffect } from 'ahooks'
import { getRiskType, getUnifyRiskType } from '@/services/sys-dict'
import { useState } from 'react'
import { translate } from '@/util/shark'
import { isEnUS } from '@/util'

const TestConfig = (props) => {
  const [riskType, setRiskType] = useState([])
  const { type } = props
  useAsyncEffect(async () => {
    if (type === 'ua-config') {
      const { body, code } = await getUnifyRiskType()
      const transformed = body.unifyRiskResultTypeList.map(({ key, value }) => ({
        name: value,
        code: key,
      }));
      if (code == 0) {
        setRiskType(transformed)
      }
    } else {
      const { body, code } = await getRiskType()
      if (code == 0) {
        setRiskType(body)
      }
    }

  }, [type])
  // getRiskType
  return (
    <>
      <ProFormList
        name="interveneConfig"
        className="pro-form-list"
        creatorButtonProps={
          {
            // creatorButtonText: '添加分类条件',
          }
        }
        max={1}
        min={1}
        rules={[{ required: true, message: translate('cantNotEmpty') }]}
        copyIconProps={false}
        // itemRender={({ listDom, action }, { index }) => (
        //   <Card
        //     bordered
        //     style={{ marginBlockEnd: 8 }}
        //     extra={<>{action}</>}
        //     bodyStyle={{ paddingBlockEnd: 0 }}>
        //     {listDom}
        //   </Card>
        // )}
        creatorRecord={{
          expression: '',
          conditions: [
            {
              id: 'A',
              leftValue: 'RISK_LEVEL',
              leftParams: {
                type: 'scope',
              },
            },
          ],
        }}
        initialValue={type === 'ua-config' ? [
          {
            expression: 'A',
            conditions: [
              {
                id: 'A',
                leftValue: 'RISK_LEVEL',
                leftParams: {
                  type: 'scope',
                },
              },
              {
                id: 'B',
                leftValue: 'FINAL_RESULTS',
                leftParams: {
                  type: 'scope',
                },
              },
              {
                id: 'C',
                leftValue: 'CUSTOM_PATH',
                leftParams: {
                  type: 'scope',
                },
              },
            ],
          },
        ] : [
          {
            expression: 'A',
            conditions: [
              {
                id: 'A',
                leftValue: 'RISK_LEVEL',
                leftParams: {
                  type: 'scope',
                },
              },
              {
                id: 'B',
                leftValue: 'RISK_LEVEL_ASYNC',
                leftParams: {
                  type: 'scope',
                },
              },
              {
                id: 'C',
                leftValue: 'GROUP_RESULTS',
                leftParams: {
                  type: 'scope',
                },
              },
              {
                id: 'D',
                leftValue: 'FINAL_RESULTS',
                leftParams: {
                  type: 'scope',
                },
              },
            ],
          },
        ]}
        {...props}>
        {/* <ProForm.Item isListField style={{ marginBlockEnd: 0 }} label="条件"></ProForm.Item> */}

        {(f, index, prevAction) => {
          return (
            <>
              <ProFormList
                name="conditions"
                creatorButtonProps={{
                  creatorButtonText: translate('addCondition'),
                  // icon: false,
                  // type: 'link',
                  // style: { width: 'unset' },
                }}
                creatorRecord={{
                  id: '',
                  leftValue: 'RISK_LEVEL',
                  leftParams: {
                    type: 'scope',
                  },
                }}
                copyIconProps={false}
                deleteIconProps={{ tooltipText: translate('common-delete') }}
                rules={[
                  ({ getFieldValue, ...rest }) => ({
                    validator(_, value) {
                      let ids = value.map((condition) => condition.id)
                      const idSets = new Set(ids)
                      if (ids.length !== idSets.size) {
                        return Promise.reject('id' + translate('cantRepeat'))
                      }
                      return Promise.resolve()
                    },
                  }),
                ]}
              // itemRender={({ listDom, action }) => (
              //   <div
              //     style={{
              //       display: 'inline-flex',
              //       marginInlineEnd: 25,
              //     }}>
              //     {listDom}
              //     {action}
              //   </div>
              // )}
              >
                {(f, epIndex, action) => {
                  return (
                    <Row>
                      <Col span={24}>
                        <Row>
                          <Col span={3}>
                            <ProFormText
                              name="id"
                              placeholder="id"
                              rules={[{ required: true, message: translate('cantNotEmpty') }]}
                            />
                          </Col>
                          <Col span={3}>
                            <ProFormSelect
                              name={['leftParams', 'dataType']}
                              className="select"
                              showSearch
                              fieldProps={{
                                options: field_types,
                                label: isEnUS ? 'value' : 'label',
                              }}
                            />
                          </Col>
                          <Col span={3}>
                            <ProFormSelect
                              name="leftValue"
                              className="select"
                              // placeholder="选字段"
                              showSearch
                              // onChange={(val) => handleChange(val, epIndex)}
                              options={riskType}
                              fieldProps={{
                                fieldNames: { label: 'name', value: 'code' },
                              }}
                            // request={async (params) => [
                            //   { label: params.name, value: 'all' },
                            //   { label: 'Unresolved', value: 'open' },
                            //   { label: 'Resolved', value: 'closed' },
                            //   { label: 'Resolving', value: 'processing' },
                            // ]}
                            />
                          </Col>
                          <ProFormDependency name={['leftValue']}>
                            {({ leftValue }) => {
                              if (leftValue && leftValue === 'GROUP_RESULTS') {
                                return (
                                  <>
                                    <Col span={8}>
                                      <ProFormText
                                        name={['leftParams', 'sceneCode']}
                                        placeholder={translate('common-scene-no')}
                                        rules={[
                                          { required: true, message: translate('cantNotEmpty') },
                                        ]}
                                      />
                                    </Col>
                                    <Col span={3}>
                                      <ProFormSelect
                                        name="operator"
                                        // placeholder="选条件"
                                        className="select"
                                        rules={[
                                          { required: true, message: translate('cantNotEmpty') },
                                        ]}
                                        fieldProps={{
                                          options: FINAL_RESULTS_OPT,
                                          label: isEnUS ? 'value' : 'label',
                                        }}
                                      />
                                    </Col>
                                    <ProFormDependency name={['operator']}>
                                      {({ operator }) => {
                                        if (
                                          operator &&
                                          (operator === 'IS_NULL' || operator === 'IS_NOT_NULL')
                                        ) {
                                          return null
                                        } else {
                                          return (
                                            <Col span={3}>
                                              <ProFormText
                                                name="rightValue"
                                                // placeholder="条件值"
                                                rules={[
                                                  {
                                                    required: true,
                                                    message: translate('cantNotEmpty'),
                                                  },
                                                ]}
                                              />
                                            </Col>
                                          )
                                        }
                                      }}
                                    </ProFormDependency>
                                  </>
                                )
                              } else if (
                                leftValue &&
                                (leftValue === 'FINAL_RESULTS' || leftValue === 'CUSTOM_PATH')
                              ) {
                                return (
                                  <>
                                    <Col span={8}>
                                      <ProFormText
                                        name={['leftParams', 'path']}
                                        placeholder={
                                          leftValue === 'CUSTOM_PATH'
                                            ? 'eventBody.XX,properties.XX'
                                            : '依据字段'
                                        }
                                        rules={[
                                          { required: true, message: translate('cantNotEmpty') },
                                        ]}
                                      />
                                    </Col>
                                    <Col span={3}>
                                      <ProFormSelect
                                        name="operator"
                                        // placeholder="选条件"
                                        className="select"
                                        rules={[
                                          { required: true, message: translate('cantNotEmpty') },
                                        ]}
                                        fieldProps={{
                                          options: FINAL_RESULTS_OPT,
                                          label: isEnUS ? 'value' : 'label',
                                        }}
                                      />
                                    </Col>
                                    <ProFormDependency name={['operator']}>
                                      {({ operator }) => {
                                        if (
                                          operator &&
                                          (operator === 'IS_NULL' || operator === 'IS_NOT_NULL')
                                        ) {
                                          return null
                                        } else {
                                          return (
                                            <Col span={3}>
                                              <ProFormText
                                                name="rightValue"
                                                // placeholder="条件值"
                                                rules={[
                                                  {
                                                    required: true,
                                                    message: translate('cantNotEmpty'),
                                                  },
                                                ]}
                                              />
                                            </Col>
                                          )
                                        }
                                      }}
                                    </ProFormDependency>
                                  </>
                                )
                              } else {
                                return (
                                  <>
                                    <Col span={6}>
                                      <ProFormSelect
                                        name="operator"
                                        // placeholder="选条件"
                                        className="select"
                                        rules={[
                                          { required: true, message: translate('cantNotEmpty') },
                                        ]}
                                        fieldProps={{
                                          options: FINAL_RESULTS_OPT,
                                          label: isEnUS ? 'value' : 'label',
                                        }}
                                      />
                                    </Col>
                                    <ProFormDependency name={['operator']}>
                                      {({ operator }) => {
                                        if (
                                          operator &&
                                          (operator === 'IS_NULL' || operator === 'IS_NOT_NULL')
                                        ) {
                                          return null
                                        } else {
                                          return (
                                            <Col span={8}>
                                              <ProFormText
                                                name="rightValue"
                                                // placeholder="条件值"
                                                rules={[
                                                  {
                                                    required: true,
                                                    message: translate('cantNotEmpty'),
                                                  },
                                                ]}
                                              />
                                            </Col>
                                          )
                                        }
                                      }}
                                    </ProFormDependency>
                                  </>
                                )
                              }
                            }}
                          </ProFormDependency>
                        </Row>
                      </Col>
                    </Row>
                  )
                }}
              </ProFormList>
              <ProFormText
                name="expression"
                label={translate('expr')}
                rules={[
                  {
                    required: true,
                    message: translate('cantNotEmpty'),
                  },
                  ({ getFieldValue, ...rest }) => ({
                    validator(_, value) {
                      console.log(rest)
                      const conditions = getFieldValue([props.name, index, 'conditions'])
                      let ids = conditions.map((condition) => condition.id) || []
                      let msg = exprCommonCheck(ids, value)
                      if (msg) {
                        return Promise.reject(msg)
                      } else {
                        return Promise.resolve()
                      }
                    },
                  }),
                ]}
              />
            </>
          )
        }}
      </ProFormList>
    </>
  )
}

export default TestConfig
