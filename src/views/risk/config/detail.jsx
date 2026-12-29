import ProForm, {
  ModalForm,
  ProFormCheckbox,
  ProFormList,
  ProFormSelect,
  ProFormText,
  ProFormTextArea,
} from '@ant-design/pro-form'
import { Button, Card, Col, Form, message, notification, Row, Space, Tag, Tooltip } from 'antd'
import { QuestionCircleOutlined } from '@ant-design/icons'
import React, { useRef, useState } from 'react'
import CategorizeConfig from './CategorizeConfig'
import './index.scss'
import TestConfig from './TestConfig'
import { RiskEditor } from '@/components/RiskEditor'
import { EditableProTable } from '@ant-design/pro-table'
import TagList from './components/TagList'
import { useAsyncEffect, useSetState } from 'ahooks'
import { getAllEpNo } from '@/services/eventPoint'
import { getItemCache } from '@/services/sys-dict'
import { getConfig, getHistoryConfig, saveConfig, testConfig } from '@/services/InterventionConfig'
import { translate } from '@/util/shark'
import { isEnUS } from '@/util'
import HistoryConfig from './components/HistoryConfig'

const layout = {
  labelCol: {
    // span: 2,
    flex: '150px',
  },
  wrapperCol: {
    span: 20,
  },
}
export default function Detail({ goto, query }) {
  const { type, id, historyId } = query
  const formRef = useRef()
  const [form] = Form.useForm()
  const [testForm] = Form.useForm()
  const [enumState, setEnumState] = useSetState({
    epNoList: [],
    categoryList: [],
    mappingTypeList: [],
  })
  const [editableKeys, setEditableRowKeys] = useState(() => [])
  const [testModalOpen, setTestModalOpen] = useState(false)
  const [dataSource, setDataSource] = useState([])
  const [storageDefaultKeys, setStorageDefaultKeys] = useState([])

  const columns = [
    {
      
      title: translate('field','字段'),

      dataIndex: 'field',
      formItemProps: () => {
        return {
          rules: [{ required: true, message: translate('cantNotEmpty') }],
        }
      },
      // 第一行不允许编辑
      // editable: (text, record, index) => {
      //   return !storageDefaultKeys.includes(text)
      // },
      width: '30%',
    },

    {
      
      title: translate('valueRoutes','取值'),

      dataIndex: 'routes',
      // formItemProps: () => {
      //   return {
      //     rules: [{ required: true, message: '此项为必填项' }],
      //   }
      // },
      renderFormItem: (_, { isEditable }) => {
        return <TagList />
      },
      render: (_, row) =>
        row?.routes?.map((item) => (
          <div key={item} className="fetch_path">
            <Tag>{item}</Tag>
          </div>
        )),
    },
    {
      
      title: translate('enumMapping','枚举映射'),

      key: 'mapping',
      dataIndex: 'mapping',
      valueType: 'select',
      fieldProps: {
        showSearch: true,
        options: enumState.mappingTypeList,
        fieldNames: { label: isEnUS ? 'nameEn' : 'nameZh', value: 'code' },
      },
      // valueEnum: {
      //   A: { text: 'A', value: 'A' },
      //   B: { text: 'B', value: 'B' },
      //   C: { text: 'C', value: 'C' },
      // },
    },
    {
      
      title: translate('common-option','操作'),
      valueType: 'option',
      width: 200,
      render: (text, record, _, action) => [
        <a
          key="editable"
          onClick={() => {
            console.log(record)
            action?.startEditable?.(record.id)
          }}>
          {translate('common-edit')}
        </a>,

        !storageDefaultKeys.includes(record.field) && (
          <a
            key="delete"
            onClick={() => {
              const newData = dataSource.filter(item => item.id !== record.id)
              setDataSource(newData)
              formRef.current?.setFieldsValue({ mapping: newData })
            }}>
            {translate('common-delete')}
          </a>
        ),
      ],
    },
  ]

  const handleCancel = (key, row, originRow) => {
    const { field } = originRow
    if (!field) {
      setDataSource(dataSource.filter((item) => item.id !== key))
    }
  }

  /**
   * 保存
   * @param {Object} values
   */
  const submit = async (values) => {
    const {
      body,
      code,
      message: msg,
    } = await saveConfig({
      id,
      ...values,
      orderIdPath: values.orderIdPath.map((item) => item.orderId),
      orderTypePath: values.orderTypePath.map((item) => item.orderType),
      uidPath: values.uidPath.map((item) => item.uid),
      priorityEventIdPath: values.priorityEventIdPath?.map((item) => item.eventId) || undefined,
      interventionExpression: values.interventionExpression[0] || {},
    })
    if (code === '0') {
      message.success(translate('common-operate-success'))
      goto('/risk/config')
    } else {
      notification['error']({
        message: translate('common-operate-fail') + '!!!',
        description: msg,
        duration: 5,
        key: 'error',
      })
    }
    // let res
    // if (type == 'edit') {
    // res = await edit({
    //   ...values,
    //   orderIdPath: values.orderIdPath.map((item) => item.orderId),
    //   uidPath: values.uidPath.map((item) => item.uid),
    //   interventionExpression: values.interventionExpression[0] || {},
    // })
    // } else {
    //   res = await create({
    //     ...values,
    //   })
    // }
  }

  useAsyncEffect(async () => {
    const { body, code } = await getAllEpNo()
    if (code == '0') {
      setEnumState({
        epNoList: body.map((item) => ({ label: item.epNo + '-' + item.epName, value: item.epNo })),
      })
    }
  }, [])

  useAsyncEffect(async () => {
    const { body, code } = await getItemCache({ category: 'INTERVENTION_CATEGORY' })
    if (code == '0') {
      setEnumState({
        categoryList: body || [],
      })
    }
  }, [])
  useAsyncEffect(async () => {
    const { body, code } = await getItemCache({ category: 'MAPPING_TYPE' })
    if (code == '0') {
      setEnumState({
        mappingTypeList: body || [],
      })
    }
  }, [])
  useAsyncEffect(async () => {
    if (type == 'edit' || type == 'view') {
      let body, code;
      if (historyId) {
        const res = await getHistoryConfig({ historyId: historyId });
        body = res.body
        code = res.code
      } else {
        const res = await getConfig({ id: id });
        body = res.body
        code = res.code
      }
      if (code == '0') {
        form.setFieldsValue({
          ...body,
          orderIdPath: body?.orderIdPath?.map((item) => ({ orderId: item })) || [],
          orderTypePath: body?.orderTypePath?.map((item) => ({ orderType: item })) || [],
          uidPath: body?.uidPath?.map((item) => ({ uid: item })) || [],
          priorityEventIdPath: body?.priorityEventIdPath?.map((item) => ({ eventId: item })) || [{ eventId: '' }],
          interventionExpression: [body.interventionExpression].filter(Boolean),
        })
        // setHistoryId(body.historyId || '')
        let now = Date.now()
        const list = body.mapping.map((item) => ({
          ...item,
          id: item.field + now--,
        }))
        setDataSource(list)
      }
    }
  }, [])
  return (
    <>
      <Card className="mb16 br8" title={translate('configDetail')}>
        <ProForm
          form={form}
          formRef={formRef}
          {...layout}
          layout="horizontal"
          labelAlign="right"
          submitter={false}
          onFinish={submit}
          initialValues={{
            comment: '',
          }}
          formKey="base-form-use-demo"
        
          autoFocusFirstInput>
          <Row>
            <Col span={24}>
              <ProFormSelect
                name="epNo"
                label={translate('common-epNo')}
                rules={[{ required: true, message: translate('cantNotEmpty') }]}
                options={enumState.epNoList}
                showSearch
                placeholder={translate('common-pleaseChoose')}
              />
            </Col>
            <Col span={24}>
              {/* <ProForm.Item
                name="fieldsType"
                label="分类标签"
              >
                <CategorizeConfig
                name="fieldsType" label="分类标签"
                ></CategorizeConfig>
              </ProForm.Item> */}
              <CategorizeConfig
                name="categorySelectors"
                label={translate('categoryCode')}
                categoryList={enumState.categoryList}></CategorizeConfig>
            </Col>
            <Col span={24}>
              <ProFormSelect
                name="defaultCategoryCode"
               
                label={translate('defaultCategoryCode','默认分类标签')}
                rules={[{ required: true, message: translate('cantNotEmpty') }]}
                options={enumState.categoryList}
                fieldProps={{
                  fieldNames: { label: isEnUS ? 'nameEn' : 'nameZh', value: 'code' },
                }}
                placeholder={translate('common-pleaseChoose')}
              />
            </Col>
            <Col span={24}>
              <TestConfig
                name="interventionExpression"
              
                label={translate('riskInterventionScope','风控干预范围')}></TestConfig>
              {/* <ProForm.Item name="fields" label="风控干预范围"></ProForm.Item> */}
            </Col>
            <Col span={24}>
              <ProFormCheckbox.Group
                name="showScope"
              
                label={translate('supportDisplayRange','支持展示范围')}
                rules={[{ required: true, message: translate('cantNotEmpty') }]}
                options={[
                  { label: '干预事件', value: '1' },
                  { label: '未干预事件', value: '2' },
                ]}
              />
            </Col>
            {/* 665d84a353712e753fdd9c02 */}
            <Col span={24}>
              <ProFormList
                name="orderIdPath"
                label="订单号取值"
                creatorButtonProps={{
                  creatorButtonText: translate('common-new'),
                  icon: false,
                  type: 'link',
                  style: { width: 'unset' },
                }}
                min={1}
                initialValue={[
                  {
                    orderId: '',
                  },
                ]}
                // rules={[{ required: true, message: translate('cantNotEmpty') }]}
                copyIconProps={false}
                deleteIconProps={{ tooltipText: translate('common-delete') }}
                itemRender={({ listDom, action }) => (
                  <div
                    style={{
                      display: 'inline-flex',
                      marginInlineEnd: 25,
                    }}>
                    {listDom}
                    {action}
                  </div>
                )}>
                <ProFormText
                  name="orderId"
                  // rules={[{ required: true, message: translate('cantNotEmpty') }]}
                  placeholder={translate('common-placeholder')}
                />
              </ProFormList>
            </Col>
            <Col span={24}>
              <ProFormList
                name="orderTypePath"
                label="订单类型取值"
                creatorButtonProps={{
                  creatorButtonText: translate('common-new'),
                  icon: false,
                  type: 'link',
                  style: { width: 'unset' },
                }}
                min={1}
                initialValue={[
                  {
                    orderId: '',
                  },
                ]}
                // rules={[{ required: true, message: translate('cantNotEmpty') }]}
                copyIconProps={false}
                deleteIconProps={{ tooltipText: translate('common-delete') }}
                itemRender={({ listDom, action }) => (
                  <div
                    style={{
                      display: 'inline-flex',
                      marginInlineEnd: 25,
                    }}>
                    {listDom}
                    {action}
                  </div>
                )}>
                <ProFormText
                  name="orderType"
                  // rules={[{ required: true, message: translate('cantNotEmpty') }]}
                  placeholder={translate('common-placeholder')}
                />
              </ProFormList>
            </Col>
            <Col span={24}>
              <ProFormList
                name="uidPath"
                label="用户UID取值"
                creatorButtonProps={{
                  creatorButtonText: translate('common-new'),
                  icon: false,
                  type: 'link',
                  style: { width: 'unset' },
                }}
                min={1}
                initialValue={[
                  {
                    uid: '',
                  },
                ]}
                rules={[{ required: true, message: translate('cantNotEmpty') }]}
                copyIconProps={false}
                deleteIconProps={{ tooltipText: translate('common-delete') }}
                itemRender={({ listDom, action }) => (
                  <div
                    style={{
                      display: 'inline-flex',
                      marginInlineEnd: 25,
                    }}>
                    {listDom}
                    {action}
                  </div>
                )}>
                <ProFormText
                  name="uid"
                  rules={[{ required: true, message: translate('cantNotEmpty') }]}
                  placeholder={translate('common-placeholder')}
                />
              </ProFormList>
            </Col>
            <Col span={24}>
              <ProFormList
                name="priorityEventIdPath"
                label={
                  <span>
                    事件ID取值{' '}
                    <Tooltip
                      title={
                        isEnUS
                          ? 'Event ID corresponding to "Handling prompts" and "Risk Remark"'
                          : '"客服处理提示"和"对内风险说明"对应的事件ID'
                      }>
                      <QuestionCircleOutlined style={{ color: '#999' }} />
                    </Tooltip>
                  </span>
                }
                creatorButtonProps={{
                  creatorButtonText: translate('common-new'),
                  icon: false,
                  type: 'link',
                  style: { width: 'unset' },
                }}
                min={1}
                initialValue={[
                  {
                    eventId: '',
                  },
                ]}
                copyIconProps={false}
                deleteIconProps={{ tooltipText: translate('common-delete') }}
                itemRender={({ listDom, action }) => (
                  <div
                    style={{
                      display: 'inline-flex',
                      marginInlineEnd: 25,
                    }}>
                    {listDom}
                    {action}
                  </div>
                )}>
                <ProFormText
                  name="eventId"
                  placeholder={translate('common-placeholder')}
                />
              </ProFormList>
            </Col>
            <Col span={24}></Col>
            <Col span={24}>
              <ProForm.Item name="mapping" label="取值配置" wrapperCol={{ span: 16 }}>
                <EditableProTable
                  className="mapping-edit-table"
                  rowKey="id"
                  // controlled={true}
                  columns={columns}
                  value={dataSource}
                  onChange={setDataSource}
                  recordCreatorProps={{
                    position: 'bottom',
                    newRecordType: 'dataSource',
                    record: () => ({ id: Date.now().toString() }),
                  }}
                  editable={{
                    type: 'multiple',
                    editableKeys,
                    onChange: setEditableRowKeys,
                    onCancel: handleCancel,
                    actionRender: (row, config, defaultDom) => {
                      if (storageDefaultKeys.includes(row.field)) {
                        return [defaultDom.save, defaultDom.cancel]
                      }
                      // 实时保存
                      return [defaultDom.save, defaultDom.delete, defaultDom.cancel]
                      // return [defaultDom.save, defaultDom.delete]
                    },
                  }}
                />
              </ProForm.Item>
            </Col>
            <Col span={24}>
              <ProForm.Item
                name="eventDescZh"
                label={translate('eventDesc') + '(zh_CN)'}
                wrapperCol={{ span: 16 }}>
                <RiskEditor
                  style={{ height: '200px' }}
                  listSource={dataSource.filter(
                    (item) => item.field && item.routes?.length > 0
                  )}></RiskEditor>
              </ProForm.Item>
            </Col>

            <Col span={24}>
              <ProForm.Item
                name="eventDescEn"
                label={translate('eventDesc') + '(en_US)'}
                wrapperCol={{ span: 16 }}>
                <RiskEditor
                  style={{ height: '200px' }}
                  listSource={dataSource.filter(
                    (item) => item.field && item.routes?.length > 0
                  )}></RiskEditor>
              </ProForm.Item>
            </Col>
            <Col span={24}>
              <ProForm.Item
                name="handleTipZh"
                label={translate('handleTip') + '(zh_CN)'}
                wrapperCol={{ span: 16 }}>
                <RiskEditor
                  style={{ height: '200px' }}
                  listSource={dataSource.filter(
                    (item) => item.field && item.routes?.length > 0
                  )}></RiskEditor>
              </ProForm.Item>
            </Col>
            <Col span={24}>
              <ProForm.Item
                name="handleTipEn"
                label={translate('handleTip') + '(en_US)'}
                wrapperCol={{ span: 16 }}>
                <RiskEditor
                  style={{ height: '200px' }}
                  listSource={dataSource.filter((item) => item.field && item.routes?.length > 0)}
                  editorDidMount={() => console.log('editorDidMount')}></RiskEditor>
              </ProForm.Item>
            </Col>
          </Row>
          {type === 'edit' && (
            <Col span={24}>
              <ProFormTextArea
                name="remark"
                label='变更描述'
                placeholder={translate('common-placeholder')}
                rules={[{ required: true, message: translate('cantNotEmpty') }]}
                wrapperCol={{ span: 16 }}
              />
            </Col>
          )}
          <div className={'fmDetails_footer'}>
            <div className={'fmDetails_footer_left'}></div>
            <Space>
              {type !== 'view' && (
                <>
                  <Button
                    type="primary"
                    onClick={async () => {
                      const values = await form.validateFields()
                      setTestModalOpen(true)
                    }}>
                    测试
                  </Button>
                  <ModalForm
                    title="配置测验"
                    // trigger={<Button type="primary">测试</Button>}
                    open={testModalOpen}
                    form={testForm}
                    width={1000}
                    autoFocusFirstInput
                    modalProps={{
                      destroyOnClose: true,
                      onCancel: () => setTestModalOpen(false),
                    }}
                    submitTimeout={2000}
                    submitter={{
                      searchConfig: {
                        submitText: '测验',
                      },
                    }}
                    onFinish={async (values) => {
                      const formVals = await form.validateFields()

                      const { code, body } = await testConfig({
                        riskFactContent: values.riskFactContent,
                        interventionConfig: {
                          id,
                          ...formVals,
                          orderIdPath: formVals.orderIdPath.map((item) => item.orderId),
                          orderTypePath: formVals.orderTypePath.map((item) => item.orderType),
                          uidPath: formVals.uidPath.map((item) => item.uid),
                          priorityEventIdPath: formVals.priorityEventIdPath?.map((item) => item.eventId) || undefined,
                          interventionExpression: formVals.interventionExpression[0] || {},
                        },
                      })
                      if (code == 0) {
                        testForm.setFieldsValue({
                          params: JSON.stringify(body, null, 2),
                        })
                        return true
                      }
                      // console.log(values.name)
                      // message.success('提交成功')
                      // return true
                    }}>
                    {/* rules={[{ required: true, message: translate('cantNotEmpty') }]} */}
                    <Row>
                      <Col span={12}>
                        <ProForm.Item
                          name="riskFactContent"
                          label={'事件报文'}
                          rules={[{ required: true, message: translate('cantNotEmpty') }]}>
                          <RiskEditor
                            style={{ height: '500px' }}
                            listSource={false}
                            options={{
                              language: 'json',
                              lineNumbers: false,
                            }}
                            editorDidMount={() => {
                              //
                            }}></RiskEditor>
                        </ProForm.Item>
                      </Col>

                      <Col span={12}>
                        <ProForm.Item name="params" label={'配置结果（测验后展示）'}>
                          <RiskEditor
                            style={{ height: '500px' }}
                            listSource={false}
                            options={{
                              language: 'json',
                              lineNumbers: false,
                            }}></RiskEditor>
                        </ProForm.Item>
                      </Col>
                    </Row>
                  </ModalForm>
                  <Button type="primary" htmlType="submit">
                    {translate('common-submit')}
                  </Button>
                </>
              )}
              {/* <Button type="primary">暂存</Button> */}
              <Button
                onClick={() => {
                  goto('/risk/config')
                }}>
                {translate('common-backToList')}
              </Button>
            </Space>
          </div>
        </ProForm>
      </Card>
      {
        type === 'view' && (
          <HistoryConfig goto={goto} query={query} historyId={historyId} />
        )
      }
    </>
  )
}
