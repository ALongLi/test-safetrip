import { deleteUserById, findUserById, queryUserList, saveUser } from '@/services/bench'
// import { getEnumMap } from '@/util'
import { ExclamationCircleOutlined, PlusOutlined } from '@ant-design/icons'
import { Button, message, Modal } from 'antd'
import ProTable from 'csr!@ant-design/pro-table'
import React, { useRef, useState } from 'react'
import { connect } from 'react-redux'
import EditUser from '../Modal/EditUser'
function TableList() {
  // const { goto, demandTypeSelect, callbackMethodSelect, demandFromSelect } = props
  const [createModalVisible, setCreateModalVisible] = useState(false)
  const [demandFormValues, setDemandFormValues] = useState({})
  const actionRef = useRef()
  const formRef = useRef()
  // const demandTypeEnum = getEnumMap(demandTypeSelect)
  // const callbackMethodEnum = getEnumMap(callbackMethodSelect)
  // const demandFromEnum = getEnumMap(demandFromSelect)
  const initColumns = [
    {
      title: '域账号',
      dataIndex: 'account',
      width: 200,
      // hideInSearch: true,
    },
    {
      title: '用户名',
      dataIndex: 'name',
      width: 200,
      hideInSearch: true,
    },
    {
      title: '所属权限组',
      dataIndex: 'role',
      // width: 120,
      hideInSearch: true,
    },
    {
      title: ' 邮箱',
      dataIndex: 'mailAddress',
      hideInSearch: true,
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
    // setCreateModalVisible(true)
    // setDemandFormValues(record)
    const res = await findUserById({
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
        let res = await deleteUserById({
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
    const res = await saveUser(values)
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
        request={(params) => {
          const relParams = {
            ...params,
            pageNo: params.current,
          }
          delete relParams.current
          return queryUserList(relParams)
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
              新增用户
            </Button>,
          ],
        }}
        manualRequest={false}></ProTable>
      <EditUser
        createModalVisible={createModalVisible}
        demandFormValues={demandFormValues}
        setCreateModalVisible={setCreateModalVisible}
        onSubmit={onSubmit}></EditUser>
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
