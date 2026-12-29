import { getActionLogModules, getActionLogTypes, getLogList } from '@/services/sys-dict'
import { useAsyncEffect } from 'ahooks'

import { Form } from 'antd'
import ProTable from 'csr!@ant-design/pro-table'
import { useRef, useState } from 'react'
function TableList() {
  const [modalForm] = Form.useForm()

  const actionTypesRef = useRef([])
  const [moduleList, setModuleList] = useState([])
  const [typeList, setTypeList] = useState([])

  const actionRef = useRef()
  const formRef = useRef()
  const initColumns = [
    {
      title: '模块',
      dataIndex: 'module',
      valueType: 'select',
      fieldProps: {
        options: moduleList,
        showSearch: true,
        fieldNames: { label: 'desc', value: 'code' },
        onChange: (value, { sub }) => {
          if (value) {
            setTypeList(sub)
            formRef.current?.setFieldsValue({ actionType: undefined })
          } else {
            setTypeList(actionTypesRef.current)
          }
        },
      },
    },

    {
      title: '操作分类',
      dataIndex: 'actionType',
      valueType: 'select',
      hideInTable: true,
      fieldProps: {
        options: typeList,
        showSearch: true,
        fieldNames: { label: 'desc', value: 'code' },
      },
    },
    {
      title: '操作分类',
      dataIndex: 'actionType',
      valueType: 'select',
      hideInSearch: true,
      fieldProps: {
        options: actionTypesRef.current,
        showSearch: true,
        fieldNames: { label: 'desc', value: 'code' },
      },
    },

    {
      title: '操作描述',
      dataIndex: 'actionDetail',
      //valueType: 'jsonCode',
      hideInSearch: true,
      width:500,
      render:(_,record)=>{
        return <div>{_}</div>
      }
      // render: ({ request }, entity) => {
      //   return JSON.stringify(request, null, 2)
      // },
    },
    {
      title: '操作人',
      dataIndex: 'operatorName',
      hideInSearch: true,
    },
    {
      title: '操作部门',
      dataIndex: 'operatorDept',
      hideInSearch: true,
    },
    {
      title: '操作时间',
      dataIndex: 'operateTime',

      hideInSearch: true,
    },
    {
      title: '操作时间',
      dataIndex: 'dateRange',
      valueType: 'dateTimeRange',
      hideInTable: true,
    },
  ]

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
    const { body, code } = await getActionLogModules()
    if (code == '0') {
      setModuleList(body)
    }
  }, [])
  useAsyncEffect(async () => {
    const { body, code } = await getActionLogTypes()
    if (code == '0') {
      actionTypesRef.current = body
      setTypeList(body)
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
            operateTimeGe: params?.dateRange?.[0],
            operateTimeLe: params?.dateRange?.[1],
          }
          delete relParams.current
          const { body, code } = await getLogList(relParams)
          if (code == '0') {
            return {
              data:
                body.content.map((item) => {
                  return {
                    ...item,
                    actionDetail: JSON.stringify(item.actionDetail, null, 2),
                  }
                }) || [],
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
        manualRequest={false}></ProTable>
    </>
  )
}

export default TableList
