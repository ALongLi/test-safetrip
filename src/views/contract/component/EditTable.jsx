import React, { useState, useRef, useEffect, useImperativeHandle } from 'react'
import { EditableProTable } from '@ant-design/pro-table'
import { Form, Card, Button, Select, Popover, message, Popconfirm, Modal, Input } from 'antd'
import { PlusOutlined, PlusCircleTwoTone, MinusCircleTwoTone } from '@ant-design/icons'
import { contractList, importServiceContract } from '@/services/accessContract'
import { serviceEnum } from '@/config/eventConfigEnum'
// import { getDetail, queryFieldList, save } from '@/services/business-contract'
const { confirm } = Modal
import { dataType } from './config'
import { generateUUID } from '@/util'
import { cloneDeep } from 'lodash-es'
import './EditTable.ctc.css'

function Index(props) {
  const {
    query: { epNo, type, eventName, ruleVersion },
    contractType,
    tableRef,
    value,
    onChange,
    parentFormRef,
  } = props

  const parentData = parentFormRef?.getFieldsValue() || {} //父级页面数据
  let ids = []
  const recursion = (dataSource, parentLevel) => {
    return dataSource?.map((item) => {
      const level = parentLevel != undefined ? parentLevel + 1 : 0

      if (item?.children?.length > 0) {
        const id = generateUUID()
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
          id: generateUUID(),
          required: item.required ? 'Y' : 'N',
        }
      }
    })
  }

  const [dataSource, setDataSource] = useState([])
  const [editableKeys, setEditableRowKeys] = useState([])
  const [selectedRowKeys, setSelectedRowKeys] = useState([])
  const [expandedRowKeys, setExpandedRowKeys] = useState([])
  const [serviceNameCodes, setServiceNameCodes] = useState({ list: [], val: [] })
  const [isModalOpen, setIsModalOpen] = useState(false)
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
      render: (_, { desc }) => {
        return <span style={{ wordWrap: 'break-word', whiteSpace: 'break-spaces' }}>{desc}</span>
      },
    },
    {
      title: '枚举备注',
      dataIndex: 'remark',
      width: 350,
      formItemProps: () => {
        return {
          rules: [{ required: false, message: '此项为必填项' }],
        }
      },
      render: (_, { remark }) => {
        return <span style={{ wordWrap: 'break-word', whiteSpace: 'break-spaces' }}>{remark}</span>
      },
    },
  ]
  if (parentData.serviceName != 'risk_label') {
    columns.push({
      title: '操作',
      valueType: 'option',
      width: 200,
      align: 'center',
      fixed: 'right',
      render: (text, record, _, action) => {
        let arr = []
        if (type !== 'view') {
          arr = [
            <Button
              key="addChildrenItem"
              type="link"
              disabled={record?.level > 3 || !/List<Map>|Map/.test(record?.dataType)} //类型是list或object的，则可以添加子节点
              onClick={() => {
                onAdd(action, record)
              }}>
              添加子节点
            </Button>,
            <a
              key="editable"
              onClick={() => {
                action?.startEditable?.(record.id)
              }}>
              编辑
            </a>,
          ]
          if (record.isDefault == false || record.isDefault == undefined) {
            //非默认字段可删除
            arr.push(
              <a
                key="delChildrenItem"
                onClick={() => {
                  delRow([record.id])
                }}>
                删除
              </a>
            )
          }
        }
        return arr
      },
    })
  }

  const rowSelection = {
    selectedRowKeys,
    onChange: (newSelectedRowKeys) => {
      setSelectedRowKeys(newSelectedRowKeys)
    },
    getCheckboxProps: (record) => {
      return {
        disabled: record.isDefault, // 将所在行的选择框禁用，默认字段的话
      }
    },
  }

  const delRow = (delIds) => {
    // function filterNested(data, predicate) {
    //   if (!obj.children) return predicate(obj) ? obj : null

    //   const filteredChildren = obj.children
    //     .map((child) => filterNested(child, predicate))
    //     .filter((child) => child !== null)

    //   return filteredChildren.length > 0 || predicate(obj)
    //     ? { ...obj, children: filteredChildren }
    //     : null
    // }

    const filterTreeArray = (data, bList) => {
      return data
        .filter((item) => {
          return !bList.includes(item.id)
        })
        .map((item) => {
          if (item.children) {
            const newchild = filterTreeArray(item.children, bList)
            item.children = newchild.length > 0 ? newchild : null
          }
          return item
        })
    }

    // const loopCheck = function (data) {
    //   return data.filter((item) => {
    //     if (item.children?.length > 0) {
    //       if(delIds.includes(item.id)){
    //         return false
    //       }
    //       return loopCheck(item.children)
    //     }else{
    //       if(delIds.includes(item.id)){
    //         return false
    //       }
    //       else{
    //         return true
    //       }
    //     }
    //   })
    // }
    const newdata = filterTreeArray(dataSource, delIds)
    setDataSource(newdata)
    setSelectedRowKeys([])
    onChange(newdata)
  }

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

  const handleOk = async () => {
    if (serviceNameCodes.val.length == 0) {
      message.error('接入服务不可为空')
      return
    }
    const param = serviceNameCodes.val.map((item) => {
      return {
        serviceName: item.split('-')[0],
        serviceCode: item.split('-')[1],
      }
    })
    const res = await importServiceContract({ serviceNameCodes: param })
    const newData = recursion(res.body || [])
    setDataSource(newData)
    onChange(newData)
    setExpandedRowKeys(ids)
    setIsModalOpen(false)
  }
  const importContract = async () => {
    const res = await contractList({
      eventName,
      eventVersion: ruleVersion,
      pageNo: 1,
      pageSize: 1000,
    })
    if (res.code != '0') {
      return
    }
    const optionlist = res.body.data.map((item) => {
      return {
        label: `${serviceEnum[item.serviceName].text}-${item.serviceEncode}`,
        value: `${item.serviceName}-${item.serviceCode}-${item.serviceEncode}`,
      }
    })
    setServiceNameCodes({
      ...serviceNameCodes,
      list: optionlist,
    })
    setIsModalOpen(true)
  }

  const renderOption = () => {
    if (parentData.serviceName == 'risk_label') {
      return <></>
    }
    if (type != 'view') {
      return (
        <>
          {
            //接入服务才需要导入
            contractType == 'accessManage' && (
              <Button
                type="primary"
                className="mr20"
                onClick={importContract}
                icon={<PlusOutlined />}>
                服务契约导入
              </Button>
            )
          }
          <Button
            type="primary"
            className="mr20"
            onClick={() => {
              const id = `add_0${Date.now()}`
              actionRef.current?.addEditRecord?.(
                {
                  id,
                  level: 0,
                },
                { newRecordType: 'dataSource', position: 'top' }
              )
            }}
            icon={<PlusOutlined />}>
            新增一行
          </Button>
          <Button
            type="primary"
            onClick={() => {
              delRow(selectedRowKeys)
            }}
            icon={<PlusOutlined />}>
            批量删除
          </Button>
        </>
      )
    }
  }
  return (
    <div>
      <div className="df aic ml20 mb20 jcfe">{renderOption()}</div>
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
          actionRender: (row, config, defaultDom) => {
            let arr = [
              <Button
                type="link"
                key="addChildrenItem"
                disabled={row?.level > 3 || !/List<Map>|Map/.test(row?.dataType)}
                onClick={() => {
                  onAdd(actionRef, row)
                }}>
                添加子节点
              </Button>,
              defaultDom.delete,
            ]
            return arr
          },
        }}
        rowSelection={rowSelection}
      />
      <Modal
        title="契约服务导入"
        open={isModalOpen}
        onOk={handleOk}
        onCancel={() => setIsModalOpen(false)}>
        <div className="df aic pb20 pt20">
          <div className="w100">接入服务：</div>
          <Select
            style={{ width: '100%' }}
            options={serviceNameCodes.list}
            mode={'multiple'}
            allowClear
            onChange={(val) => {
              setServiceNameCodes({
                ...serviceNameCodes,
                val,
              })
            }}
          />
        </div>
      </Modal>
    </div>
  )
}

export default Index
