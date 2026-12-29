import { EditableProTable } from '@ant-design/pro-table'
import { Form, Input, message, Select, TreeSelect } from 'antd'
import { useEffect, useImperativeHandle, useRef, useState } from 'react'
// import { getDetail, queryFieldList, save } from '@/services/business-contract'
import { enumlists, enummappinglist } from '@/services/accessContract'
import { generateUUID } from '@/util'
import { dataType } from './config'
import './EditTableService.ctc.css'

function Index(props) {
  const {
    query: { type },
    value,
    onChange,
    details,
    tableRef,
  } = props

  let ids = [],
    mappKey = {}
  const recursion = (dataSource, parentLevel) => {
    return dataSource?.map((item) => {
      const level = parentLevel != undefined ? parentLevel + 1 : 0
      const { mappingType, value: mappingValue } = item.mappingConfig || {}
      const id = generateUUID()
      mappKey[id] = { mappingType, value: mappingValue ? JSON.parse(mappingValue) : {} }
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
  const [enumListsData, setEnumLists] = useState({})
  const [expandedRowKeys, setExpandedRowKeys] = useState([])
  //mappedValue数据格式，//枚举映射:{"dfdfd-3333":{mappingType:"",value:{mappValue:"",mapKey:[{"enumValue":"111","showValue":"001"}]}}}，直接映射和常量映射:{"dfdfd-3333":{mappingType:"",value:{mappValue:""}}}
  const [mappedValue, setMappedValue] = useState(mappKey)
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
      const enumMappinglist = await enummappinglist({
        eventName: details.eventName,
        eventVersion: details.eventVersion,
      })
      setEnumLists({
        ...res.body,
        mappList: enumMappinglist.body,
      })
      // if (res.code == '0') {
      //   setEnumLists(res.body)
      // }
    }
    if(details.eventName){
      ininData()
    }
    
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
        //return mappedValue[record.id]?.map((item, index) => {
        return (
          <>
            <div className="df aic">
              <Select
                options={enumListsData.MappingConfigInputTypeEnum || []}
                style={{ width: '100px', marginRight: '5px' }}
                onChange={(val) => {
                  let newdata = mappedValue[record.id] || {}
                  if (val == 'ENUMMAPPING') {
                    newdata = {
                      mappingType: val,
                      value: {
                        mapValue: '',
                        mapKey: [{ enumValue: '', showValue: '', id: new Date().getTime() }],
                      },
                    }
                  } else {
                    newdata = { mappingType: val, value: { mapValue: '' } }
                  }

                  setMappedValue({
                    ...mappedValue,
                    [record.id]: newdata,
                  })
                }}
                allowClear
                value={mappedValue[record.id]?.mappingType}
              />

              {['CONSTANTMAPPING'].includes(mappedValue[record.id]?.['mappingType']) && (
                <Input
                  className="w100"
                  onChange={(e) => {
                    let newdata = mappedValue[record.id]
                    newdata['value'] = { mapValue: e.target.value }
                    setMappedValue({
                      ...mappedValue,
                      [record.id]: newdata,
                    })
                  }}
                  value={mappedValue[record.id]?.value?.mapValue}
                />
              )}
              {['ENUMMAPPING', 'DIRECTMAPPING'].includes(
                mappedValue[record.id]?.['mappingType']
              ) && (
                <>
                  <TreeSelect
                    style={{ width: '150px' }}
                    defaultExpandAll={true}
                    showSearch
                    treeData={enumListsData.mappList}
                    value={mappedValue[record.id]?.value?.mapValue}
                    onChange={(value, title, extra) => {
                      let newdata = mappedValue[record.id]
                      newdata['value'] = { ...newdata['value'], mapValue: value }
                      setMappedValue({
                        ...mappedValue,
                        [record.id]: newdata,
                      })
                    }}
                  />
                </>
              )}
            </div>
            {['ENUMMAPPING'].includes(mappedValue[record.id]?.['mappingType']) &&
              mappedValue[record.id]['value']?.mapKey.map((item, index) => {
                return (
                  <div className="df mt10 mb5 aic" key={item.id}>
                    <Input
                      addonBefore="枚举值"
                      className="w200 mr5"
                      value={item.enumValue}
                      onChange={(e) => {
                        let newdata = mappedValue[record.id]
                        newdata['value'].mapKey[index]['enumValue'] = e.target.value
                        setMappedValue({
                          ...mappedValue,
                          [record.id]: newdata,
                        })
                      }}
                    />
                    <Input
                      addonBefore="显示值"
                      className="w200"
                      value={item.showValue}
                      onChange={(e) => {
                        let newdata = mappedValue[record.id]
                        newdata['value'].mapKey[index]['showValue'] = e.target.value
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
                        let newdata = mappedValue[record.id]
                        newdata['value']?.mapKey.push({
                          enumValue: '',
                          showValue: '',
                          id: new Date().getTime(),
                        })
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
                        let newdata = mappedValue[record.id]
                        const keyCount = newdata['value']?.mapKey
                        if (keyCount.length == 1) {
                          message.error('枚举映射至少需一条')
                          return
                        }
                        keyCount.splice(index, 1)
                        setMappedValue({
                          ...mappedValue,
                          [record.id]: newdata,
                        })
                      }}>
                      删除
                    </a>
                  </div>
                )
              })}
          </>
        )
        // })
      },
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
      render: (_, { desc }) => {
        return <span style={{ wordWrap: 'break-word', whiteSpace: 'break-spaces' }}>{desc}</span>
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
      render: (_, { remark }) => {
        return <span style={{ wordWrap: 'break-word', whiteSpace: 'break-spaces' }}>{remark}</span>
      }
    },
  ]

  useImperativeHandle(tableRef, () => ({
    checkForm: async () => {
      await tableForm?.validateFields()
    },
    getMapp: () => {
      let map = {}
      for (let key in mappedValue) {
        map[key] = {
          mappingType: mappedValue[key].mappingType,
          value: JSON.stringify(mappedValue[key].value),
        }
      }
      return map
    },
    update: (data) => {
      const newData = recursion(data || [])
      setDataSource(newData)
      onChange(newData)
      setExpandedRowKeys(ids)
      setMappedValue(mappKey)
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
