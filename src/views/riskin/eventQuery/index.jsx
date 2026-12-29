import React, { useEffect, useRef, useState } from 'react'
import ProTable from 'csr!@ant-design/pro-table'
import { message, Pagination, Space, Select, Input, Button, Tag } from 'antd'
import { queryList, getEnabledDispatchStrategies } from '@/services/eventQuery'
import { getAuthEnum } from '@/services/eventConfig'
import DecisionScore from '@/components/DecisionScore'
import moment from 'moment'
import './index.scss'

export const regionList = [
    { label: 'CTRIP', value: 'CTRIP' },
    { label: 'TRIP', value: 'TRIP' }
]
const quickOptions = [
    {
        key: '24h',
        label: '24小时',
        getRange: () => [
            moment().subtract(24, 'hours'),
            moment()
        ]
    },
    {
        key: '7d',
        label: '7天',
        getRange: () => [
            moment().subtract(7, 'days').startOf('day'),
            moment().endOf('day')
        ]
    },
    {
        key: '30d',
        label: '30天',
        getRange: () => [
            moment().subtract(30, 'days').startOf('day'),
            moment().endOf('day')
        ]
    },
    {
        key: '90d',
        label: '90天',
        getRange: () => [
            moment().subtract(90, 'days').startOf('day'),
            moment().endOf('day')
        ]
    },
    {
        key: 'today',
        label: '今天',
        getRange: () => [
            moment().subtract(0, 'days').startOf('day'),
            moment().endOf('day')
        ]
    },
    {
        key: 'yesterday',
        label: '昨天',
        getRange: () => [
            moment().subtract(1, 'days').startOf('day'),
            moment().subtract(1, 'days').endOf('day')
        ]
    },
    {
        key: 'currentMonth',
        label: '本月',
        getRange: () => [
            moment().startOf('month'),
            moment().endOf('month')
        ]
    },
    {
        key: 'lastMonth',
        label: '上月',
        getRange: () => [
            moment().subtract(1, 'months').startOf('month'),
            moment().subtract(1, 'months').endOf('month')
        ]
    }
]

// 操作符映射
const OPERATOR_MAP = {
    // 所有数据类型都支持的操作符
    ALL_DATA_TYPES: [
        { label: '等于', value: 'eq', paramCount: 1 },
        { label: '不等于', value: 'ne', paramCount: 1 },
        { label: '为空', value: 'empty', paramCount: 0 },
        { label: '不为空', value: 'notEmpty', paramCount: 0 },
    ],
    NUMBER_AND_STRING_DATA_TYPES: [
        { label: '在...内', value: 'in', paramCount: 1 },
        { label: '不在...内', value: 'nin', paramCount: 1 },
    ],
    // 数字类型支持的操作符
    NUMBER_DATA_TYPES: [
        { label: '大于', value: 'gt', paramCount: 1 },
        { label: '大于等于', value: 'gte', paramCount: 1 },
        { label: '小于', value: 'lt', paramCount: 1 },
        { label: '小于等于', value: 'lte', paramCount: 1 },
        { label: '在...之间', value: 'between', paramCount: 1 },
        { label: '不在...之间', value: 'notBetween', paramCount: 1 },

    ],
    // 字符串类型支持的操作符
    STRING_DATA_TYPES: [
        { label: '包含', value: 'contains', paramCount: 1 },
        { label: '包含元素', value: 'containsElement', paramCount: 1 },
        { label: '不包含', value: 'notContains', paramCount: 1 },
        { label: '以...开头', value: 'startWith', paramCount: 1 },
        { label: '不以...开头', value: 'notStartWith', paramCount: 1 },
        { label: '以...结尾', value: 'endWith', paramCount: 1 },
        { label: '不以...结尾', value: 'notEndWith', paramCount: 1 },
        { label: '正则匹配', value: 'matchRegex', paramCount: 1 },
    ],
}

// 根据数据类型获取操作符选项
const getOperatorsByDataType = (dataType) => {
    const operators = [...OPERATOR_MAP.ALL_DATA_TYPES]

    if (['integer', 'number'].includes(dataType)) {
        operators.push(...OPERATOR_MAP.NUMBER_DATA_TYPES, ...OPERATOR_MAP.NUMBER_AND_STRING_DATA_TYPES)
    }

    if (['string'].includes(dataType)) {
        operators.push(...OPERATOR_MAP.STRING_DATA_TYPES, ...OPERATOR_MAP.NUMBER_AND_STRING_DATA_TYPES)
    }

    return operators
}

// 判断是否为数字类型
const isNumberType = (dataType) => {
    return ['integer', 'number'].includes(dataType)
}

// 判断是否为范围操作符
const isRangeOperator = (operator) => {
    return ['between', 'notBetween'].includes(operator)
}

const itemRender = (_, type, originalElement) => {
    if (type === 'prev') {
        return <a>上一页</a>;
    }
    if (type === 'next') {
        return <a>下一页</a>;
    }
    return originalElement;
};

function TableList() {
    const actionRef = useRef()
    const formRef = useRef()
    const startTime = moment().startOf('day').format('YYYY-MM-DD HH:mm:ss') // 当天0点的时间格式
    const endTime = moment().endOf('day').format('YYYY-MM-DD HH:mm:ss') //当天24点的时间格式
    const [eventEnum, setEventEnum] = useState([])
    const [customConditionOptions, setCustomConditionOptions] = useState([])
    const [selectedCustomConditions, setSelectedCustomConditions] = useState([]) // 选中的自定义条件
    const [currentEventName, setCurrentEventName] = useState('') // 当前选择的事件名称
    const [total, setTotal] = useState(20);
    const [pageNo, setpageNo] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [timePreRangeOpt, setTimimePreRangeOpt] = useState('today')
    const [pickerOpen, setPickerOpen] = useState(false)

    const handlePageChange = (page, pageSize) => {
        setpageNo(page)
        setPageSize(pageSize)
        setTotal((page + 1) * pageSize);
    }

    // 处理事件名称变化，获取自定义条件选项
    const handleEventNameChange = async (eventName) => {
        setCurrentEventName(eventName)

        if (eventName) {
            try {
                const res = await getEnabledDispatchStrategies({ eventName })
                if (res?.code === '0') {
                    // 根据实际接口返回格式调整
                    const options = res.body || []
                    setCustomConditionOptions(options)

                    // 从localStorage恢复该事件名称对应的自定义条件
                    const savedConditions = localStorage.getItem(`eventQuery_customConditions_${eventName}`)
                    if (savedConditions) {
                        const parsedConditions = JSON.parse(savedConditions)
                        // 过滤出仍然有效的条件（字段路径在当前选项中存在）
                        const validConditions = parsedConditions.filter(condition =>
                            options.some(option => option.accessContractPath === condition.fieldPath)
                        ).map(condition => {
                            // 确保所有条件都有 rangeStart 和 rangeEnd 字段
                            return {
                                ...condition,
                                rangeStart: condition.rangeStart || '',
                                rangeEnd: condition.rangeEnd || ''
                            }
                        })
                        setSelectedCustomConditions(validConditions)
                        // 如果过滤后的条件与保存的不一致，更新localStorage
                        if (validConditions.length !== parsedConditions.length) {
                            localStorage.setItem(`eventQuery_customConditions_${eventName}`, JSON.stringify(validConditions))
                        }
                    } else {
                        setSelectedCustomConditions([])
                    }
                } else {
                    message.error(res?.message || '获取自定义条件选项失败')
                    setCustomConditionOptions([])
                    setSelectedCustomConditions([])
                }
            } catch (error) {
                console.error('获取自定义条件选项失败:', error)
                message.error('获取自定义条件选项失败')
                setCustomConditionOptions([])
                setSelectedCustomConditions([])
            }
        } else {
            setCustomConditionOptions([])
            setSelectedCustomConditions([])
        }
    }

    // 处理自定义条件选择
    const handleCustomConditionSelect = (values) => {
        if (!currentEventName) return // 如果没有选择事件名称，不处理

        if (!values || values.length === 0) {
            setSelectedCustomConditions([])
            // 保存到localStorage
            localStorage.setItem(`eventQuery_customConditions_${currentEventName}`, JSON.stringify([]))
            return
        }
        // 获取当前选中的字段路径
        const currentFieldPaths = selectedCustomConditions.map(item => item.fieldPath)
        // 找出被取消选择的字段
        const removedFieldPaths = currentFieldPaths.filter(fieldPath => !values.includes(fieldPath))
        // 找出新选择的字段
        const newFieldPaths = values.filter(value => !currentFieldPaths.includes(value))
        // 移除被取消选择的字段
        let updatedConditions = selectedCustomConditions.filter(item => !removedFieldPaths.includes(item.fieldPath))
        // 为每个新选择的字段创建条件对象
        const newConditions = newFieldPaths.map(fieldPath => {
            const selectedCondition = customConditionOptions.find(item => item.accessContractPath === fieldPath)
            if (selectedCondition) {
                return {
                    id: Date.now() + Math.random(), // 确保ID唯一
                    fieldPath: selectedCondition.accessContractPath,
                    displayName: selectedCondition.displayName,
                    dataType: selectedCondition.dataType,
                    operator: 'eq', // 默认选择等于操作符
                    value: '',
                    rangeStart: '', // 范围开始值
                    rangeEnd: ''    // 范围结束值
                }
            }
            return null
        }).filter(Boolean)
        const newSelectedConditions = [...updatedConditions, ...newConditions]
        setSelectedCustomConditions(newSelectedConditions)
        // 保存到localStorage
        localStorage.setItem(`eventQuery_customConditions_${currentEventName}`, JSON.stringify(newSelectedConditions))
    }

    // 处理自定义条件删除
    const handleCustomConditionRemove = (id) => {
        if (!currentEventName) return // 如果没有选择事件名称，不处理

        const updatedConditions = selectedCustomConditions.filter(item => item.id !== id)
        setSelectedCustomConditions(updatedConditions)
        // 保存到localStorage
        localStorage.setItem(`eventQuery_customConditions_${currentEventName}`, JSON.stringify(updatedConditions))
    }

    // 处理自定义条件值变化
    const handleCustomConditionChange = (id, field, value) => {
        if (!currentEventName) return // 如果没有选择事件名称，不处理

        const updatedConditions = selectedCustomConditions.map(item => {
            if (item.id === id) {
                // 如果改变的是操作符
                if (field === 'operator') {
                    const selectedOperator = getOperatorsByDataType(item.dataType).find(op => op.value === value)
                    if (selectedOperator?.paramCount === 0) {
                        // 如果新操作符不需要值，清空所有值字段
                        return { ...item, [field]: value, value: '', rangeStart: '', rangeEnd: '' }
                    } else if (isRangeOperator(value)) {
                        // 如果是范围操作符，清空普通值字段
                        return { ...item, [field]: value, value: '', rangeStart: '', rangeEnd: '' }
                    } else {
                        // 如果是普通操作符，清空范围值字段
                        return { ...item, [field]: value, value: '', rangeStart: '', rangeEnd: '' }
                    }
                }

                // 如果是数字类型且改变的是值，进行数字验证
                if ((field === 'value' || field === 'rangeStart' || field === 'rangeEnd') && isNumberType(item.dataType) && value !== '') {
                    // 检查是否为 NUMBER_AND_STRING_DATA_TYPES 类型，如果是则不进行数字校验
                    const isNumberAndStringType = OPERATOR_MAP.NUMBER_AND_STRING_DATA_TYPES.some(op => op.value === item.operator)
                    if (isNumberAndStringType) {
                        return { ...item, [field]: value }
                    }

                    // 允许空值、单个负号、单个小数点
                    if (value === '-' || value === '.') {
                        return { ...item, [field]: value }
                    }
                    // 验证是否为有效数字
                    const numValue = parseFloat(value)
                    if (isNaN(numValue)) {
                        return item // 如果不是有效数字，不更新
                    }
                }

                return { ...item, [field]: value }
            }
            return item
        })
        setSelectedCustomConditions(updatedConditions)
        // 保存到localStorage
        localStorage.setItem(`eventQuery_customConditions_${currentEventName}`, JSON.stringify(updatedConditions))
    }



    useEffect(() => {
        // 获取事件名称枚举
        ; (async () => {
            const { body } = await getAuthEnum()
            const eventNameEnum = {}
            body?.map(item => {
                eventNameEnum[item] = { text: item }
            })
            setEventEnum(eventNameEnum)
        })()
    }, [])

    // 根据选中的自定义条件动态生成表格列
    const generateDynamicColumns = () => {

        return selectedCustomConditions.map(condition => {
            return {
                title: condition.displayName,
                dataIndex: ['properties', condition.displayName],
                key: condition.displayName,
                hideInSearch: true
            }
        })
    }

    const columns = [
        {
            title: '事件名称',
            dataIndex: 'eventName',
            valueEnum: eventEnum,
            hideInTable: true,
            fieldProps: {
                showSearch: true,
                onChange: (value) => {
                    handleEventNameChange(value)
                },
            },
            formItemProps: {
                rules: [
                    {
                        required: true,
                        message: '事件名称为必选',
                    },
                ],
            },
        },
        {
            title: '请求区域',
            dataIndex: 'region',
            valueType: 'select',
            hideInTable: true,
            initialValue: localStorage.getItem('region') || 'CTRIP',
            fieldProps: {
                options: regionList,
                allowClear: false,
                onChange: async (value) => {
                    localStorage.setItem('region', value || '')
                },
            },
        },
        {
            title: '总决策分',
            dataIndex: 'risklevel',
            renderFormItem: () => {
                return <DecisionScore key="总决策分" />
            },
            hideInTable: true
        },
        {
            title: '总决策分',
            dataIndex: 'finalRiskLevel',
            hideInSearch: true
        },
        {
            title: 'requestId',
            dataIndex: 'requestId',
            hideInTable: true
        },
        {
            title: 'requestId',
            dataIndex: 'eventId',
            hideInSearch: true
        },
        {
            title: '时间',
            dataIndex: 'dateRange',
            valueType: 'dateTimeRange',
            //initialValue:[moment('00:00:00', 'HH:mm:ss'), moment('11:59:59', 'HH:mm:ss')],
            hideInTable: true,
            fieldProps: {
                showTime: {
                    defaultValue: [moment('00:00:00', 'HH:mm:ss'), moment('23:59:59', 'HH:mm:ss')],
                },
                open: pickerOpen,
                onOpenChange: (open) => setPickerOpen(open),
                renderExtraFooter: () => (
                    <div style={{ padding: '8px', display: 'flex', flexWrap: 'wrap', maxWidth: '250px' }}>
                        {quickOptions.map(opt => (
                            <Tag.CheckableTag
                                key={opt.key}
                                checked={timePreRangeOpt === opt.key}
                                onChange={(checked) => {
                                    if (checked) {
                                        const range = opt.getRange()
                                        setTimimePreRangeOpt(opt.key)
                                        formRef?.current?.setFieldsValue({ dateRange: range })
                                        setPickerOpen(false)
                                    }
                                }}
                                style={{
                                    cursor: 'pointer',
                                    border: '1px solid #d9d9d9',
                                    padding: '4px 8px',
                                    borderRadius: 4,
                                    marginBottom: '6px',
                                    marginRight: '8px'
                                }}
                            >
                                {opt.label}
                            </Tag.CheckableTag>
                        ))}
                    </div>
                ),
                onCalendarChange: (dates) => {
                    setTimimePreRangeOpt(null) //预设范围高亮清空
                }

            },

            initialValue: [startTime, endTime],
        },
        ...generateDynamicColumns(),
        {
            title: '请求时间',
            dataIndex: 'eventTime',
            hideInSearch: true,
        },
        {
            title: '是否灰度',
            dataIndex: 'grey',
            valueType: 'select',
            fieldProps: {
                options: [
                    {
                        label: '是',
                        value: true,
                    },
                    {
                        label: '否',
                        value: false,
                    },
                ],
            },
            initialValue: false
        },
        {
            title: '自定义条件',
            dataIndex: 'customCondition',
            valueType: 'select',
            hideInTable: true,
            colSize: 3,
            renderFormItem: () => {
                // 如果没有选择事件名称，不显示自定义条件
                if (!currentEventName) {
                    return <div style={{ color: '#999', fontSize: '12px' }}>请选择事件名称</div>
                }

                return (
                    <div>
                        <div style={{ marginBottom: 8 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Select
                                    placeholder="请选择自定义条件"
                                    style={{ flex: 1, maxWidth: '400px' }}
                                    options={customConditionOptions.map(item => ({
                                        label: item.displayName,
                                        value: item.accessContractPath,
                                    }))}
                                    showSearch
                                    allowClear
                                    mode="multiple"
                                    value={selectedCustomConditions.map(item => item.fieldPath)}
                                    onChange={handleCustomConditionSelect}
                                />
                                <Button
                                    type="link"
                                    size="small"
                                    onClick={() => {
                                        const allFieldPaths = customConditionOptions.map(item => item.accessContractPath)
                                        handleCustomConditionSelect(allFieldPaths)
                                    }}
                                    style={{ padding: '4px 8px', height: 'auto', fontSize: '12px', whiteSpace: 'nowrap' }}
                                >
                                    全选
                                </Button>
                                <Button
                                    type="link"
                                    size="small"
                                    onClick={() => handleCustomConditionSelect([])}
                                    style={{ padding: '4px 8px', height: 'auto', fontSize: '12px', whiteSpace: 'nowrap' }}
                                >
                                    清空
                                </Button>
                                <span style={{ fontSize: '12px', color: '#8c8c8c', whiteSpace: 'nowrap' }}>
                                    {selectedCustomConditions.length}/{customConditionOptions.length}
                                </span>
                            </div>
                        </div>
                        <div className="custom-conditions-container" style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                            gap: '16px',
                            maxWidth: '100%'
                        }}>
                            {selectedCustomConditions.map(condition => {
                                const selectedOperator = getOperatorsByDataType(condition.dataType).find(op => op.value === condition.operator)
                                const needsValue = selectedOperator?.paramCount > 0
                                return (
                                    <div key={condition.id} style={{
                                        padding: '16px',
                                        border: '1px solid #e8e8e8',
                                        borderRadius: '8px',
                                        backgroundColor: '#ffffff',
                                        position: 'relative',
                                        minHeight: '100px',
                                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
                                        transition: 'all 0.3s ease',
                                        borderLeft: '4px solid #1890ff'
                                    }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.12)'
                                            e.currentTarget.style.transform = 'translateY(-2px)'
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.06)'
                                            e.currentTarget.style.transform = 'translateY(0)'
                                        }}
                                    >
                                        <div style={{
                                            position: 'absolute',
                                            top: '8px',
                                            right: '8px',
                                            cursor: 'pointer',
                                            fontSize: '14px',
                                            color: '#bfbfbf',
                                            width: '24px',
                                            height: '24px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            borderRadius: '50%',
                                            transition: 'all 0.2s ease',
                                            backgroundColor: '#f5f5f5'
                                        }}
                                            onMouseEnter={(e) => {
                                                e.target.style.backgroundColor = '#ff4d4f'
                                                e.target.style.color = '#fff'
                                                e.target.style.transform = 'scale(1.1)'
                                            }}
                                            onMouseLeave={(e) => {
                                                e.target.style.backgroundColor = '#f5f5f5'
                                                e.target.style.color = '#bfbfbf'
                                                e.target.style.transform = 'scale(1)'
                                            }}
                                            onClick={() => handleCustomConditionRemove(condition.id)}
                                        >
                                            ×
                                        </div>
                                        <div style={{
                                            marginBottom: '12px',
                                            fontWeight: '600',
                                            paddingRight: '32px',
                                            fontSize: '14px',
                                            color: '#262626',
                                            lineHeight: '1.4'
                                        }}>
                                            {condition.displayName}
                                        </div>
                                        <Space.Compact style={{ width: '100%' }}>
                                            <Select
                                                placeholder="操作符"
                                                style={{
                                                    width: needsValue ? '35%' : '100%',
                                                    borderRadius: '6px 0 0 6px'
                                                }}
                                                options={getOperatorsByDataType(condition.dataType)}
                                                value={condition.operator}
                                                onChange={(value) => handleCustomConditionChange(condition.id, 'operator', value)}
                                            />
                                            {needsValue && !isRangeOperator(condition.operator) && (
                                                (isNumberType(condition.dataType) && !OPERATOR_MAP.NUMBER_AND_STRING_DATA_TYPES.some(op => op.value === condition.operator)) ? (
                                                    <Input
                                                        placeholder="请输入数字"
                                                        style={{
                                                            width: '65%',
                                                            borderRadius: '0 6px 6px 0'
                                                        }}
                                                        value={condition.value}
                                                        type="number"
                                                        step="any"
                                                        onChange={(e) => handleCustomConditionChange(condition.id, 'value', e.target.value)}
                                                        onKeyPress={(e) => {
                                                            // 只允许输入数字、小数点、负号、退格键等
                                                            const allowedKeys = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '-', 'Backspace', 'Delete', 'Tab', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']
                                                            if (!allowedKeys.includes(e.key)) {
                                                                e.preventDefault()
                                                            }
                                                            // 防止多个小数点
                                                            if (e.key === '.' && e.target.value.includes('.')) {
                                                                e.preventDefault()
                                                            }
                                                            // 防止多个负号
                                                            if (e.key === '-' && e.target.value.includes('-')) {
                                                                e.preventDefault()
                                                            }
                                                        }}
                                                    />
                                                ) : (
                                                    <Input
                                                        placeholder="值"
                                                        style={{
                                                            width: '65%',
                                                            borderRadius: '0 6px 6px 0'
                                                        }}
                                                        value={condition.value}
                                                        onChange={(e) => handleCustomConditionChange(condition.id, 'value', e.target.value)}
                                                    />
                                                )
                                            )}
                                            {needsValue && isRangeOperator(condition.operator) && (
                                                <div style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '8px',
                                                    width: '65%'
                                                }}>
                                                    <Input
                                                        placeholder="最小值"
                                                        style={{
                                                            flex: 1,
                                                            borderRadius: '6px'
                                                        }}
                                                        value={condition.rangeStart}
                                                        type={isNumberType(condition.dataType) && !OPERATOR_MAP.NUMBER_AND_STRING_DATA_TYPES.some(op => op.value === condition.operator) ? "number" : "text"}
                                                        step="any"
                                                        onChange={(e) => handleCustomConditionChange(condition.id, 'rangeStart', e.target.value)}
                                                        onKeyPress={isNumberType(condition.dataType) && !OPERATOR_MAP.NUMBER_AND_STRING_DATA_TYPES.some(op => op.value === condition.operator) ? (e) => {
                                                            const allowedKeys = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '-', 'Backspace', 'Delete', 'Tab', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']
                                                            if (!allowedKeys.includes(e.key)) {
                                                                e.preventDefault()
                                                            }
                                                            if (e.key === '.' && e.target.value.includes('.')) {
                                                                e.preventDefault()
                                                            }
                                                            if (e.key === '-' && e.target.value.includes('-')) {
                                                                e.preventDefault()
                                                            }
                                                        } : undefined}
                                                    />
                                                    <span style={{
                                                        color: '#8c8c8c',
                                                        fontSize: '12px',
                                                        fontWeight: '500',
                                                        whiteSpace: 'nowrap'
                                                    }}>至</span>
                                                    <Input
                                                        placeholder="最大值"
                                                        style={{
                                                            flex: 1,
                                                            borderRadius: '6px'
                                                        }}
                                                        value={condition.rangeEnd}
                                                        type={isNumberType(condition.dataType) && !OPERATOR_MAP.NUMBER_AND_STRING_DATA_TYPES.some(op => op.value === condition.operator) ? "number" : "text"}
                                                        step="any"
                                                        onChange={(e) => handleCustomConditionChange(condition.id, 'rangeEnd', e.target.value)}
                                                        onKeyPress={isNumberType(condition.dataType) && !OPERATOR_MAP.NUMBER_AND_STRING_DATA_TYPES.some(op => op.value === condition.operator) ? (e) => {
                                                            const allowedKeys = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '-', 'Backspace', 'Delete', 'Tab', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']
                                                            if (!allowedKeys.includes(e.key)) {
                                                                e.preventDefault()
                                                            }
                                                            if (e.key === '.' && e.target.value.includes('.')) {
                                                                e.preventDefault()
                                                            }
                                                            if (e.key === '-' && e.target.value.includes('-')) {
                                                                e.preventDefault()
                                                            }
                                                        } : undefined}
                                                    />
                                                </div>
                                            )}
                                        </Space.Compact>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                )
            }
        },
        {
            title: '操作',
            key: 'option',
            width: 100,
            valueType: 'option',
            fixed: 'right',
            align: 'left',
            render: (_, record) => [
                <a
                    key='gotoDetail'
                    href={`/riskin/eventQuery/detail?eventId=${encodeURIComponent(record.eventId)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    查看详情
                </a>
            ],
        },
    ]



    return (
        <div>
            <ProTable
                className="eventQueryTable"
                headerTitle="事件查询列表"
                rowKey="id"
                actionRef={actionRef}
                formRef={formRef}
                form={{ ignoreRules: false }}
                params={{
                    pageNo,
                    pageSize
                }}
                request={async (params) => {
                    const relParams = {
                        ...params,
                        minLevel: params?.risklevel?.[0] || '',
                        maxLevel: params?.risklevel?.[1] || '',
                        startDate: params?.dateRange?.[0],
                        endDate: params?.dateRange?.[1],
                        conditions: selectedCustomConditions
                            .filter(condition => {
                                // 如果操作符不需要值，只需要有操作符
                                const selectedOperator = getOperatorsByDataType(condition.dataType).find(op => op.value === condition.operator)
                                if (selectedOperator?.paramCount === 0) {
                                    return condition.operator
                                }
                                // 如果是范围操作符，需要两个值
                                if (isRangeOperator(condition.operator)) {
                                    return condition.operator && condition.rangeStart && condition.rangeEnd
                                }
                                // 如果操作符需要值，需要有操作符和值
                                return condition.operator && condition.value
                            })
                            .map(condition => {
                                // 如果是范围操作符，将两个值合并成逗号分隔的字符串
                                if (isRangeOperator(condition.operator)) {
                                    return {
                                        key: condition.displayName,
                                        operator: condition.operator,
                                        value: `${condition.rangeStart},${condition.rangeEnd}`
                                    }
                                }
                                return {
                                    key: condition.displayName,
                                    operator: condition.operator,
                                    value: condition.value || ''
                                }
                            }),
                    }
                    delete relParams.current
                    delete relParams.dateRange
                    delete relParams.customCondition
                    const res = await queryList(relParams)
                    if (res?.code == '0') {
                        return {
                            data: res.body?.data || [],
                            success: true,
                        }
                    } else {
                        message.error(res?.message)
                    }
                }}
                columns={columns}
                search={{
                    defaultCollapsed: false,
                    labelWidth: 120,
                    collapseRender: false,
                    optionRender: (searchConfig, formProps, dom) => [...dom.reverse()],
                    span: 8
                }}
                manualRequest={true}
                pagination={false}
            />
            <Pagination align='end' total={total} itemRender={itemRender} defaultPageSize={10} onChange={handlePageChange} showSizeChanger />
        </div>
    )
}

export default TableList
