import { saveGroupMember } from '@/services/role'
import {
  deleteItem,
  getCategoryQuery,
  getItemCache,
  getItemQuery,
  saveItem,
} from '@/services/sys-dict'
import { translate } from '@/util/shark'
import { PlusOutlined } from '@ant-design/icons'
import { ModalForm, ProFormDigit, ProFormSelect, ProFormText } from '@ant-design/pro-form'
import { useAsyncEffect } from 'ahooks'
import AuthWrapper from '@/components/AuthWrapper'

import { Button, Form, message, Popconfirm, Space } from 'antd'
import ProTable from 'csr!@ant-design/pro-table'
import { useRef, useState } from 'react'
function TableList() {
  const [modalForm] = Form.useForm()

  const [operType, setOperType] = useState('add')
  const [formVisibility, setFormVisibility] = useState(false)
  const [categoryList, setCategoryList] = useState([])

  const actionRef = useRef()
  const formRef = useRef()
  const initColumns = [
    {
      title: '字典类型',
      dataIndex: 'categoryCode',
      valueType: 'select',
      fieldProps: {
        options: categoryList,
        showSearch: true,
        fieldNames: { label: 'nameZh', value: 'code' },
      },
    },

    {
      title: '字典Key',
      dataIndex: 'code',
      hideInSearch: true,
    },
    {
      title: '字典中文',
      dataIndex: 'nameZh',
      hideInSearch: true,
    },
    {
      title: '字典英文',
      dataIndex: 'nameEn',
      hideInSearch: true,
    },
    {
      title: '排序',
      dataIndex: 'order',
      hideInSearch: true,
    },
    {
      title: '更新人',
      dataIndex: 'updatedByName',
      hideInSearch: true,
    },
    {
      title: '更新时间',
      dataIndex: 'updatedTime',
      hideInSearch: true,
    },
    {
      title: '操作',
      key: 'option',
      width: 100,
      valueType: 'option',
      fixed: 'right',
      align: 'left',
      render: (_, record) => [
        <a
          key="edit"
          onClick={() => {
            onEdit(record)
          }}>
          编辑
        </a>,
        <Popconfirm
          key="delete"
          title={`确认删除吗?`}
          okText="确定"
          cancelText="取消"
          onConfirm={async () => {
            const { code } = await deleteItem(record.categoryCode, record.code)
            if (code == '0') {
              message.success('删除成功')
              actionRef.current.reload()
            }
          }}>
          <a key="del">删除</a>
        </Popconfirm>,
      ],
    },
  ]
  const onEdit = async (record) => {
    setOperType('edit')
    modalForm.setFieldsValue({
      ...record,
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
  useAsyncEffect(async () => {
    const { body, code } = await getCategoryQuery({ size: 999 })
    if (code == '0') {
      //
      setCategoryList(body.content)
    }
  }, [])
  return (
    <>
      <ProTable
        headerTitle=""
        rowKey="id"
        actionRef={actionRef}
        formRef={formRef}
        request={async (params, sorter, filter) => {
          const relParams = {
            ...params,
            page: params.current - 1,
            size: params.pageSize,
          }
          delete relParams.current
          const { body, code } = await getItemQuery(relParams)
          if (code == '0') {
            return {
              data:
                body.content.map((item) => ({
                  ...item,
                  ...item.id,
                })) || [],
              success: true,
              total: body?.totalElements,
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
        toolBarRender={() => [
          <Space key="add">
            <AuthWrapper auth={true}>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => {
                  setOperType('add')
                  setFormVisibility(true)
                }}>
                {translate('common-add')}
              </Button>
            </AuthWrapper>
          </Space>,
        ]}
        manualRequest={false}></ProTable>
      <ModalForm
        title="字典管理"
        open={formVisibility}
        layout="horizontal"
        labelAlign="right"
        autoFocusFirstInput
        form={modalForm}
        modalProps={{
          onCancel: () => {
            modalForm.resetFields()
            setFormVisibility(false)
          },
        }}
        onFinish={async (values) => {
          // await waitTime(2000)
          // const params = {
          //   groupCode: values.groupCode,
          //   members: values.members.map((item) => ({
          //     memberAccount: item.split('丨')[0],
          //     memberName: item.split('丨')[1],
          //   })),
          // }

          const { code } = await saveItem(values)
          if (code == '0') {
            modalForm.resetFields()
            message.success('操作成功')
            setFormVisibility(false)
            actionRef.current.reload()
          }
          return true
        }}>
        <ProFormSelect
          name="categoryCode"
          label="字典类型"
          fieldProps={{
            showSearch: true,
            options: categoryList,
            fieldNames: { label: 'nameZh', value: 'code' },
          }}
          disabled={operType === 'edit'}
          rules={[{ required: true, message: '不能为空' }]}
        />
        <ProFormText
          name="code"
          label="字典Key"
          disabled={operType === 'edit'}
          rules={[{ required: true, message: '不能为空' }]}
        />

        <ProFormText name="nameZh" label="字典中文" />
        <ProFormText name="nameEn" label="字典英文" />
        <ProFormDigit name="order" label="排序" />
      </ModalForm>
      ,
    </>
  )
}

export default TableList
