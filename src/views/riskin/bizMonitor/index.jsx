import React, { useEffect, useRef, useState } from 'react'
import { PlusOutlined } from '@ant-design/icons'
import { Button, Modal, Space, Tag, message } from 'antd'
import ProTable from '@ant-design/pro-table'
import {
  getBizMonitorList,
  deleteBizMonitor,
  enableBizMonitor,
  disableBizMonitor,
} from '@/services/monitor'
import { getAllEnum } from '@/services/eventConfig'
import AuthWrapper from '@/components/AuthWrapper'

/** 业务监控状态（对应接口 enabled） */
export const bizMonitorEnabledEnum = {
  true: { text: '已启用', status: 'Success' },
  false: { text: '已禁用', status: 'Error' },
}

function BizMonitorList({ goto }) {
  const actionRef = useRef()
  const formRef = useRef()
  const [eventEnum, setEventEnum] = useState({})
  const [selectedRowKeys, setSelectedRowKeys] = useState([])

  useEffect(() => {
    ;(async () => {
      const { body } = await getAllEnum()
      const map = {}
      body?.forEach((item) => {
        map[item] = { text: item }
      })
      setEventEnum(map)
    })()
  }, [])

  const getSelectedIds = () => selectedRowKeys

  const ensureSelected = () => {
    if (!selectedRowKeys.length) {
      message.warning('请先选择数据')
      return false
    }
    return true
  }

  const handleBatchEnable = () => {
    if (!ensureSelected()) return
    Modal.confirm({
      title: '确认批量启用？',
      onOk: async () => {
        const { code } = await enableBizMonitor({ ids: getSelectedIds() })
        if (code == '0') {
          message.success('批量启用成功')
          setSelectedRowKeys([])
          actionRef.current?.reload()
        }
      },
    })
  }

  const handleBatchDisable = () => {
    if (!ensureSelected()) return
    Modal.confirm({
      title: '确认批量禁用？',
      onOk: async () => {
        const { code } = await disableBizMonitor({ ids: getSelectedIds() })
        if (code == '0') {
          message.success('批量禁用成功')
          setSelectedRowKeys([])
          actionRef.current?.reload()
        }
      },
    })
  }

  const handleBatchDelete = () => {
    if (!ensureSelected()) return
    Modal.confirm({
      title: '确认批量删除？',
      content: '删除后不可恢复，请谨慎操作',
      onOk: async () => {
        const { code } = await deleteBizMonitor({ ids: getSelectedIds() })
        if (code == '0') {
          message.success('批量删除成功')
          setSelectedRowKeys([])
          actionRef.current?.reload()
        }
      },
    })
  }

  const handleDelete = (record) => {
    Modal.confirm({
      title: '确认删除该业务监控？',
      content: '删除后不可恢复，请谨慎操作',
      onOk: async () => {
        const { code } = await deleteBizMonitor({ ids: [record.id] })
        if (code == '0') {
          message.success('删除成功')
          actionRef.current?.reload()
        }
      },
    })
  }

  const openDetail = (type, record = {}) => {
    const query = [`type=${type}`]
    if (record.id) query.push(`id=${record.id}`)
    if (record.sceneCode) query.push(`sceneCode=${encodeURIComponent(record.sceneCode)}`)
    window.open(`/riskin/bizMonitor/detail?${query.join('&')}`)
  }

  const openChart = (record) => {
    const id = record.id || ''
    const sceneCode = record.sceneCode || ''
    window.open(
      `/riskin/eventConfig/monitor?eventName=${encodeURIComponent(sceneCode)}&id=${id}`
    )
  }

  const columns = [
    {
      title: '事件名称',
      dataIndex: 'sceneCode',
      valueEnum: eventEnum,
      fieldProps: {
        showSearch: true,
        allowClear: true,
      },
      ellipsis: true,
    },
    {
      title: '名称',
      dataIndex: 'name',
      ellipsis: true,
    },
    {
      title: '描述',
      dataIndex: 'desc',
      ellipsis: true,
    },
    {
      title: '状态',
      dataIndex: 'enabled',
      valueType: 'select',
      valueEnum: bizMonitorEnabledEnum,
      width: 90,
      render: (_, record) =>
        record.enabled ? (
          <Tag color="green">已启用</Tag>
        ) : (
          <Tag color="volcano">已禁用</Tag>
        ),
    },
    {
      title: '创建人',
      dataIndex: 'createUserName',
      hideInSearch: true,
      width: 130,
    },
    {
      title: '创建时间',
      dataIndex: 'createAt',
      hideInSearch: true,
      width: 180,
      render: (_, record) => record.createAt || record.createdAt || '-',
    },
    {
      title: '更新人',
      dataIndex: 'updateUserName',
      hideInSearch: true,
      width: 130,
    },
    {
      title: '更新时间',
      dataIndex: 'updateAt',
      hideInSearch: true,
      width: 180,
      render: (_, record) => record.updateAt || record.updatedAt || '-',
    },
    {
      title: '操作',
      dataIndex: 'action',
      valueType: 'option',
      hideInSearch: true,
      width: 260,
      fixed: 'right',
      render: (_, record) => (
        <Space size={0} wrap={false}>
          <AuthWrapper auth={['FP37124']}>
            <Button type="link" key="chart" onClick={() => openChart(record)}>
              图表
            </Button>
          </AuthWrapper>
          <AuthWrapper auth={['FP37122', 'FP37123']}>
            <Button type="link" key="copy" onClick={() => openDetail('copy', record)}>
              拷贝
            </Button>
          </AuthWrapper>
          <AuthWrapper auth={['FP37122', 'FP37123']}>
            <Button type="link" key="edit" onClick={() => openDetail('edit', record)}>
              修改
            </Button>
          </AuthWrapper>
          <AuthWrapper auth={['FP37122', 'FP37123']}>
            <Button type="link" danger key="delete" onClick={() => handleDelete(record)}>
              删除
            </Button>
          </AuthWrapper>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <ProTable
        className="customTable"
        headerTitle="业务监控列表"
        rowKey="id"
        actionRef={actionRef}
        formRef={formRef}
        columns={columns}
        scroll={{ x: 1400 }}
        rowSelection={{
          selectedRowKeys,
          onChange: (keys) => setSelectedRowKeys(keys),
        }}
        tableAlertRender={false}
        request={async (params) => {
          const { current, pageSize, sceneCode, name, desc, enabled } = params
          const { body, code } = await getBizMonitorList({
            pageNo: current,
            pageSize,
            sceneCode,
            name,
            desc,
            enabled,
          })
          if (code != '0') {
            return { data: [], total: 0, success: false }
          }
          return {
            data: body?.data || [],
            total: body?.totalCount ?? 0,
            success: true,
          }
        }}
        toolBarRender={() => [
          <AuthWrapper auth={['FP37122', 'FP37123']} key="batchEnable">
            <Button onClick={handleBatchEnable}>批量启用</Button>
          </AuthWrapper>,
          <AuthWrapper auth={['FP37122', 'FP37123']} key="batchDisable">
            <Button onClick={handleBatchDisable}>批量禁用</Button>
          </AuthWrapper>,
          <AuthWrapper auth={['FP37122', 'FP37123']} key="batchDelete">
            <Button danger onClick={handleBatchDelete}>
              批量删除
            </Button>
          </AuthWrapper>,
        ]}
        search={{
          defaultCollapsed: false,
          labelWidth: 100,
          optionRender: (searchConfig, formProps, dom) => [
            ...dom.reverse(),
            <AuthWrapper auth={['FP37122', 'FP37123']} key="create">
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => openDetail('add')}>
                新建
              </Button>
            </AuthWrapper>,
          ],
        }}
        manualRequest={false}
      />
    </div>
  )
}

export default BizMonitorList
