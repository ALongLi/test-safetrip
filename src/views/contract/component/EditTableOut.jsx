import React, { useState, useRef, useEffect, useImperativeHandle } from 'react'
import { EditableProTable } from '@ant-design/pro-table'
import { Form, Card, Button, Select, Popover, message, Popconfirm, Modal, Input } from 'antd'
import { PlusOutlined, PlusCircleTwoTone, MinusCircleTwoTone } from '@ant-design/icons'
// import { getDetail, queryFieldList, save } from '@/services/business-contract'
import { dataType } from './config'
import { generateUUID } from '@/util'
import { cloneDeep } from 'lodash-es'
import { ReactSortable } from 'react-sortablejs'
import './EditTableOut.ctc.css'
import './EditTableOut.scss'

function Index(props) {
  const {
    query: { epNo, type },
    tableRef,
    value,
    onChange,
  } = props

  let ids = [],
    editKey = []
  const recursion = (dataSource, parentLevel) => {
    return dataSource?.map((item) => {
      const level = parentLevel != undefined ? parentLevel + 1 : 0

      if (item?.children?.length > 0) {
        const id = generateUUID()
        ids.push(id)
        editKey.push(id)
        const newchildren = recursion(item?.children, level)
        return {
          ...item,
          level,
          id,
          required: item.required ? 'Y' : 'N',
          children: newchildren,
          mergeValue: item.mergeValue ? JSON.parse(item.mergeValue) : [],
        }
      } else {
        const id = generateUUID()
        editKey.push(id)
        return {
          ...item,
          level,
          id,
          required: item.required ? 'Y' : 'N',
          mergeValue: item.mergeValue ? JSON.parse(item.mergeValue) : [],
        }
      }
    })
  }

  const [dataSource, setDataSource] = useState([])
  const [editableKeys, setEditableRowKeys] = useState([])
  const [selectedRowKeys, setSelectedRowKeys] = useState([])
  const [expandedRowKeys, setExpandedRowKeys] = useState([])
  const actionRef = useRef()
  const formRef = useRef()
  const [tableForm] = Form.useForm()

  useEffect(() => {
    const newData = recursion(value || [])
    setDataSource(newData)
    setEditableRowKeys(editKey)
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
      title: '字段描述',
      dataIndex: 'desc',
      width: 350,
      formItemProps: () => {
        return {
          rules: [{ required: true, message: '此项为必填项' }],
        }
      },
      editable: false,
      render: (_, { desc }) => {
        return <span style={{ wordWrap: 'break-word', whiteSpace: 'break-spaces' }}>{desc}</span>
      }
    },
    {
      title: '枚举备注',
      dataIndex: 'remark',
      width: 400,
      formItemProps: () => {
        return {
          rules: [{ required: false, message: '此项为必填项' }],
        }
      },
      editable: type == 'view' ? false : true,
      render: (_, { remark }) => {
        return <span style={{ wordWrap: 'break-word', whiteSpace: 'break-spaces' }}>{remark}</span>
      }
    },
    {
      title: '枚举字段',
      dataIndex: 'mergeType',
      valueEnum: {
        PRIORITYMERGE: '优先级合并',
      },
      width: 200,
      formItemProps: () => {
        return {
          rules: [{ required: false, message: '此项为必填项' }],
        }
      },
      editable: type == 'view' ? false : true
    },
    {
      title: '枚举值',
      dataIndex: 'mergeValue',
      width: 300,
      renderFormItem: (_, rows, index) => {
        const mergeValue = _.entry.mergeValue || []
        // const mergeValue = [{ enumValue: '500' }, { enumValue: '800' }]

        const view = mergeValue.map((item, mergeIndex) => {
          return (
            <div key={item.id} className="df mb5 aic">
              <Input
                value={item.enumValue}
                style={{ width: '200px', height: '30px' }}
                onChange={(e) => {
                  const newdata = cloneDeep(dataSource)
                  newdata[_.index]['mergeValue'][mergeIndex] = {
                    enumValue: e.target.value,
                    id: item.id,
                  }
                  setDataSource(newdata)
                  onChange(newdata)
                }}
              />
              {type != 'view' && (
                <a
                  className="cff0000 ml5"
                  onClick={() => {
                    const newdata = cloneDeep(dataSource)
                    newdata[_.index]['mergeValue'].splice(mergeIndex, 1)
                    setDataSource(newdata)
                    onChange(newdata)
                  }}>
                  删除
                </a>
              )}
            </div>
          )
        })
        return (
          <>
            <ReactSortable
              disabled={type == 'view' ? true : false}
              list={dataSource[_.index]['mergeValue']}
              setList={(newList) => {
                const newdata = cloneDeep(dataSource)
                newdata[_.index]['mergeValue'] = newList
                setDataSource(newdata)
                onChange(newdata)
              }}>
              {view}
            </ReactSortable>
            {type != 'view' && (
              <a
                onClick={() => {
                  console.log('row--', rows)
                  if (!rows.record.mergeType) {
                    message.error('请先选择枚举字段')
                    return
                  }
                  const newdata = cloneDeep(dataSource)
                  newdata[_.index]['mergeValue'].push({ enumValue: '', id: generateUUID() })
                  setDataSource(newdata)
                  onChange(newdata)
                }}>
                新增
              </a>
            )}
          </>
        )
      },
    },
  ]

  useImperativeHandle(tableRef, () => ({
    checkForm: async () => {
      await tableForm?.validateFields()
    },
    update: (data) => {
      const newData = recursion(data || [])
      setDataSource(newData)
      onChange(newData)
      setExpandedRowKeys(ids)
    },
  }))

  return (
    <div>
      <EditableProTable
        className="enum-edit-table"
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
