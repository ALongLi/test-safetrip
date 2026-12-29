import React, { useState, useRef, useEffect, useImperativeHandle } from 'react'
import { EditableProTable } from '@ant-design/pro-table'
import {
  Form,
  Card,
  Button,
  Select,
  Popover,
  message,
  Popconfirm,
  Modal,
  Input,
  Drawer,
  Row,
  Col,
  Space,
  InputNumber,
} from 'antd'
import {
  PlusOutlined,
  PlusCircleTwoTone,
  MinusCircleTwoTone,
  MinusCircleOutlined,
} from '@ant-design/icons'
import { Expression } from '@/components/Expression/List'
import { funlist, enumlists } from '@/services/accessContract'
// import { getDetail, queryFieldList, save } from '@/services/business-contract'
import { dataType } from './config'
import { generateUUID } from '@/util'
import { convertStrToExpression, convertExpressionToStr } from '@/util/expression'
import { cloneDeep } from 'lodash-es'
import { ReactSortable } from 'react-sortablejs'
import './EditTableServiceOut.ctc.css'
import './EditTableServiceOut.scss'

function Index(props) {
  const {
    query: { epNo, type },
    value,
    onChange,
    tableRef,
  } = props

  let ids = [],
    mappKey = {}
  const recursion = (dataSource, parentLevel) => {
    return dataSource?.map((item) => {
      const level = parentLevel != undefined ? parentLevel + 1 : 0
      //  const {mappingType,value:mappingValue}=item.mappingConfigs || []
      const id = generateUUID()
      if (item.mappingConfigs?.length > 0) {
        item.mappingConfigs.forEach((item) => {
          const jsonVal = item.value ? JSON.parse(item.value) : {}
          if (item.mappingType == 'CONDITIONMAPPING') {
            jsonVal.conditionRule.forEach((conditItem) => {
              conditItem.condit = convertStrToExpression(conditItem.condit)
            })
          }
          item.value = jsonVal
        })
      }
      //mappKey[id] ={mappingType,value:mappingValue?JSON.parse(mappingValue):{}}
      mappKey[id] = item.mappingConfigs || [{ mappingType: '', value: { mappingValue: '' } }]
      if (item?.children?.length > 0) {
        ids.push(id)
        const newchildren = recursion(item?.children, level)
        return {
          ...item,
          level,
          id,
          required: item.required ? 'Y' : 'N',
          children: newchildren,
        }
      } else {
        return {
          ...item,
          level,
          id,
          required: item.required ? 'Y' : 'N',
        }
      }
    })
  }

  const [dataSource, setDataSource] = useState([])
  const [editableKeys, setEditableRowKeys] = useState([])
  const [selectedRowKeys, setSelectedRowKeys] = useState([])
  const [expandedRowKeys, setExpandedRowKeys] = useState([])
  const [enumListsData, setEnumLists] = useState({})
  const [mappedValue, setMappedValue] = useState(mappKey)
  const [drawerVisable, setDeaverVis] = useState({ id: '', isShow: false })
  const drawFormRef = useRef()
  const actionRef = useRef()
  const formRef = useRef()
  const [tableForm] = Form.useForm()

  useEffect(() => {
    const newData = recursion(value || [])
    setDataSource(newData)
    onChange(newData)
    setExpandedRowKeys(ids)

    const ininData = async () => {
      const res = await enumlists()
      const enumMappinglist = await funlist()
      setEnumLists({
        ...res.body,
        funcList: enumMappinglist.body,
      })
      // if (res.code == '0') {
      //   setEnumLists(res.body)
      // }
    }
    ininData()
  }, [])

  const columns = [
    {
      title: <span>字段名称</span>,
      dataIndex: 'name',
      formItemProps: () => {
        return {
          rules: [{ required: true, message: '此项为必填项' }],
        }
      },
      editable: false,
    },
    {
      title: '类型',
      dataIndex: 'dataType',
      valueEnum: dataType,
      formItemProps: () => {
        return {
          rules: [{ required: true, message: '此项为必填项' }],
        }
      },
      editable: false,
    },
    {
      title: '是否必填',
      dataIndex: 'required',
      valueEnum: {
        Y: '是',
        N: '否',
      },
      formItemProps: () => {
        return {
          rules: [{ required: true, message: '此项为必填项' }],
        }
      },
      editable: false,
    },
    {
      title: '传值约定',
      dataIndex: 'mapping',
      width: 700,
      formItemProps: () => {
        return {
          rules: [{ required: false, message: '此项为必填项' }],
        }
      },
      render: (_, record) => {
        const mapping = record.id
        return mappedValue[record.id]?.map((item, index) => {
          return (
            <div className="mb10">
              <Select
                options={enumListsData.MappingConfigOutputTypeEnum}
                style={{ width: '150px', marginRight: '5px' }}
                onChange={(val) => {
                  item = {
                    mappingType: val,
                    value: { mapValue: '' },
                  }
                  mappedValue[record.id][index] = item
                  setMappedValue({
                    ...mappedValue,
                  })
                }}
                allowClear
                value={item['mappingType']}
              />
              {['DIRECTMAPPING'].includes(item['mappingType']) && (
                <>
                  <Select
                    options={enumListsData.MappingConfigOutputValueEnum}
                    style={{ width: '150px', marginRight: '5PX' }}
                    onChange={(val) => {
                      item = {
                        ...item,
                        value: { mapValue: val },
                      }
                      mappedValue[record.id][index] = item
                      setMappedValue({
                        ...mappedValue,
                      })
                    }}
                    value={item.value?.mapValue}
                  />
                </>
              )}
              {['PREDEFINEMAPPING'].includes(item['mappingType']) && (
                <>
                  <Select
                    options={enumListsData.MappingConfigOutputValueEnum}
                    style={{ width: '150px', marginRight: '5PX' }}
                    onChange={(val) => {
                      item = {
                        mappingType: item.mappingType,
                        value: {
                          ...item.value,
                          mapValue: val,
                        },
                      }
                      mappedValue[record.id][index] = item
                      setMappedValue({
                        ...mappedValue,
                      })
                    }}
                    value={item.value?.mapValue}
                  />
                  <Select
                    options={enumListsData.funcList}
                    style={{ width: '150px', marginRight: '5PX' }}
                    showSearch
                    onChange={(val) => {
                      item = {
                        mappingType: item.mappingType,
                        value: {
                          ...item.value,
                          enumType: val,
                        },
                      }
                      mappedValue[record.id][index] = item
                      setMappedValue({
                        ...mappedValue,
                      })
                    }}
                    value={item.value?.enumType}
                  />

                  <Input
                    addonBefore="显示值"
                    className="w200"
                    onChange={(e) => {
                      item = {
                        mappingType: item.mappingType,
                        value: {
                          ...item.value,
                          enumValue: e.target.value,
                        },
                      }
                      mappedValue[record.id][index] = item
                      setMappedValue({
                        ...mappedValue,
                      })
                    }}
                    value={item.value?.enumValue}
                  />
                </>
              )}

              {['CONDITIONMAPPING'].includes(item['mappingType']) && (
                <>
                  <Select
                    options={enumListsData.MappingConfigOutputValueEnum}
                    value={mappedValue[record.id][index]?.value?.mapValue}
                    style={{ width: '150px' }}
                    disabled
                  />
                  <Button
                    type="link"
                    className="pr5"
                    onClick={() => {
                      if (!item.value.mapValue) {
                        item = {
                          mappingType: item.mappingType,
                          value: {
                            mapValue: '',
                            conditionRule: [],
                            // {
                            //   condit: { expr: '', conditions: [] },
                            //   value: '',
                            //   }
                          },
                        }
                        mappedValue[record.id][index] = item
                        setMappedValue({
                          ...mappedValue,
                        })
                      }
                      setDeaverVis({
                        id: record.id,
                        isShow: true,
                        rowIndex: index
                      })
                    }}>
                    映射字段
                  </Button>
                </>
              )}

              <Button
                type="link"
                className="pr5"
                onClick={() => {
                  mappedValue[record.id].push({
                    mappingType: '',
                    value: { mapValue: '' },
                  })
                  setMappedValue({
                    ...mappedValue,
                  })
                }}>
                新增
              </Button>
              {mappedValue[record.id].length > 1 && (
                <Button
                  type="link"
                  className="pl0 cff0000"
                  color="danger"
                  onClick={() => {
                    mappedValue[record.id].splice(index, 1)
                    setMappedValue({
                      ...mappedValue,
                    })
                  }}>
                  删除
                </Button>
              )}
            </div>
          )
        })
      },
    },
    {
      title: '字段描述',
      dataIndex: 'desc',
      width: 350,
      formItemProps: () => {
        return {
          rules: [{ required: true, message: '此项为必填项' }],
        }
      },
      editable: false,
      render:(_,{desc})=>{
        return <span style={{wordWrap:'break-word',whiteSpace:'break-spaces'}}>{desc}</span>
      }
    },
    {
      title: '枚举备注',
      dataIndex: 'remark',
      formItemProps: () => {
        return {
          rules: [{ required: false, message: '此项为必填项' }],
        }
      },
      editable: false,
      render:(_,{remark})=>{
        return <span style={{wordWrap:'break-word',whiteSpace:'break-spaces'}}>{remark}</span>
      }
    },
  ]

  useImperativeHandle(tableRef, () => ({
    checkForm: async () => {
      await tableForm?.validateFields()
    },
    getMapp: () => {
      let map = {}
      const check = () => {
        let isCheck = true
        for (let key in mappedValue) {
          //提交给后端的value是字符串
          mappedValue[key].forEach((item) => {
            if (item.mappingType == 'CONDITIONMAPPING') {
              //提交给后端时，条件要转换成字符串
              if (item.value.conditionRule.length == 0) {
                isCheck = false
              }
            }
          })
        }
        if (isCheck) {
          return { code: '0', msg: 'success' }
        }
        return { code: '-1', msg: '条件映射时至少一组条件表达式，请补充' }
      }
      const checkData = check()
      if (checkData.code == '-1') {
        return checkData
      }
      let newMappValue = cloneDeep(mappedValue)
      for (let key in newMappValue) {
        //提交给后端的value是字符串
        newMappValue[key].forEach((item) => {
          if (item.mappingType == 'CONDITIONMAPPING') {
            //提交给后端时，条件要转换成字符串
            item.value.conditionRule?.forEach((conditItem) => {
              conditItem.condit = convertExpressionToStr(conditItem.condit)
            })
          }
          item.value = JSON.stringify(item.value)
        })
        // map[key] = {
        //   mappingType: mappedValue[key].mappingType,
        //   value:mappedValue[key].value
        // }
      }
      return newMappValue
    },
    check: () => {

    },
    update: (data) => {
      const newData = recursion(data || [])
      setDataSource(newData)
      onChange(newData)
      setExpandedRowKeys(ids)
      setMappedValue(mappKey)
    },
  }))
  const onClose = async () => {
    const values = drawFormRef.current.getFieldsValue()
    const newValues = JSON.stringify(values)
    const oldValues = JSON.stringify(mappedValue[drawerVisable.id][drawerVisable.rowIndex].value)
    if (newValues != oldValues) {
      Modal.confirm({
        title: '保存提醒',
        content: '条件映射有修改，是否需要保存？',
        onOk: async (close) => {
          close()
          const vali = await drawFormRef.current.validateFields()
          //重新排个序
          values.conditionRule.sort((a, b) => {
            return a.index - b.index
          })
          mappedValue[drawerVisable.id][drawerVisable.rowIndex] = {
            ...mappedValue[drawerVisable.id][drawerVisable.rowIndex],
            value: values,
          }
          setMappedValue(mappedValue)
          setDeaverVis({ ...drawerVisable, isShow: false })
          // drawFormRef.current.setFieldValue('conditionRule', values.conditionRule)
        },
        onCancel: () => {
          setDeaverVis({ ...drawerVisable, isShow: false })
        },
      })
    } else {
      setDeaverVis({ ...drawerVisable, isShow: false })
    }
  }
  const onOK = (values) => {
    values.conditionRule.sort((a, b) => {
      return a.index - b.index
    })
    console.log(values)

    mappedValue[drawerVisable.id][drawerVisable.rowIndex] = {
      ...mappedValue[drawerVisable.id][drawerVisable.rowIndex],
      value: values,
    }
    setMappedValue(mappedValue)
    setDeaverVis({ ...drawerVisable, isShow: false })
    // drawFormRef.current.setFieldValue('conditionRule', values.conditionRule)
  }
  const expressDemo = convertStrToExpression(
    JSON.stringify({
      expr: 'a && b',
      conditions: [
        {
          id: 'a',
          condition: {
            field: {
              type: 'STRING',
              value: 'a',
            },
            predicate: 'EQUAL',
            values: [
              {
                type: 'FIXED',
                value: 'a',
              },
            ],
          },
        },
        {
          id: 'b',
          condition: {
            field: {
              type: 'STRING',
              value: 'b',
            },
            predicate: 'EQUAL',
            values: [
              {
                type: 'FIXED',
                value: 'b',
              },
            ],
          },
        },
      ],
    })
  )
  return (
    <div>
      <EditableProTable
        expandable={{
          defaultExpandAllRows: true,
          indentSize: 10,
          expandedRowKeys,
          onExpand: (expanded, record) => {
            if (expanded) {
              setExpandedRowKeys([...expandedRowKeys, record?.id])
            } else {
              setExpandedRowKeys(expandedRowKeys.filter((item) => item !== record?.id))
            }
          },
        }}
        bordered
        actionRef={actionRef}
        editableFormRef={formRef}
        rowKey="id"
        headerTitle=""
        maxLength={5}
        recordCreatorProps={false}
        columns={columns}
        value={dataSource}
        onChange={setDataSource}
        editable={{
          type: 'multiple',
          editableKeys,
          form: tableForm,
          onChange: setEditableRowKeys,
          // 实时保存
          onValuesChange: (record, recordList) => {
            setDataSource(recordList)
            onChange(recordList)
          },
        }}
      />

      <Drawer
        width={'60%'}
        destroyOnClose={true}
        title="条件映射详情"
        onClose={onClose}
        open={drawerVisable.isShow}>
        <Form
          ref={drawFormRef}
          onFinish={onOK}
          initialValues={{
            ...mappedValue[drawerVisable.id]?.[drawerVisable.rowIndex].value,
          }}>
          <div className="fwb mb10">基本信息</div>
          <Row gutter={16} className={'borderBottom1'}>
            <Col span={24}>
              <Form.Item
                name="mapValue"
                label="映射参数"
                rules={[{ required: true, message: `映射值不可为空` }]}>
                <Select
                  options={enumListsData.MappingConfigOutputValueEnum}
                  style={{ width: '200px' }}
                />
              </Form.Item>
            </Col>
          </Row>
          <div className="fwb mb10">配置信息</div>

          <Form.List name="conditionRule">
            {(fields, { add, remove }) => (
              <>
                {fields.map((_a) => {
                  var { key, name } = _a
                  return (
                    <div key={key} className="condition-item">
                      <Form.Item
                        name={[name, 'index']}
                        label="优先级"
                        rules={[{ required: true, message: `映射值不可为空` }]}
                      // style={{ marginTop: '-50px' }}
                      >
                        <InputNumber
                          min={1}
                          className="w300"
                          addonAfter={<span>从1开始越小优先级越高</span>}
                        />
                      </Form.Item>
                      <Form.Item name={[name, 'condit']}>
                        <Expression title="" name={name} type={type} />
                      </Form.Item>
                      <Form.Item
                        name={[name, 'value']}
                        label="映射值"
                        rules={[{ required: true, message: `映射值不可为空` }]}
                        style={{ marginTop: '-50px' }}>
                        <Input className="w200" />
                      </Form.Item>

                      <Button
                        danger
                        type="text"
                        className="mr10 r10 b10 fs14"
                        onClick={() => remove(name)}>
                        删除
                      </Button>
                    </div>
                  )
                })}
                <Button
                  type="primary"
                  className="mr10"
                  // onClick={() => add()}
                  onClick={() => {
                    let data = drawFormRef.current.getFieldsValue()
                    data.conditionRule.push({
                      condit: { expr: '', conditions: [] },
                      value: '',
                    })
                    // let newdata = cloneDeep(mappedValue)
                    // newdata[drawerVisable.id][0].value.conditionRule.push({
                    //   condit: { expr: '', conditions: [] },
                    //   value: '',
                    // })
                    // setMappedValue(newdata)
                    // setMappedValue(newdata)
                    drawFormRef.current.setFieldValue('conditionRule', data.conditionRule)
                  }}>
                  新增一组映射
                </Button>
              </>
            )}
          </Form.List>

          {/* <Row gutter={16} className={'borderBottom1'}>
            <Col span={24}>
              <Form.Item name="condition" label="">
              <Expression title="" name="identifyCondition" type={type} />
              </Form.Item>
              <Form.Item name="value" label="映射值">
                <Input className='w200' />
              </Form.Item>
            </Col>

          </Row> */}
          <div className="jcfe mt10 df pa b0 r10">
            <Button className="mr10" onClick={onClose}>
              取消
            </Button>
            <Button type="primary" htmlType="submit">
              确定
            </Button>
          </div>
        </Form>
      </Drawer>
    </div>
  )
}

export default Index
