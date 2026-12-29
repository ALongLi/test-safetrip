import React, { useState } from 'react'
import { Card, Space, Badge, Modal, message, Tag } from 'antd'
import ProTable from '@ant-design/pro-table'
import AuthWrapper from '@/components/AuthWrapper'
import { queryHistory, enableHistory } from '@/services/InterventionConfig'
import { queryUnifyHistory, enableUnifyHistory } from '@/services/unifyInterventionConfig'

function Index(props) {
  const { goto, query, historyId, isUnify = false } = props
  const { epNo, eventName } = query


  const getEnableService = () => {
    return isUnify ? enableUnifyHistory : enableHistory
  }

  const getQueryService = () => {
    return isUnify ? queryUnifyHistory : queryHistory
  }

  // 处理启用操作
  const handleEnable = async (record) => {
    Modal.confirm({
      title: '确认启用该版本',
      content: `确定要启用历史版本 ${record.historyId} 吗？`,
      width: '500px',
      okText: '确认',
      cancelText: '取消',
      onOk: async () => {
        try {
          const enableService = getEnableService()
          const params = isUnify
            ? { historyId: record.historyId, eventName: record.eventName }
            : { historyId: record.historyId, epNo: record.epNo }

          const { code, message: msg } = await enableService(params)

          if (code === '0') {
            message.success('版本启用成功')
            const url = new URL(window.location.href)
            url.searchParams.delete('historyId') // 删除historyId参数
            window.history.replaceState({}, '', url)
            window.location.reload()
          } else {
            message.error(`启用失败: ${msg}`)
          }
        } catch (error) {
          message.error('启用操作失败，请重试')
          console.error('启用版本失败:', error)
        }
      }
    })
  }

  const columns = [
    {
      title: '版本号',
      render: (_, record) => {
        // 判断是否为当前版本：传入的historyId匹配 或 线上版本
        const isCurrent =
          (historyId && record.historyId === historyId) ||
          (!historyId && record.isOnline)

        return (
          <Space>
            <span>{record.historyId}</span>
            {isCurrent && <Tag color="blue">当前</Tag>}
          </Space>
        )
      }
    },
    {
      title: '类别',
      dataIndex: 'status',
      render: (_, record) => {
        if (record.isOnline) {
          return <Badge status="success" text="线上版本" />
        } else {
          return <Badge status="default" text="历史版本" />
        }
      }
    },
    {
      title: '变更描述',
      dataIndex: 'remark',
    },
    {
      title: '创建人',
      dataIndex: 'createdByName',
    },
    {
      title: '创建时间',
      dataIndex: 'createdTime',
    },
    {
      title: '更新人',
      dataIndex: 'updatedByName',
    },
    {
      title: '更新时间',
      dataIndex: 'updatedTime',
    },
    {
      title: '操作',
      render: (_, record) => {
        return (
          <Space size="middle">
            <AuthWrapper auth={['FP37124']}>
              <a
                onClick={() => {
                  const basePath = isUnify ? 'risk/ua-config/detail' : 'risk/config/detail'
                  const queryParams = isUnify
                    ? `type=view&id=${record.id}&eventName=${record.eventName}&historyId=${record.historyId}`
                    : `type=view&id=${record.id}&epNo=${record.epNo}&historyId=${record.historyId}`
                  goto(`${basePath}?${queryParams}`)
                }}>
                查看
              </a>
            </AuthWrapper>
            <AuthWrapper auth={['FP37123', 'FP37122']}>
              <a
                onClick={() => {
                  const basePath = isUnify ? 'risk/ua-config/detail' : 'risk/config/detail'
                  const queryParams = isUnify
                    ? `type=edit&id=${record.id}&eventName=${record.eventName}&historyId=${record.historyId}`
                    : `type=edit&id=${record.id}&epNo=${record.epNo}&historyId=${record.historyId}`
                  goto(`${basePath}?${queryParams}`)
                }}>
                编辑
              </a>
            </AuthWrapper>
            {!record.isOnline && (
              <AuthWrapper auth={['FP37123', 'FP37122']}>
                <a onClick={() => handleEnable(record)}>
                  启用
                </a>
              </AuthWrapper>
            )}
          </Space>
        )
      },
    },
  ]

  return (
    <Card title="历史版本">
      <ProTable
        rowKey="ruleVersion"
        columns={columns}
        toolbar={false}
        search={false}
        size="large"
        options={{ density: false }}
        request={async (params) => {
          try {
            const pageParams = isUnify
              ? {
                page: (params.current || 1) - 1,
                size: params.pageSize || 10,
                eventName: eventName
              }
              : {
                page: (params.current || 1) - 1,
                size: params.pageSize || 10,
                epNo: epNo
              }

            const queryService = getQueryService()
            const res = await queryService(pageParams)

            if (res.code === '0') {
              return {
                data: res.body?.content || [],
                total: res.body?.totalElements || 0,
                success: true,
              }
            }
            return { data: [], success: false }
          } catch (error) {
            console.error('获取历史版本失败:', error)
            return { data: [], success: false }
          }
        }}
      />
    </Card>
  )
}

export default Index
