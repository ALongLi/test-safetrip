import React, { useState, useRef, useCallback, useEffect, act } from 'react'
import ProTable from '@ant-design/pro-table'
import { Alert, Button, message, Modal, Select, TreeSelect } from 'antd'
import { PlusOutlined, ExclamationCircleOutlined } from '@ant-design/icons'
import AbilityStatus from '@/components/AbilityStatus'
import { list, getEventPoints } from '@/services/nse-contract'
import { convertListToMap } from '@/util/common'
import { t } from './locale'
const { confirm } = Modal

// import './index.scss'
// import './index.ctc.css'

function TableList(props) {
  const { goto } = props
  const [epNoAll, setEpNoAll] = useState({})
  const actionRef = useRef()
  useEffect(() => {
    const init = async () => {
      const res = await getEventPoints()
      const map = convertListToMap('value', 'label', res.body)
      setEpNoAll({
        list: res.body,
        map,
      })
    }
    init()
  }, [])
  const reload = useCallback(() => {
    actionRef.current.reload()
  }, [])

  const initColumns = [
    {
      title: t('nseContract.column.epNo'),
      dataIndex: 'epNo',
      valueEnum:epNoAll.map,
      fieldProps:{
        showSearch:true
      }
    },
    {
      title: t('nseContract.column.desc'),
      dataIndex: 'desc',
      hideInSearch: true,
    },
    {
      title: t('nseContract.column.createUserName'),
      dataIndex: 'createUserName',
      hideInSearch: true,
    },
    {
      title: t('nseContract.column.createAt'),
      dataIndex: 'createAt',
      hideInSearch: true,
    },
    {
      title: t('nseContract.column.updateUserName'),
      dataIndex: 'updateUserName',
      hideInSearch: true,
    },
    {
      title: t('nseContract.column.updateAt'),
      dataIndex: 'updateAt',
      hideInSearch: true,
    },

    {
      title: t('nseContract.column.operation'),
      key: 'option',
      width: 150,
      valueType: 'option',
      fixed: 'right',
      align: 'left',
      render: (_, record) => {
        let arr = []
        arr = [
          <a
            key="view"
            href={`/contract/nse-contract/detailsView?epNo=${record.epNo}&type=view`}
            target="_blank"
            rel="noreferrer">
            {t('nseContract.action.view')}
          </a>,
        ]
        return arr
      },
    },
  ]
  return (
    <ProTable
      headerTitle=""
      rowKey="contractId"
      request={async (params, sorter) => {
        const sorterKey = Object.keys(sorter)[0]
        const sorterVal = Object.values(sorter)[0]
        const relParams = {
          ...params,
          pageNo: params.current,
        }
        delete relParams.current
        // setUrlState(params)
        const result = await list(relParams)
        return {
          data: result.body?.data || [],
          total: result.body?.totalCount,
        }
      }}
      actionRef={actionRef}
      columns={initColumns}
      search={{
        defaultCollapsed: false,
        labelWidth: 'auto',
        optionRender: (searchConfig, formProps, dom) => [...dom.reverse()],
      }}
      manualRequest={false}
      scroll={{
        x: 1500,
      }}
      tableAlertRender={false}
      toolBarRender={false}
      pagination={{
        pageSizeOptions: ['10', '20', '50', '100', '500', '1000'],
      }}
      options={{
        search: false,
        show: false,
        density: false,
        fullScreen: true,
        setting: true,
        reload: false,
      }}></ProTable>
  )
}

export default TableList
