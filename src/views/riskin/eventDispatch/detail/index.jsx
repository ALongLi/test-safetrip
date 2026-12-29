import React, { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/router'
import { Form, Input, Switch, Button, Space, message, Divider, Typography, Select } from 'antd'
import AuthWrapper from '@/components/AuthWrapper'
import { EditableProTable } from '@ant-design/pro-table'
import { getEventDispatchDetail, updateEventDispatch } from '@/services/eventDispatch'
import { getAllEnum } from '@/services/eventConfig'


function EventDispatchDetail(props) {
    const { goto } = props
    const router = useRouter()
    const [form] = Form.useForm()
    const [loading, setLoading] = useState(false)
    const [customQueryConditions, setCustomQueryConditions] = useState([])
    const [editableKeys, setEditableKeys] = useState([])
    const [eventEnum, setEventEnum] = useState([])
    const actionRef = useRef()
    const [tableForm] = Form.useForm()

    const { type, eventName, ruleVersion } = router.query
    const isView = type === 'view'
    const isEdit = type === 'edit'
    const isAdd = type === 'add'

    useEffect(() => {
        // 获取事件名称枚举
        ; (async () => {
            const { body } = await getAllEnum()
            setEventEnum(body || [])
        })()
    }, [])

    useEffect(() => {
        if (eventName && (isView || isEdit)) {
            fetchDetail()
        } else if (isAdd) {
            // 新增模式下，确保可编辑状态
            setEditableKeys([])
        }
    }, [eventName, type])

    useEffect(() => {
        // 只在查看模式下清空可编辑行
        if (isView) {
            setEditableKeys([])
        }
    }, [isView])

    const fetchDetail = async () => {
        if (!eventName) return
        try {
            //ruleVersion转换成数字
            const { body, code } = await getEventDispatchDetail({ eventName, ruleVersion: Number(ruleVersion) })
            if (code === '0' && body) {
                const conditions = body.customQueryConditions || []
                console.log('customQueryConditions:', conditions)

                // 确保每个条件项都有id字段
                const processedConditions = conditions.map((item, index) => ({
                    ...item,
                    id: item.id || `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}_${index}`
                }))

                setCustomQueryConditions(processedConditions)
                // 设置可编辑行
                if (!isView) {
                    setEditableKeys(processedConditions.map(item => item.id))
                }
                // 设置表单初始值
                form.setFieldsValue({
                    eventName: body.eventName,
                    isEnable: body.isEnable
                })
            }
        } catch (error) {
            message.error('获取详情失败')
            console.error('获取详情失败:', error)
        }
    }

    const handleSubmit = async (values) => {
        // 调用 EditableProTable 的校验
        try {
            await tableForm?.validateFields()
        } catch (error) {
            console.log("🚀 ~ handleSubmit ~ error:", error)
            message.error('请完善自定义查询条件的所有必填项')
            return
        }

        setLoading(true)
        try {
            const params = {
                eventName: values.eventName,
                isEnable: values.isEnable,
                customQueryConditions
            }
            if (isEdit) {
                params.ruleVersion = Number(ruleVersion)
            } else {
                params.ruleVersion = 0
            }

            const { code, message: msg } = await updateEventDispatch(params)
            if (code === '0') {
                message.success('保存成功')
                goto('/riskin/eventDispatch')
            } else {
                message.error(msg || '保存失败')
            }
        } catch (error) {
            message.error('保存失败')
            console.error('保存失败:', error)
        } finally {
            setLoading(false)
        }
    }

    const getTitle = () => {
        if (isAdd) return '事件分发策略配置-新建'
        if (isView) return '事件分发策略配置-查看'
        if (isEdit) return '事件分发策略配置-编辑'
        return '事件分发策略配置'
    }

    // 数据类型选项
    const dataTypeOptions = [
        { label: '字符型', value: 'string' },
        { label: '浮点型', value: 'number' },
        { label: '整数型', value: 'integer' },
        { label: '布尔型', value: 'boolean' },
    ]

    // 表格列定义
    const columns = [
        {
            title: '名称',
            dataIndex: 'displayName',
            width: 200,
            formItemProps: {
                rules: [
                    {
                        required: true,
                        message: '请输入名称',
                    },
                    {
                        pattern: /^[a-zA-Z][a-zA-Z0-9_]*$/,
                        message: '名称只能包含大小写字母、数字和下划线，且以字母开头',
                    },
                ],
            },
        },
        {
            title: '接入契约Path',
            dataIndex: 'accessContractPath',
            width: 300,
            formItemProps: {
                rules: [
                    {
                        required: true,
                        message: '请输入接入契约Path',
                    },
                    {
                        pattern: /^\S+$/,
                        message: '接入契约Path不能包含空格',
                    },
                ],
            },
        },
        {
            title: '数据类型',
            dataIndex: 'dataType',
            width: 150,
            valueType: 'select',
            fieldProps: {
                options: dataTypeOptions,
            },
            formItemProps: {
                rules: [
                    {
                        required: true,
                        message: '请选择数据类型',
                    },
                ],
            },
        },
        ...(isView ? [] : [{
            title: '操作',
            valueType: 'option',
            width: 100,
            render: () => null,
        }]),
    ]

    return (
        <div className="event-dispatch-detail">
            <Typography.Title level={5} style={{ margin: 0 }}>
                {getTitle()}
            </Typography.Title>
            <Divider />

            <Form
                form={form}
                layout="horizontal"
                labelCol={{ span: 2 }}
                wrapperCol={{ span: 14 }}
                onFinish={handleSubmit}
            >
                <Form.Item
                    label="事件名称"
                    name="eventName"
                    rules={[
                        {
                            required: true,
                            message: '请选择事件名称',
                        },
                    ]}
                >
                    <Select
                        placeholder="请选择事件名称"
                        disabled={!isAdd}
                        showSearch
                        allowClear
                        options={eventEnum.sort().map((item, index) => ({
                            label: item,
                            value: item,
                            key: `${item}_${index}`,
                        }))}
                    />
                </Form.Item>

                <Form.Item label="自定义查询条件" >
                    <EditableProTable
                        actionRef={actionRef}
                        rowKey="id"
                        columns={columns}
                        value={customQueryConditions}
                        onChange={setCustomQueryConditions}
                        recordCreatorProps={isView ? false : {
                            newRecordType: 'dataSource',
                            record: () => ({
                                id: `new_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                            }),
                        }}
                        editable={{
                            type: 'multiple',
                            editableKeys,
                            form: tableForm,
                            actionRender: (row, config, defaultDoms) => {
                                return isView ? [] : [defaultDoms.delete];
                            },
                            onValuesChange: (record, recordList) => {
                                setCustomQueryConditions(recordList);
                            },
                            onChange: setEditableKeys,
                        }}
                        pagination={false}
                        size="small"
                        bordered
                    />
                </Form.Item>
                <Form.Item
                    label="是否启用"
                    name="isEnable"
                    valuePropName="checked"
                >
                    <Switch
                        checkedChildren="启用"
                        unCheckedChildren="禁用"
                        disabled={isView}
                    />
                </Form.Item>

                <div className="fmDetails_footer">
                    <div className="fmDetails_footer_left"></div>
                    <Space size={'large'}>
                        {!isView && (
                            <AuthWrapper auth={['FP41614']}>
                                <Button
                                    type="primary"
                                    htmlType="submit"
                                    loading={loading}
                                >
                                    保存
                                </Button>
                            </AuthWrapper>
                        )}
                        <Button
                            onClick={() => {
                                goto('/riskin/eventDispatch')
                            }}>
                            返回列表页
                        </Button>
                    </Space>
                </div>
            </Form>
        </div>
    )
}

export default EventDispatchDetail 