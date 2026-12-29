import AuthWrapper from '@/components/AuthWrapper'
import { getAllEpNo } from '@/services/eventPoint'
import { getConfigList } from '@/services/InterventionConfig'
import { getItemCache } from '@/services/sys-dict'
import { translate } from '@/util/shark'
import { PlusOutlined } from '@ant-design/icons'
import { useAsyncEffect, useSetState } from 'ahooks'
import { Button, Space } from 'antd'
import ProTable from '@ant-design/pro-table'
import { useRef, useState } from 'react'
import './index.ctc.css'
import './index.scss'

import { isEnUS } from '@/util'

function Index(props) {
  const { goto } = props
  const actionRef = useRef()
  const formRef = useRef()
  const [epNoList, setEpNoList] = useState([])
  const [enumState, setEnumState] = useSetState({
    epNoList: [],
    categoryList: [],
    mappingTypeList: [],
  })
  console.log('isEnUS', isEnUS)
  const columns = [
    {
      title: translate('common-epNo'),
      dataIndex: 'epNo',
      valueType: 'select',

      fieldProps: {
        options: epNoList,
        showSearch: true,
      },
    },
    // {
    //   title: '接入点名称',
    //   dataIndex: 'epNo',
    //   hideInSearch: true,
    // },
    {
      title: translate('categoryCode'),
      dataIndex: 'defaultCategoryCode',
      valueType: 'select',
      fieldProps: {
        options: enumState.categoryList,
        fieldNames: {
          label: isEnUS ? 'nameEn' : 'nameZh',
          value: 'code',
        },
      },
      hideInSearch: true,
    },
    {
      dataIndex: 'categoryCode',
      title: translate('categoryCode'),

      valueType: 'select',
      hideInTable: true,
      fieldProps: {
        options: enumState.categoryList,
        fieldNames: {
          label: isEnUS ? 'nameEn' : 'nameZh',
          value: 'code',
        },
      },
    },
    {
      title: '干预判断',
      title: translate('interventionExpressionDesc'),

      dataIndex: 'interventionExpressionDesc',
      // render: (text, record) => {
      //   return record?.interventionExpression?.expression
      // },
      hideInSearch: true,
    },
    {
      title: '展示范围',
      dataIndex: 'showScope',
      title: translate('showScope'),
      valueType: 'select',
      valueEnum: {
        1: { text: '干预事件' },
        2: { text: '非干预事件' },
      },
      hideInSearch: true,
    },
    {
      title: '事件描述',
      title: translate('eventDesc'),
      dataIndex: 'eventDescZh',
      ellipsis: true,
      hideInSearch: true,
    },
    {
      title: '处理提示',
      title: translate('handleTip'),
      dataIndex: 'handleTipZh',
      ellipsis: true,
      hideInSearch: true,
    },
    {
      title: '修改时间',
      dataIndex: 'updatedTime',
      title: translate('updatedTime'),

      // valueType: 'date',
      hideInSearch: true,
    },
    {
      title: '修改人',
      title: translate('updatedByName'),

      dataIndex: 'updatedByName',
      hideInSearch: true,
    },
    {
      title: '录入时间',
      title: translate('entryTime'),

      dataIndex: 'createdTime',
      hideInSearch: true,
    },
    // valueType: 'date',

    {
      title: '录入人',
      title: translate('enter'),
      dataIndex: 'createdByName',
      hideInSearch: true,
    },
    {
      title: '操作',
      title: translate('common-option'),
      key: 'option',
      width: 100,
      valueType: 'option',
      fixed: 'right',
      align: 'center',
      render: (_, record) => [
        <AuthWrapper key="look" auth={['FP28538']}>
          <a onClick={() => goto(`/risk/config/detail?type=view&id=${record.id}&epNo=${record.epNo}`)}>
            {translate('common-look')}
          </a>
        </AuthWrapper>,
        <AuthWrapper key="edit" auth={['FP28539']}>
          <a onClick={() => goto(`/risk/config/detail?type=edit&id=${record.id}`)}>
            {translate('common-edit')}
          </a>
        </AuthWrapper>,
      ],
    },
  ]

  useAsyncEffect(async () => {
    const { body, code } = await getAllEpNo()
    if (code == '0') {
      setEpNoList(body.map((item) => ({ label: item.epNo + '-' + item.epName, value: item.epNo })))
    }
  }, [])
  useAsyncEffect(async () => {
    const { body, code } = await getItemCache({ category: 'INTERVENTION_CATEGORY' })
    if (code == '0') {
      setEnumState({
        categoryList: body || [],
      })
    }
  }, [])
  return (
    <div>
      {/* <div className="fs20 mb20">需求列表</div> */}
      <ProTable
        className="customTable"
        headerTitle="配置列表"
        rowKey="id"
        actionRef={actionRef}
        formRef={formRef}
        request={async (params, sorter, filter) => {
          const relParams = {
            ...params,
            page: params.current - 1,
            size: params.pageSize,
          }
          const { body, code } = await getConfigList(relParams)
          return {
            data: body?.content || [],
            total: body?.totalElements || 0,
            success: true,
          }
        }}
        columns={columns}
        toolBarRender={() => [
          <Space>
            <AuthWrapper auth={['FP28539']}>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => goto('/risk/config/detail')}>
                {translate('common-add')}
              </Button>
            </AuthWrapper>
          </Space>,
        ]}
        search={{
          defaultCollapsed: false,
          labelWidth: 120,
          optionRender: (searchConfig, formProps, dom) => [...dom.reverse()],
        }}
        manualRequest={false}
      />
    </div>
  )
}
export default Index
