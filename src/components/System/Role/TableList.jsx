import React, { useState, useRef } from 'react'
import ProTable, { TableDropdown } from 'csr!@ant-design/pro-table'
import { PlusOutlined, ExclamationCircleOutlined } from '@ant-design/icons'
import { Select, Button, message, Modal } from 'antd'
import { queryRoleList, saveRole, findRoleById, deleteRoleById } from '@/services/bench'
import { getEnumMap } from '@/util'
import { connect } from 'react-redux'
import EditRole from '../Modal/EditRole'
function TableList(props) {
  const { goto, demandTypeSelect, callbackMethodSelect, demandFromSelect } = props
  const [createModalVisible, setCreateModalVisible] = useState(false)
  const [demandFormValues, setDemandFormValues] = useState({})
  const actionRef = useRef()
  const formRef = useRef()
  const demandTypeEnum = getEnumMap(demandTypeSelect)
  const callbackMethodEnum = getEnumMap(callbackMethodSelect)
  const demandFromEnum = getEnumMap(demandFromSelect)
  const initColumns = [
    {
      title: '权限组名称',
      dataIndex: 'roleDesc',
      width: 200,
    },
    {
      title: '授予的权限',
      dataIndex: 'authority',
      // width: 120,
      hideInSearch: true,
      ellipsis: true,
    },
    {
      title: '操作',
      key: 'option',
      width: 120,
      valueType: 'option',
      fixed: 'right',
      align: 'center',
      render: (_, record) => [
        <a
          key="edit"
          onClick={() => {
            onEdit(record)
          }}>
          修改
        </a>,
        <a
          key="delete"
          onClick={() => {
            onDelete(record.id)
          }}>
          删除
        </a>,
      ],
    },
  ]
  const onEdit = async (record) => {
    const res = await findRoleById({
      id: record.id,
    })
    if (res.code === 'success') {
      setCreateModalVisible(true)
      setDemandFormValues(res.body)
    }
  }

  const onDelete = (id) => {
    Modal.confirm({
      title: '确认删除吗？',
      icon: <ExclamationCircleOutlined />,
      content: '',
      okText: '确认',
      cancelText: '取消',
      onOk: async () => {
        let res = await deleteRoleById({
          id,
        })
        if (res.code === 'success') {
          message.success('删除成功')
          actionRef.current.reload()
        } else {
          message.error(res.message || '删除失败,请重试!!!')
        }
      },
      // centered: true,
    })
  }
  /**
   * 修改保存
   */
  const onSubmit = async (values) => {
    const res = await saveRole(values)
    if (res.code === 'success') {
      setCreateModalVisible(false)
      actionRef.current.reload()
      message.success('保存成功')
    } else {
      message.error(res.message)
    }
  }
  return (
    <>
      <ProTable
        headerTitle=""
        rowKey="id"
        actionRef={actionRef}
        formRef={formRef}
        request={(params, sorter, filter) => {
          const relParams = {
            ...params,
            pageNo: params.current,
          }
          delete relParams.current
          return queryRoleList(relParams)
        }}
        columns={initColumns}
        search={{
          defaultCollapsed: false,
          labelWidth: 'auto',
          optionRender: (searchConfig, formProps, dom) => [
            ...dom.reverse(),
            <Button
              icon={<PlusOutlined />}
              key="submit"
              type="primary"
              onClick={() => {
                setDemandFormValues({})
                setCreateModalVisible(true)
              }}>
              新增权限组
            </Button>,
          ],
        }}
        manualRequest={false}></ProTable>
      <EditRole
        createModalVisible={createModalVisible}
        demandFormValues={demandFormValues}
        setCreateModalVisible={setCreateModalVisible}
        onSubmit={onSubmit}></EditRole>
    </>
  )
}
function mapStateToProps(state) {
  const {
    enumList: { demandTypeSelect, callbackMethodSelect, demandFromSelect },
  } = state
  return { demandTypeSelect, callbackMethodSelect, demandFromSelect }
}
export default connect(mapStateToProps)(TableList)
