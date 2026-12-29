import React from 'react'
import AuthWrapper from '@/components/AuthWrapper'
import { PlusOutlined } from '@ant-design/icons'
import { Button, Tag } from 'antd'
import ProTable from '@ant-design/pro-table'
import { useRef, useState, useEffect } from 'react'
import './index.ctc.css'
import { getEventDispatchList } from '@/services/eventDispatch'
import { getAllEnum } from '@/services/eventConfig'

function TableList(props) {
    const { goto } = props
    const actionRef = useRef()
    const formRef = useRef()
    const [eventEnum, setEventEnum] = useState([])

    useEffect(() => {
        // 获取事件名称枚举
        ; (async () => {
            const { body } = await getAllEnum()
            const eventNameEnum = {}
            body?.map(item => {
                eventNameEnum[item] = { text: item }
            })
            setEventEnum(eventNameEnum)
        })()
    }, [])

    const columns = [
        {
            title: '事件名称',
            dataIndex: 'eventName',
            valueEnum: eventEnum,
            fieldProps: {
                showSearch: true,
            },
        },
        {
            title: '启用状态',
            dataIndex: 'isEnable',
            hideInSearch: true,
            render: (_, record) => {
                return record.isEnable ? <Tag color="green">启用</Tag> : <Tag color="red">禁用</Tag>
            }
        },
        {
            title: '创建人',
            dataIndex: 'createUserName',
            hideInSearch: true,
        },
        {
            title: '创建时间',
            dataIndex: 'createDate',
            hideInSearch: true,
        },
        {
            title: '更新人',
            dataIndex: 'updateUserName',
            hideInSearch: true,
        },
        {
            title: '更新时间',
            dataIndex: 'updateDate',
            hideInSearch: true,
        },
        {
            title: '操作',
            dataIndex: 'action',
            render: (_, record) => (
                <>
                    <AuthWrapper auth={['FP41613']} key={`auth-wrapper-view-${record.eventName}`}>
                        <Button
                            type="link"
                            key={`view-${record.eventName}`}
                            onClick={() => {
                                window.open(`/riskin/eventDispatch/detail?type=view&eventName=${record.eventName}&ruleVersion=${record.ruleVersion}`)
                            }}
                        >
                            查看
                        </Button>
                    </AuthWrapper>
                    <AuthWrapper auth={['FP41614']} key={`auth-wrapper-edit-${record.eventName}`}>
                        <Button
                            type="link"
                            key={`edit-${record.eventName}`}
                            onClick={() => {
                                window.open(`/riskin/eventDispatch/detail?type=edit&eventName=${record.eventName}&ruleVersion=${record.ruleVersion}`)
                            }}
                        >
                            编辑
                        </Button>
                    </AuthWrapper>
                </>
            ),
            hideInSearch: true,
        },
    ]

    return (
        <div>
            <ProTable
                className="customTable"
                headerTitle="事件分发策略配置列表"
                rowKey="id"
                actionRef={actionRef}
                formRef={formRef}
                request={async (params) => {
                    const relParams = {
                        ...params,
                        minLevel: params?.risklevel?.[0] || '',
                        maxLevel: params?.risklevel?.[1] || '',
                        startDate: params?.dateRange?.[0],
                        endDate: params?.dateRange?.[1],
                    }
                    const { body } = await getEventDispatchList(relParams)
                    return {
                        data: body.data,
                        total: body.totalCount,
                        success: true,
                    }
                }}
                columns={columns}
                search={{
                    defaultCollapsed: false,
                    labelWidth: 120,
                    optionRender: (searchConfig, formProps, dom) => [
                        ...dom.reverse(),
                        <AuthWrapper auth={['FP41613']} key="auth-wrapper-submit">
                            <Button
                                key="submit"
                                type="primary"
                                onClick={() => {
                                    window.open('/riskin/eventDispatch/detail?type=add')
                                }}
                                icon={<PlusOutlined />}>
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
export default TableList 