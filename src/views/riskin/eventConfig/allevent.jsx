import React, { useEffect, useRef, useState } from 'react'
import ProTable from 'csr!@ant-design/pro-table'
import { Button, Input, message, Modal, Space, Tag, InputNumber, Upload } from 'antd'
const { confirm } = Modal
import {
  ExclamationCircleOutlined,
  PlusOutlined,
  UploadOutlined,
  ExclamationCircleFilled,
} from '@ant-design/icons'
import {
  getEventConfigList,
  deleteConfig,
  getAuthEnum,
  handleEventConfigEnable,
  handleEventConfigGray,
  handleEventConfigBack,
  effectiveReleaseRate,
  eventConfigExport,
  eventConfigImport,
} from '@/services/eventConfig'
import { statusEnumList, tempTypeEnum, serviceEnum } from '@/config/eventConfigEnum'
import AuthWrapper from '@/components/AuthWrapper'
import AbilityStatus from '@/components/AbilityStatus'
import { t } from './locale'
import './index.scss'
import './index.ctc.css'

function TableList({ goto }) {
  const actionRef = useRef()
  const formRef = useRef()
  const [eventEnum, setEventEnum] = useState([])


  const initColumns = [
    {
      title: t('eventConfig.column.eventName'),
      dataIndex: 'eventName',
      valueEnum: eventEnum,
      fieldProps: {
        showSearch: true,
      },
      width:200
    },
    {
      title: t('eventConfig.column.createUser'),
      dataIndex: 'createUser',
      width: 100,
      render: (_, { createUserName }) => <>{createUserName}</>,
      hideInSearch:true
    },
    {
      title: t('eventConfig.column.createDate'),
      dataIndex: 'createDate',
      width: 120,
      hideInSearch: true,
    },
    {
      title: t('eventConfig.column.updateUser'),
      dataIndex: 'updateUser',
      width: 100,
      render: (_, { updateUserName }) => <>{updateUserName}</>,
      hideInSearch:true
    },
    {
      title: t('eventConfig.column.updateDate'),
      dataIndex: 'updateDate',
      width: 100,
      hideInSearch: true,
    },
    {
      title: t('eventConfig.column.desc'),
      dataIndex: 'desc',
      width: 150,
      hideInSearch: true,
    },
    {
      title: t('eventConfig.column.operation'),
      key: 'option',
      width: 100,
      valueType: 'option',
      fixed: 'right',
      align: 'center',
      render: (_, record) => {
        return (
          <a
            key="look"
            onClick={() => {
              window.open(
                `/contract/accessManage/detailsView?eventName=${record.eventName}&ruleVersion=0&type=view&from=0`
              )
            }}>
            {t('eventConfig.action.viewAccessContract')}
          </a>
        )
      },
    },
  ]

  useEffect(() => {
    // 获取事件名称枚举
    ;(async () => {
      const { code, body, message: msg } = await getAuthEnum()
      const eventNameEnum = {}
      body?.map((item) => {
        eventNameEnum[item] = { text: item }
      })
      setEventEnum(eventNameEnum)
    })()
  }, [])



  return (
    <>
      <ProTable
        headerTitle=""
        rowKey="eventName"
        actionRef={actionRef}
        formRef={formRef}
        columns={initColumns}
        request={async (params, sorter, filter) => {
          const sorterKey = Object.keys(sorter)[0]
          const sorterVal = Object.values(sorter)[0]

          const relParams = {
            ...params,
            pageNo: params.current,
            ascendBy: sorterVal === 'ascend' ? sorterKey : '',
            descendBy: sorterVal === 'descend' ? sorterKey : '',
            historyStatus:'ONLINE'

          }
          delete params.current
          const { body, code } = await getEventConfigList(relParams)
          const newBodyMap = {}
          body?.data.map((item) => {
            newBodyMap[item?.eventName] = {
              status: item?.status,
              historyStatus: item?.historyStatus,
              isEnable: item?.isEnable,
            }
          })

          return {
            data: body?.data || [],
            total: body?.totalCount || 0,
            success: true,
          }
        }}
        tableAlertRender={false}
        toolBarRender={null}
        pagination={{
          pageSizeOptions: ['10', '20', '50', '100', '500', '1000'],
        }}
      />

    </>
  )
}

export default TableList
