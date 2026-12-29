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
  TreeSelect,
} from 'antd'
import { PlusOutlined, PlusCircleTwoTone, MinusCircleTwoTone } from '@ant-design/icons'
// import { getDetail, queryFieldList, save } from '@/services/business-contract'
import { contractType, treeData } from './config'
import { generateUUID } from '@/util'
import { cloneDeep } from 'lodash-es'
import './EditTableService.ctc.css'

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

      if (item?.children?.length > 0) {
        const id = generateUUID()
        ids.push(id)
        mappKey[id] = [{ mappType: '', id: generateUUID() }]
        const newchildren = recursion(item?.children, level)
        return {
          ...item,
          level,
          id,
          required: item.required ? 'Y' : 'N',
          children: newchildren,
        }
      } else {
        const id = generateUUID()
        mappKey[id] = [{ mappType: '', id: generateUUID() }]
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
  const [mappedValue, setMappedValue] = useState(mappKey)
  const actionRef = useRef()
  const formRef = useRef()
  const [tableForm] = Form.useForm()

  useEffect(() => {
    const newData = recursion(value || [])
    setDataSource(newData)
    onChange(newData)
    setExpandedRowKeys(ids)
  }, [])
  const onAdd = async (action, record) => {
    const isAdd = Number(record?.level) < 3
    if (isAdd) {
      setExpandedRowKeys([...expandedRowKeys, record?.id])
      await handleAdd(action, record)
    } else {
      message.warning('默认支持最多4层嵌套')
    }
  }
  const handleAdd = async (action, record) => {
    const [list, addId] = loopDataSourceAdd(dataSource, record)
    setDataSource(list)
    setEditableRowKeys([...editableKeys, addId])
  }
  const loopDataSourceAdd = (data, record) => {
    // const addId = (Math.random() * 1000000).toFixed(0).toString()
    const addId = `add_0${Date.now()}`
    const id = record?.id
    const level = record?.level
    const loopDataSource = (data, id, level) => {
      return data.map((item) => {
        if (item.id === id) {
          return {
            ...item,
            children:
              item?.children?.length > 0
                ? [
                    ...item.children,
                    {
                      id: addId,
                      level: level + 1,
                    },
                  ]
                : [
                    {
                      id: addId,
                      level: level + 1,
                    },
                  ],
          }
        } else {
          if (item.children) {
            const newChildren = loopDataSource(item.children, id, level)
            return {
              ...item,
              children: newChildren.length > 0 ? newChildren : undefined,
            }
          }
          return item
        }
      })
    }
    return [loopDataSource(data, id, level), addId]
  }

  const columns = [
    {
      title: <span className="item-required">字段名称</span>,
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
      valueEnum: contractType,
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
      title: '字段描述',
      dataIndex: 'desc',
      formItemProps: () => {
        return {
          rules: [{ required: true, message: '此项为必填项' }],
        }
      },
      editable: false,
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
        return mappedValue[record.id]?.map((item, index) => {
          return (
            <div className="df aic mb5" key={item.id}>
              <Select
                options={[
                  { label: '直接映射', value: '001' },
                  { label: '枚举映射', value: '002' },
                  { label: '常量映射', value: '003' },
                ]}
                style={{ width: '100px' }}
                onChange={(val) => {
                  const newdata = mappedValue[record.id] || []
                  newdata[index] = { mappType: val, id: newdata[index]['id'] }
                  setMappedValue({
                    ...mappedValue,
                    [record.id]: newdata,
                  })
                }}
                value={item.mappType}
              />
              {['001', '003'].includes(mappedValue[record.id][index]['mappType']) && (
                <Input
                  className="w100 ml5"
                  onChange={(e) => {
                    const newdata = mappedValue[record.id]
                    newdata[index]['mappTypeValue'] = e.target.value
                    setMappedValue({
                      ...mappedValue,
                      [record.id]: newdata,
                    })
                  }}
                />
              )}
              {['002'].includes(mappedValue[record.id][index]['mappType']) && (
                <>
                  {/* <Select
                    options={[
                      { lalel: 'uid', value: 'uid' },
                      { lalel: 'pid', value: 'pid' },
                    ]}
                    style={{ width: '100px', marginLeft: '5PX' }}
                    onChange={(val) => {
                      const newdata = mappedValue[record.id]
                      newdata[index]['type'] = val
                      setMappedValue({
                        ...mappedValue,
                        [record.id]: newdata,
                      })
                    }}
                  /> */}
                  <TreeSelect
                    style={{ width: '150px' }}
                    defaultExpandAll={true}
                    treeData={treeData}
                    onChange={(value, title, extra) => {
                      const newdata = mappedValue[record.id]
                      newdata[index]['meiju'] =value
                      setMappedValue({
                        ...mappedValue,
                        [record.id]: newdata,
                      })
                    }}
                  />
                  <Input
                    addonBefore="枚举值"
                    className="w200"
                    onChange={(e) => {
                      const newdata = mappedValue[record.id]
                      newdata[index]['meiju'] = e.target.value
                      setMappedValue({
                        ...mappedValue,
                        [record.id]: newdata,
                      })
                    }}
                  />
                  <Input
                    addonBefore="显示值"
                    className="w200"
                    onChange={(e) => {
                      const newdata = mappedValue[record.id]
                      newdata[index]['xianshi'] = e.target.value
                      setMappedValue({
                        ...mappedValue,
                        [record.id]: newdata,
                      })
                    }}
                  />
                  <a
                    className="ml5"
                    onClick={() => {
                      // mappedValue.push({[]})
                      const newdata = mappedValue[record.id]
                      newdata.push({ mappType: '002', id: new Date().getTime() })
                      setMappedValue({
                        ...mappedValue,
                        [record.id]: newdata,
                      })
                    }}>
                    新增
                  </a>
                  <a
                    className="ml5"
                    onClick={() => {
                      const newdata = mappedValue[record.id]
                      if (newdata.length == 1) {
                        message.error('枚举映射至少需一条')
                        return
                      }
                      newdata.splice(index, 1)
                      setMappedValue({
                        ...mappedValue,
                        [record.id]: newdata,
                      })
                    }}>
                    删除
                  </a>
                </>
              )}
            </div>
          )
        })
      },
    },
  ]

  useImperativeHandle(tableRef, () => ({
    checkForm: async () => {
      await tableForm?.validateFields()
    },
    getMapp: () => {
      return mappedValue
    },
  }))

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
    </div>
  )
}

export default Index
