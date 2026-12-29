import AuthWrapper from '@/components/AuthWrapper'
import { getAllEnum } from '@/services/eventConfig'
import { getConfigList } from '@/services/unifyInterventionConfig'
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
  const [eventEnum, setEventEnum] = useState([])
  const [enumState, setEnumState] = useSetState({
    categoryList: [],
  })
  console.log('isEnUS', isEnUS)

  useAsyncEffect(async () => {
    const { body, code } = await getAllEnum()
    if (code == '0') {
      const newEvent = body?.map((item) => {
        return {
          label: item,
          value: item,
        }
      })
      setEventEnum(newEvent)
    }
  }, [])
  const columns = [
    {
      title: translate('eventName'),
      dataIndex: 'eventName',
      valueType: 'select',
      fieldProps: {
        options: eventEnum,
        showSearch: true,
      },
    },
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
      title: translate('categoryCode'),
      dataIndex: 'categoryCode',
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
      title: translate('interventionExpressionDesc'),
      dataIndex: 'interventionExpressionDesc',
      hideInSearch: true,
    },
    {
      title: translate('eventDesc'),
      dataIndex: 'eventDescZh',
      ellipsis: true,
      hideInSearch: true,
    },
    {
      title: translate('handleTip'),
      dataIndex: 'handleTipZh',
      ellipsis: true,
      hideInSearch: true,
    },
    {
      title: translate('updatedTime'),
      dataIndex: 'updatedTime',
      hideInSearch: true,
    },
    {
      title: translate('updatedByName'),
      dataIndex: 'updatedByName',
      hideInSearch: true,
    },
    {
      title: translate('entryTime'),
      dataIndex: 'createdTime',
      hideInSearch: true,
    },
    // valueType: 'date',

    {
      title: translate('enter'),
      dataIndex: 'createdByName',
      hideInSearch: true,
    },
    {
      title: translate('common-option'),
      key: 'option',
      width: 100,
      valueType: 'option',
      fixed: 'right',
      align: 'center',
      render: (_, record) => [
        <AuthWrapper key="look" auth={['FP28538']}>
          <a onClick={() => goto(`/risk/ua-config/detail?type=view&id=${record.id}&eventName=${record.eventName}`)}>
            {translate('common-look')}
          </a>
        </AuthWrapper>,
        <AuthWrapper key="edit" auth={['FP28539']}>
          <a onClick={() => goto(`/risk/ua-config/detail?type=edit&id=${record.id}&eventName=${record.eventName}`)}>
            {translate('common-edit')}
          </a>
        </AuthWrapper>,
      ],
    },
  ]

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
          <Space key='gotoDetails'>
            <AuthWrapper auth={['FP28539']}>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => goto('/risk/ua-config/detail')}>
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
