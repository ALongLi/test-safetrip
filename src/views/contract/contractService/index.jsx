import React, { useState, useRef, useCallback, useEffect, act } from 'react'
import ProTable from '@ant-design/pro-table'
import { Alert, Button, message, Modal, Select, TreeSelect } from 'antd'
import { PlusOutlined, ExclamationCircleOutlined } from '@ant-design/icons'
import { statusEnumContract, serviceEnum,serviceEnumNoRisk } from '@/config/eventConfigEnum'
import AbilityStatus from '@/components/AbilityStatus'
import { list, enable, del, getEnum } from '@/services/contract'
import AuthWrapper from '@/components/AuthWrapper'
const { confirm } = Modal

import './index.scss'
import './index.ctc.css'

function TableList(props) {
  const { goto } = props
  const [selectedRowKeys, setSelectedRowKeys] = useState([])
  const [enumData, setEnumData] = useState({})
  const onSelectChange = (selectedRowKeys) => {
    setSelectedRowKeys(selectedRowKeys)
  }

  const actionRef = useRef()

  useEffect(() => {
    const init = async () => {
      const res = await getEnum()
      setEnumData(res.body)
    }
    init()
  }, [])
  const reload = useCallback(() => {
    actionRef.current.reload()
  }, [])

  /**
   * 批量申请上线/下线
   */
  const handleBatchONOFF = (type) => {
    confirm({
      title: type == 'online' ? '确认上线吗?' : '确认下线吗？',
      icon: <ExclamationCircleOutlined />,
      onOk: async () => {
        let res = {}
        if (type == 'online') {
          res = await enable({ contractIds: selectedRowKeys, enable: true })
        } else {
          res = await enable({ contractIds: selectedRowKeys, enable: false })
        }
        Modal.info({
          title: '操作提示',
          content: (
            <div>
              <span className="wsbs wbba">{res.message.replaceAll(',', '\n\r')}</span>
            </div>
          ),
          onOk: () => {
            if (res.code == '0') {
              setSelectedRowKeys([])
              reload()
            } else if (res.code == '1') {
              setSelectedRowKeys([])
              reload()
            }
          },
        })
      },
      onCancel() {
        console.log('Cancel')
      },
    })
  }
  const delRow = async (contractIds) => {
    confirm({
      title: '确认删除吗',
      icon: <ExclamationCircleOutlined />,
      onOk: async () => {
        let res = await del({ contractIds })
        Modal.info({
          title: '操作提示',
          content: (
            <div>
              <span className="wsbs wbba">{res.message.replaceAll(',', '\n\r')}</span>
            </div>
          ),
          onOk: () => {
            if (res.code == '0') {
              setSelectedRowKeys([])
              reload()
            } else if (res.code == '1') {
              setSelectedRowKeys([])
              reload()
            }
          },
        })
      },
      onCancel() {
        console.log('Cancel')
      },
    })
  }

  const initColumns = [
    {
      title: '接入服务名称',
      dataIndex: 'serviceName',
      valueEnum: serviceEnumNoRisk,
      fieldProps: (from, { rowKey, rowIndex }) => {
        return {
          allowClear: true,
        }
      },
    },
    {
      title: '租户编码',
      dataIndex: 'tenantId',
      hideInSearch: true,
    },
    {
      title: '业务名称(接入点)',
      dataIndex: 'serviceCode',
      valueEnum: enumData.servicecode,
      fieldProps: (from, { rowKey, rowIndex }) => {
        return {
          showSearch: true,
          allowClear: true,
        }
      },
    },
    {
      title: '状态',
      dataIndex: 'historyStatus',
      width: 150,
      valueEnum: statusEnumContract,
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
      hideInSearch: true,
    },
    {
      title: '操作',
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
            href={`/contract/contractService/detailsView?serviceName=${record.serviceName}&serviceCode=${record.serviceCode}&ruleVersion=${record.ruleVersion}&type=view`}
            target="_blank"
            rel="noreferrer">
            查看
          </a>,
          // <AuthWrapper auth={[]} key="edit">
          <a
            key="del"
            rel="noreferrer"
            onClick={() => {
              delRow([record.contractId])
            }}>
            删除
          </a>,
          <a
            key="view"
            href={`/contract/contractService/details?serviceName=${record.serviceName}&serviceCode=${record.serviceCode}&ruleVersion=${record.ruleVersion}&type=copy`}
            target="_blank"
            rel="noreferrer">
            复制
          </a>,
          // </AuthWrapper>,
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
          total: result.body.totalCount,
        }
      }}
      actionRef={actionRef}
      columns={initColumns}
      search={{
        defaultCollapsed: false,
        labelWidth: 'auto',
        optionRender: (searchConfig, formProps, dom) => [
          ...dom.reverse(),
          <Button
            icon={<PlusOutlined />}
            key="create"
            type="primary"
            id="btnFeatureAdd"
            onClick={() => {
              window.open(`/contract/contractService/details?type=add`)
            }}>
            新建
          </Button>,
        ],
      }}
      manualRequest={false}
      scroll={{
        x: 1500,
      }}
      rowSelection={{
        selectedRowKeys,
        onChange: onSelectChange,
      }}
      tableAlertRender={false}
      toolBarRender={() => {
        let arr = []
        //if (isCanOption(roles, ['B00000271'])) {
        arr.push(
          ...[
            <Button
              key="show"
              id="btnBatchOnline"
              disabled={selectedRowKeys.length === 0}
              onClick={() => {
                handleBatchONOFF('online')
              }}>
              批量申请上线
            </Button>,
            <Button
              key="out"
              id="btnBatchOffline"
              disabled={selectedRowKeys.length === 0}
              onClick={() => {
                handleBatchONOFF('offline')
              }}>
              批量申请下线
            </Button>,
            <Button
              key="out"
              id="btnBatchOffline"
              disabled={selectedRowKeys.length === 0}
              onClick={() => {
                delRow(selectedRowKeys)
              }}>
              批量删除
            </Button>,
          ]
        )
        //}
        return arr
      }}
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
