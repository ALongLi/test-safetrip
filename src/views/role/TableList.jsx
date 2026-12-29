import { queryUserList } from '@/services/bench'
import { queryUserGroupList, saveGroupMember } from '@/services/role'
import { ModalForm, ProFormSelect, ProFormText } from '@ant-design/pro-form'

import { Form, message, Tag, Space } from 'antd'
import ProTable from 'csr!@ant-design/pro-table'
import React, { useEffect, useRef, useState } from 'react'
import { connect } from 'react-redux'
function TableList() {
  const [modalForm] = Form.useForm()

  const [formVisibility, setFormVisibility] = useState(false)

  const [userList, setUserList] = useState([])
  const actionRef = useRef()
  const formRef = useRef()
  const initColumns = [
    {
      title: '角色组名称',
      dataIndex: 'groupDesc',
      width: 200,
    },
    {
      title: '角色组成员',
      dataIndex: 'members',
      // width: 120,
      hideInSearch: true,
      ellipsis: true,
      render: (_, row) => {
        return (
          <>
            {Array.isArray(row.members) ? (
              <Space size={[8, 10]} wrap>
                {row.members.map((item) => (
                  <Tag color="blue" key={item.memberAccount}>
                    {item.memberName}
                  </Tag>
                ))}
              </Space>
            ) : (
              _
            )}
          </>
        )
      },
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
        // <Popconfirm
        //   key="delete"
        //   title={`确认删除吗?`}
        //   okText="确定"
        //   cancelText="取消"
        //   onConfirm={() => {
        //     onDelete(record.id)
        //   }}>
        //   <a key="del">删除</a>
        // </Popconfirm>,
        // <a
        //   key="delete"
        //   onClick={() => {
        //     onDelete(record.id)
        //   }}>
        //   删除
        // </a>,
      ],
    },
  ]
  const onEdit = async (record) => {
    modalForm.setFieldsValue({
      ...record,
      members: record.members.map((item) => item.memberAccount + '丨' + item.memberName),
    })
    setFormVisibility(true)
  }

  // const onDelete = async (id) => {
  //   let res = await deleteRoleById({
  //     id,
  //   })
  //   if (res.code === 'success') {
  //     message.success('删除成功')
  //     actionRef.current.reload()
  //   } else {
  //     message.error(res.message || '删除失败,请重试!!!')
  //   }
  // }

  useEffect(() => {
    ;(async () => {
      const { data } = await queryUserList({
        pageNo: 1,
        pageSize: 9999,
      })
      const formatData = data?.map((item) => ({
        label: item.name,
        value: item.account + '丨' + item.name,
      }))
      setUserList(formatData)
    })()
  }, [])
  return (
    <>
      <ProTable
        headerTitle=""
        rowKey="id"
        actionRef={actionRef}
        formRef={formRef}
        pagination={false}
        request={async (params, sorter, filter) => {
          const relParams = {
            ...params,
            pageNo: params.current,
          }
          delete relParams.current
          const res = await queryUserGroupList()
          if (res.code === 'success') {
            return {
              data: res.body || [],
              success: true,
              total: res.body?.length,
            }
          }
          return {
            data: [],
            success: true,
            total: 0,
          }
        }}
        columns={initColumns}
        search={{
          defaultCollapsed: false,
          labelWidth: 'auto',
          optionRender: (searchConfig, formProps, dom) => [
            ...dom.reverse(),
            // <Button
            //   key="add"
            //   type="primary"
            //   icon={<PlusOutlined />}
            //   onClick={() => {
            //     setFormVisibility(true)
            //   }}>
            //   新增角色组
            // </Button>,
          ],
        }}
        manualRequest={false}></ProTable>
      <ModalForm
        title="角色组"
        visible={formVisibility}
        layout="horizontal"
        labelAlign="left"
        autoFocusFirstInput
        form={modalForm}
        modalProps={{
          onCancel: () => setFormVisibility(false),
        }}
        onFinish={async (values) => {
          // await waitTime(2000)
          const params = {
            groupCode: values.groupCode,
            members: values.members.map((item) => ({
              memberAccount: item.split('丨')[0],
              memberName: item.split('丨')[1],
            })),
          }

          const { code } = await saveGroupMember(params)
          if (code == 'success') {
            message.success('提交成功')
            setFormVisibility(false)
            actionRef.current.reload()
          }
          return true
        }}>
        <ProFormText
          name="groupDesc"
          label="角色组名称"
          readonly
          placeholder="请输入角色组名称，保存后不可更改 "
          rules={[{ required: true, message: '不能为空' }]}
        />
        <ProFormText
          name="groupCode"
          label="角色组名称"
          hidden
          placeholder="请输入角色组名称，保存后不可更改 "
          rules={[{ required: true, message: '不能为空' }]}
        />
        <ProFormSelect
          name="members"
          label="角色组成员"
          fieldProps={{
            mode: 'multiple',
            showSearch: true,
            options: userList,
            autoClearSearchValue: true,
          }}
          // request={async () => {
          //   const { data } = await queryUserList({
          //     pageNo: 1,
          //     pageSize: 9999,
          //   })
          //   const formatData = data?.map((item) => ({
          //     label: item.name,
          //     value: item.id,
          //   }))
          //   return formatData
          // }}
          rules={[{ required: true, message: '不能为空' }]}
        />
      </ModalForm>
      ,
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
