import React, { useState, useRef, useCallback, useEffect, act } from 'react'
import ProTable from '@ant-design/pro-table'
import { Modal } from 'antd'
import { getAllEnum } from '@/services/eventConfig'
import AbilityStatus from '@/components/AbilityStatus'
import { list, contractList } from '@/services/accessContract'
import {statusEnumList,serviceEnum} from '@/config/eventConfigEnum'

import './index.scss'
import './index.ctc.css'

function TableList(props) {
  const { goto,query } = props
  const [eventEnum, setEventEnum] = useState([])
  const [expandedRowKeys, setExpandedRowKeys] = useState([])
  const [expandedData, setExpandedData] = useState({})
  const [dataSource, setDataSource] = useState([])
  const actionRef = useRef()

  useEffect(() => {
    ;(async () => {
      const { code, body, message: msg } = await getAllEnum()
      const eventNameEnum = {}
      body?.map((item) => {
        eventNameEnum[item] = { text: item }
      })
      setEventEnum(eventNameEnum)
    })()
  }, [])
  const reload = useCallback(() => {
    actionRef.current.reload()
  }, [])

  const initColumns = [
    {
      title: '事件名称',
      dataIndex: 'eventName',
      valueEnum: eventEnum,
      initialValue:query.eventName,
      fieldProps: {
        showSearch: true, // 启用搜索功能
      }, 
    },
    {
      title: '运行状态',
      dataIndex: 'historyStatus',
      valueEnum: statusEnumList,
      width: 120,
      render: (_, record) => {
        return <AbilityStatus record={record} />
      },
    },
    {
      title: '创建时间',
      dataIndex: 'createDate',
      hideInSearch: true,
    },
    {
      title: '创建人',
      dataIndex: 'createUserName',
      hideInSearch: true,
    },
    {
      title: '更新时间',
      dataIndex: 'updateDate',
      hideInSearch: true,
    },
    {
      title: '更新人',
      dataIndex: 'updateUserName',
    },
    {
      title: '操作',
      key: 'option',
      width: 100,
      valueType: 'option',
      fixed: 'right',
      align: 'left',
      render: (_, record) => {
        let arr = []
        arr = [
          <a
            key="view"
            href={`/contract/accessManage/detailsView?eventName=${record.eventName}&ruleVersion=${record.version}&type=view`}
            target="_blank"
            rel="noreferrer">
            查看
          </a>,
        ]
        return arr
      },
    },
  ]
  const expandedRowRender = (_) => {
    return (
      <ProTable
        columns={[
          { title: '接入服务', dataIndex: 'serviceName', key: 'date',valueEnum:serviceEnum },
          { title: '租户编码', dataIndex: 'tenantId'},
          { title: '业务名称(接入点)', dataIndex: 'serviceCode', key: 'name' },
          {
            title: '操作',
            key: 'operation',
            valueType: 'option',
            render: (val, record) => {
              return [
                <a
                  key="view"
                  onClick={() => {
                    goto(
                      `contract/accessManage/contractDetail?serviceContractId=${record.serviceContractId}&eventName=${_.eventName}&serviceName=${record.serviceName}&serviceCode=${record.serviceCode}&type=view`
                    )
                  }}>
                  查看
                </a>
              ]
            },
          },
        ]}
        headerTitle={false}
        search={false}
        options={false}
        dataSource={expandedData[_.eventName]}
        pagination={false}
      />
    )
  }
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
        const newdata = result.body?.data.map((item) => {
          return {
            ...item,
            //children:[]
          }
        })
        // setDataSource(newdata)
        return {
          data: newdata || [],
          total: result.body?.totalCount,
        }
      }}
      expandable={{
        expandedRowRender,
        expandedRowKeys: expandedRowKeys,
        onExpand: (expanded, record) => {
          if (expanded) {
            const getContractList = async () => {
              const res = await contractList({
                pageNo: 1,
                pageSize: 1000,
                eventName: record.eventName,
                eventVersion:record.version
              })
              setExpandedData({
                ...expandedData,
                [record.eventName]: res.body?.data || [],
              })
            }
            getContractList()
            console.log(expandedRowKeys)
            setExpandedRowKeys((prev) => [...prev, record.contractId])
          } else {
            setExpandedRowKeys((prev) =>
              prev.filter((contractId) => contractId !== record.contractId)
            )
          }
        },
      }}
      actionRef={actionRef}
      columns={initColumns}
      search={{
        defaultCollapsed: false,
        labelWidth: 'auto',
        optionRender: (searchConfig, formProps, dom) => [
          ...dom.reverse(),
        ],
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
