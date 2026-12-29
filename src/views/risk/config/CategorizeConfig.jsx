import { DeleteOutlined } from '@ant-design/icons'
import ProForm, {
  ProFormDependency,
  ProFormList,
  ProFormSelect,
  ProFormText,
} from '@ant-design/pro-form'
import { Card, Col, Row, Tooltip } from 'antd'
import { predicates, exprCommonCheck, field_types, FINAL_RESULTS_OPT } from './util'

import { translate } from '@/util/shark'
import { getCookie, isEnUS } from '@/util'

const CategorizeConfig = ({ categoryList, ...props }) => {
  return (
    <ProFormList
      name="attributes"
      className="pro-form-list"
      creatorButtonProps={{
        creatorButtonText: translate('addClassificationConditions'),
      }}
      // max={1}
      copyIconProps={false}
      itemRender={({ listDom, action }, { index }) => (
        <Card
          bordered
          className="card-classifications"
          style={{ marginBlockEnd: 8 }}
          title={translate('classification') + `${index + 1}`}
          extra={<>{action}</>}
          bodyStyle={{ paddingBlockEnd: 0 }}>
          {listDom}
        </Card>
      )}
      creatorRecord={{ expression: '', conditions: [{ id: '' }] }}
      initialValue={[
        {
          expression: 'A',
          conditions: [{ id: 'A' }],
          categoryCode: '',
        },
      ]}
      {...props}>
      {/* <ProForm.Item isListField style={{ marginBlockEnd: 0 }} label="条件"></ProForm.Item> */}

      {(f, index, prevAction) => {
        return (
          <>
            <ProFormList
              name={'conditions'}
              creatorButtonProps={{
                creatorButtonText: translate('addCondition'),
                // icon: false,
                // type: 'link',
                // style: { width: 'unset' },
              }}
              copyIconProps={false}
              deleteIconProps={{ tooltipText: translate('common-delete') }}
              rules={[
                ({ getFieldValue, ...rest }) => ({
                  validator(_, value) {
                    let ids = value.map((condition) => condition.id)
                    const idSets = new Set(ids)
                    if (ids.length !== idSets.size) {
                      return Promise.reject('id不能重复')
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
                        <Col span={6}>
                          <ProFormText
                            name="leftValue"
                            className="select"
                            // placeholder="输字段"
                            rules={[{ required: true, message: translate('cantNotEmpty') }]}
                            // request={async (params) => [
                            //   { label: params.name, value: 'all' },
                            //   { label: 'Unresolved', value: 'open' },
                            //   { label: 'Resolved', value: 'closed' },
                            //   { label: 'Resolving', value: 'processing' },
                            // ]}
                          />
                        </Col>
                        <Col span={3}>
                          <ProFormSelect
                            name="operator"
                            // placeholder="选条件"
                            className="select"
                            rules={[{ required: true, message: translate('cantNotEmpty') }]}
                            fieldProps={{
                              options: FINAL_RESULTS_OPT,
                              fieldNames: {
                                label: isEnUS ? 'value' : 'label',
                              },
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
                                    rules={[{ required: true, message: translate('cantNotEmpty') }]}
                                  />
                                </Col>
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
              name={'expression'}
              label={translate('expr')}
              dependencies={['conditions']}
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
            <ProFormSelect
              name="categoryCode"
              label={translate('categoryCode')}
              options={categoryList}
              rules={[{ required: true, message: translate('cantNotEmpty') }]}
              fieldProps={{
                fieldNames: {
                  label: isEnUS ? 'nameEn' : 'nameZh',
                  value: 'code',
                },
              }}
            />
          </>
        )
      }}
    </ProFormList>
  )
}

export default CategorizeConfig
