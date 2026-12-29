import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Card,
  Form,
  Input,
  Button,
  Select,
  Space,
  Empty,
  Spin,
  Row,
  Col,
  Radio,
  Tooltip,
  message,
  Modal,
  DatePicker,
} from 'antd'
import {
  DownloadOutlined,
  SearchOutlined,
  FullscreenOutlined,
  FullscreenExitOutlined,
} from '@ant-design/icons'

import {
  getVertices,
  getAllConfigIds,
  exportChartData,
  findChartData,
  findPath,
  getSelectOptions,
} from '@/services/graph-config'

import GraphCanvas, { bfsLevels } from './GraphCanvas'
import HeteroPathGraphCanvas, {
  buildHeteroSummary,
} from './HeteroPathGraphCanvas'

// 操作符固定为"等于"，UI 中 Select 已 disabled
const DEFAULT_OPERATORS = [{ name: '等于', code: 'EQ' }]
const DEFAULT_OPERATOR_CODE = DEFAULT_OPERATORS[0].code
const { RangePicker } = DatePicker
const DATE_TIME_FORMAT = 'YYYY-MM-DD HH:mm:ss'
const FILTER_FORM_ITEM_PROPS = {
  labelCol: { flex: '150px' },
  wrapperCol: { flex: 'auto' },
  style: { marginBottom: 12 },
}
const TIME_RANGE_PICKER_STYLE = { width: '100%' }
const SEARCH_FORM_COL_PROPS = { xs: 24, lg: 12 }
const MEDIUM_SELECTOR_COL_PROPS = { xs: 24, xxl: 12 }
const EDGE_TIME_COL_PROPS = { xs: 24, xxl: 12 }
const SEARCH_FORM_ROW_GUTTER = [24, 0]
const DEFAULT_HETERO_STEP_FILTER = 1
const DEFAULT_HETERO_GRAPH_HEIGHT = 440

const formatDateRange = (range) => [
  range?.[0] ? range[0].format(DATE_TIME_FORMAT) : '',
  range?.[1] ? range[1].format(DATE_TIME_FORMAT) : '',
]

// 数据源枚举
const REGION_OPTIONS = [
  { label: 'SHA', value: 'SHA' },
  { label: 'SGP', value: 'SGP' },
]

function GraphAnalysis() {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [downloadLoading, setDownloadLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [graphData, setGraphData] = useState(null)
  const [graphQuery, setGraphQuery] = useState(null) // 查询入参，用于识别根节点
  const [graphTooLarge, setGraphTooLarge] = useState(false)

  const [configOptions, setConfigOptions] = useState([])
  const [edgeSceneOptions, setEdgeSceneOptions] = useState([])
  const [currentConfigId, setCurrentConfigId] = useState('')
  const [verticesList, setVerticesList] = useState([])
  const [customConditions, setCustomConditions] = useState([
    { field: '', operator: '', value: '', value2: '' },
  ])

  // 同构图区域全屏控制
  const graphContainerRef = useRef(null)
  const heteroModalRef = useRef(null)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isHeteroFullscreen, setIsHeteroFullscreen] = useState(false)
  const [graphHeight, setGraphHeight] = useState(720)
  const [heteroGraphHeight, setHeteroGraphHeight] = useState(
    DEFAULT_HETERO_GRAPH_HEIGHT
  )

  const [heteroModalOpen, setHeteroModalOpen] = useState(false)
  const [heteroLoading, setHeteroLoading] = useState(false)
  const [heteroPathBody, setHeteroPathBody] = useState(null)
  const [heteroEndpoints, setHeteroEndpoints] = useState({
    left: null,
    right: null,
  })

  const nodeTypeOptions = useMemo(
    () =>
      verticesList
        .filter((vertex) => vertex.name)
        .map((vertex) => ({
          label: vertex.desc
            ? `${vertex.name}（${vertex.desc}）`
            : vertex.name,
          value: vertex.name,
        })),
    [verticesList]
  )

  useEffect(() => {
    const handleFsChange = () => {
      const fsEl = document.fullscreenElement
      const graphFs = fsEl === graphContainerRef.current
      const heteroFs = fsEl === heteroModalRef.current

      setIsFullscreen(graphFs)
      if (graphFs) {
        setGraphHeight(window.innerHeight - 80)
      } else if (!heteroFs) {
        setGraphHeight(720)
      }

      setIsHeteroFullscreen(heteroFs)
      if (heteroFs) {
        setHeteroGraphHeight(window.innerHeight - 120)
      } else if (!graphFs) {
        setHeteroGraphHeight(DEFAULT_HETERO_GRAPH_HEIGHT)
      }
    }
    document.addEventListener('fullscreenchange', handleFsChange)
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange)
    }
  }, [])

  const toggleFullscreen = () => {
    const el = graphContainerRef.current
    if (!el) return
    const handleError = (err) => {
      console.error('全屏切换失败：', err)
    }
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(handleError)
    } else {
      document.exitFullscreen?.().catch(handleError)
    }
  }

  const toggleHeteroFullscreen = () => {
    const el = heteroModalRef.current
    if (!el) return
    const handleError = (err) => {
      console.error('异构图全屏切换失败：', err)
    }
    if (document.fullscreenElement === el) {
      document.exitFullscreen?.().catch(handleError)
    } else {
      el.requestFullscreen?.().catch(handleError)
    }
  }

  const getHeteroModalContainer = () => {
    const graphEl = graphContainerRef.current
    const fsEl = document.fullscreenElement

    if (graphEl && (fsEl === graphEl || graphEl.contains(fsEl))) {
      return graphEl
    }

    return document.body
  }

  // 获取图配置服务编号下拉列表
  useEffect(() => {
    const fetchConfigOptions = async () => {
      try {
        const res = await getAllConfigIds()
        const options = Array.isArray(res?.body)
          ? res.body
            .map((item) => {
              if (typeof item === 'string') {
                return { configId: item, desc: '' }
              }
              return {
                configId: item?.configId,
                desc: item?.desc || '',
              }
            })
            .filter((item) => item.configId)
          : []
        setConfigOptions(options)
      } catch (error) {
        console.error('获取图配置服务编号失败:', error)
        setConfigOptions([])
      }
    }
    fetchConfigOptions()
  }, [])

  // 获取边类型枚举
  useEffect(() => {
    const fetchEdgeSceneOptions = async () => {
      try {
        const res = await getSelectOptions()
        const edgeScenes = Array.isArray(res?.body?.edgeScenes)
          ? res.body.edgeScenes
          : []
        setEdgeSceneOptions(
          edgeScenes.map((item) => ({
            label: item.value,
            value: item.key,
          }))
        )
      } catch (error) {
        console.error('获取边类型枚举失败:', error)
        setEdgeSceneOptions([])
      }
    }
    fetchEdgeSceneOptions()
  }, [])

  // 监听 configId 变化，获取介质列表
  useEffect(() => {
    if (currentConfigId) {
      fetchVerticesList(currentConfigId)
    } else {
      setVerticesList([])
      setCustomConditions([{ field: '', operator: '', value: '', value2: '' }])
    }
  }, [currentConfigId])

  const fetchVerticesList = async (configId) => {
    try {
      const res = await getVertices({ configId })
      if (res.code === '0' && res.body && Array.isArray(res.body)) {
        const list = res.body.map((item) => ({
          id: item.id,
          name: item.name,
          type: item.type,
          desc: item.desc,
        }))
        setVerticesList(list)
      } else {
        setVerticesList([])
      }
    } catch (error) {
      console.error('获取介质列表失败:', error)
      setVerticesList([])
    }
  }

  const handleConditionChange = (index, key, value) => {
    const newConditions = [...customConditions]
    newConditions[index][key] = value
    setCustomConditions(newConditions)
  }

  const handleExportGraphData = async (params, rejectOnFail = false) => {
    const exportResult = await exportChartData(params)
    if (exportResult === false) {
      if (rejectOnFail) {
        return Promise.reject(new Error('下载失败'))
      }
      return false
    }
    return true
  }

  const handleDownloadGraphData = async () => {
    if (!graphQuery) {
      message.error('下载参数不存在，请重新查询')
      return
    }
    setDownloadLoading(true)
    try {
      const success = await handleExportGraphData(graphQuery)
      if (success) {
        message.success('下载成功')
      } else {
        message.error('下载失败，请稍后重试')
      }
    } catch (error) {
      console.error('图分析数据下载失败：', error)
      message.error(error?.message || '下载失败，请稍后重试')
    } finally {
      setDownloadLoading(false)
    }
  }

  const handleSearch = async () => {
    try {
      const values = await form.validateFields()

      // 取第一个填了起始值的介质作为查询起点
      const primaryCondition = customConditions.find(
        (c) => c.field && c.value && String(c.value).trim()
      )
      if (!primaryCondition) {
        message.error('请至少填写一个介质起始值')
        return
      }

      const [edgeCreateTimeStart, edgeCreateTimeEnd] = formatDateRange(
        values.edgeCreateTime
      )

      const params = {
        region: values.region,
        configId: values.configId,
        nodeType: primaryCondition.field,
        nodeId1: primaryCondition.value,
        nodeId2: primaryCondition.value2 || '',
        step: values.depth,
        nodeTypesFilter: values.nodeTypesFilter || [],
        edgeTypesFilter: values.edgeTypesFilter || [],
        edgeCreateTimeStart,
        edgeCreateTimeEnd,
      }

      setLoading(true)
      setSearched(true)
      setGraphQuery(params)
      try {
        const res = await findChartData(params)
        if (res?.code === '0' || res?.code === 0) {
          if (res.body?.tooManyNodes === true) {
            setGraphTooLarge(true)
            setGraphData(res.body || null)
            const body = res.body
            const queryNodeCount = body.nodes?.length || 0
            const totalNodeCount = body.totalNodeCount || 0
            const firstStepCount = body.firstStepCount || 0
            const secondStepCount = body.secondStepCount || 0

            const details = []
            if (queryNodeCount > 0) details.push(`查询出的节点数：${queryNodeCount}`)
            if (totalNodeCount > 0) details.push(`总节点数：${totalNodeCount}`)
            if (firstStepCount > 0) details.push(`一阶节点数：${firstStepCount}`)
            if (secondStepCount > 0) details.push(`二阶节点数：${secondStepCount}`)

            const contentText = details.length > 0
              ? `本次查询的节点数量过大，${details.join('，')}，请点击下载按钮下载查询结果`
              : '本次查询的节点数量过大，请点击下载按钮下载查询结果'

            Modal.confirm({
              title: '节点数过多',
              content: contentText,
              okText: '下载',
              cancelText: '取消',
              onOk: () => handleExportGraphData(params, true),
            })
            return
          }
          setGraphTooLarge(false)
          setGraphData(res.body || null)
        } else {
          message.error(res?.message || '查询失败')
          setGraphData(null)
          setGraphTooLarge(false)
        }
      } catch (err) {
        console.error('图分析查询失败：', err)
        message.error(err?.message || '查询失败，请稍后重试')
        setGraphData(null)
        setGraphTooLarge(false)
      } finally {
        setLoading(false)
      }
    } catch (_) {
      // validation failed
    }
  }

  const handleReset = () => {
    form.resetFields()
    setCurrentConfigId('')
    setVerticesList([])
    setCustomConditions([{ field: '', operator: '', value: '', value2: '' }])
    setSearched(false)
    setGraphData(null)
    setGraphQuery(null)
    setGraphTooLarge(false)
  }

  const heteroSummaryText = useMemo(() => {
    if (
      !heteroPathBody?.nodes?.length ||
      !heteroEndpoints.left?.nodeEncode ||
      !heteroEndpoints.right?.nodeEncode
    ) {
      return ''
    }
    return buildHeteroSummary(
      heteroPathBody.nodes,
      heteroPathBody.edges || [],
      heteroEndpoints.left.nodeEncode,
      heteroEndpoints.right.nodeEncode
    )
  }, [heteroPathBody, heteroEndpoints])

  const fetchHeteroPath = useCallback(
    async (params, { closeOnEmpty = false } = {}) => {
      setHeteroLoading(true)
      setHeteroPathBody(null)

      try {
        const res = await findPath(params)

        if (!(res?.code === '0' || res?.code === 0)) {
          message.error(res?.message || '路径查询失败')
          if (closeOnEmpty) {
            setHeteroModalOpen(false)
          }
          return
        }
        const body = res.body

        if (!body?.nodes?.length) {
          message.warning('未查询到路径数据')
          if (closeOnEmpty) {
            setHeteroModalOpen(false)
          }
          return
        }
        setHeteroPathBody(body)
      } catch (error) {
        console.error('边路径查询失败：', error)
        message.error(error?.message || '路径查询失败，请稍后重试')
        if (closeOnEmpty) {
          setHeteroModalOpen(false)
        }
      } finally {
        setHeteroLoading(false)
      }
    },
    []
  )

  const handleEdgeClick = useCallback(
    async ({ sourceNode, targetNode }) => {
      const nodeId1 = sourceNode?.nodeId
      const nodeId2 = targetNode?.nodeId
      const nodeTypeIndex1 = sourceNode?.nodeTypeIndex
      const nodeTypeIndex2 = targetNode?.nodeTypeIndex
      const nodeType = sourceNode?.nodeType || targetNode?.nodeType
      const region = graphData?.region
      const configId = graphData?.configId

      if (
        !region ||
        !configId ||
        !nodeId1 ||
        !nodeId2 ||
        !nodeType ||
        nodeTypeIndex1 == null ||
        nodeTypeIndex2 == null
      ) {
        message.error('边路径查询参数不完整')
        return
      }

      setHeteroModalOpen(true)
      setHeteroPathBody(null)
      setHeteroEndpoints({ left: sourceNode, right: targetNode })

      const params = {
        region,
        configId,
        nodeType,
        nodeId1,
        nodeId2,
        nodeTypeIndex1,
        nodeTypeIndex2,
        stepFilter: DEFAULT_HETERO_STEP_FILTER,
      }
      await fetchHeteroPath(params, { closeOnEmpty: true })
    },
    [fetchHeteroPath, graphData]
  )

  const closeHeteroModal = () => {
    if (document.fullscreenElement === heteroModalRef.current) {
      document.exitFullscreen?.().catch((err) => {
        console.error('退出异构图全屏失败：', err)
      })
    }
    setHeteroModalOpen(false)
    setHeteroPathBody(null)
    setHeteroEndpoints({ left: null, right: null })
    setIsHeteroFullscreen(false)
    setHeteroGraphHeight(DEFAULT_HETERO_GRAPH_HEIGHT)
  }

  // 根据查询入参找根节点，并做 BFS 得到阶数映射
  const graphMeta = useMemo(() => {
    if (!graphData || !graphQuery) return null
    const nodes = graphData.nodes || []
    const edges = graphData.edges || []
    // 根节点优先使用接口标记的查询节点，兼容旧数据再回退到查询入参匹配。
    const rootNode =
      nodes.find((n) => Number(n.nodeEncodeId) === 1) ||
      nodes.find(
        (n) =>
          n.nodeType === graphQuery.nodeType &&
          n.nodeId === graphQuery.nodeId1
      )
    const rootId = rootNode ? rootNode.nodeEncode : nodes[0]?.nodeEncode
    const { levels, parent } = bfsLevels(nodes, edges, rootId)
    let l1 = 0
    let l2 = 0
    Object.values(levels).forEach((lv) => {
      if (lv === 1) l1 += 1
      else if (lv === 2) l2 += 1
    })
    const firstStepCount = Number(graphData.firstStepCount)
    const secondStepCount = Number(graphData.secondStepCount)
    if (graphData.firstStepCount != null && Number.isFinite(firstStepCount)) {
      l1 = firstStepCount
    }
    if (graphData.secondStepCount != null && Number.isFinite(secondStepCount)) {
      l2 = secondStepCount
    }
    return { rootId, levels, parent, l1, l2 }
  }, [graphData, graphQuery])

  const canDownloadGraphData =
    !graphTooLarge &&
    graphData?.nodes?.length > 0 &&
    graphData.nodes.length <= 100

  // 渲染介质选择区域（含卡片列表）
  const renderMediumSelector = () => {
    if (!currentConfigId) {
      return (
        <div style={{ color: '#999', fontSize: '12px' }}>请选择图配置服务编号</div>
      )
    }

    if (verticesList.length === 0) {
      return <div style={{ color: '#999', fontSize: '12px' }}>暂无介质数据</div>
    }

    return (
      <div style={{ width: '100%' }}>
        <div style={{ marginBottom: 8 }}>
          <Select
            placeholder="请选择介质字段"
            style={{ width: '100%' }}
            options={verticesList.map((vertex, idx) => {
              let label = vertex.name
              if (vertex.type) {
                label += ` (${vertex.type})`
              }
              if (vertex.desc) {
                label += ` - ${vertex.desc}`
              }
              return {
                label,
                value: vertex.name,
                key: `${vertex.id || vertex.name}-${idx}`,
                desc: vertex.desc,
              }
            })}
            showSearch
            allowClear
            optionFilterProp="label"
            value={
              customConditions.find((c) => c.field)?.field || undefined
            }
            onChange={(value) => {
              if (!value) {
                setCustomConditions([
                  { field: '', operator: '', value: '', value2: '' },
                ])
              } else {
                const existing = customConditions.find(
                  (c) => c.field === value
                )
                setCustomConditions([
                  existing || {
                    field: value,
                    operator: DEFAULT_OPERATOR_CODE,
                    value: '',
                    value2: '',
                  },
                ])
              }
            }}
          />
        </div>
        <div
          className="custom-conditions-container"
          style={{
            width: '100%',
          }}>
          {customConditions
            .filter((c) => c.field)
            .map((condition, index) => {
              const vertexInfo = verticesList.find(
                (v) => v.name === condition.field
              )
              return (
                <div
                  key={condition.field}
                  style={{
                    padding: '14px 20px',
                    border: '1px solid #e8e8e8',
                    borderRadius: '10px',
                    backgroundColor: '#ffffff',
                    position: 'relative',
                    minHeight: '110px',
                    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
                    transition: 'all 0.3s ease',
                    borderLeft: '4px solid #1890ff',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow =
                      '0 6px 16px rgba(0, 0, 0, 0.12)'
                    e.currentTarget.style.transform = 'translateY(-2px)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow =
                      '0 2px 8px rgba(0, 0, 0, 0.06)'
                    e.currentTarget.style.transform = 'translateY(0)'
                  }}>
                  <div
                    style={{
                      position: 'absolute',
                      top: '12px',
                      right: '12px',
                      cursor: 'pointer',
                      fontSize: '16px',
                      color: '#bfbfbf',
                      width: '28px',
                      height: '28px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: '50%',
                      transition: 'all 0.2s ease',
                      backgroundColor: '#f5f5f5',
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
                    onClick={() => {
                      const newConditions = customConditions.filter(
                        (_, i) => i !== index
                      )
                      setCustomConditions(
                        newConditions.length > 0
                          ? newConditions
                          : [
                              {
                                field: '',
                                operator: '',
                                value: '',
                                value2: '',
                              },
                            ]
                      )
                    }}>
                    ×
                  </div>
                  <div
                    style={{
                      marginBottom: '12px',
                      fontWeight: '600',
                      paddingRight: '36px',
                      fontSize: '14px',
                      color: '#262626',
                      lineHeight: '1.4',
                    }}>
                    {condition.field}
                    {vertexInfo?.desc && (
                      <div
                        style={{
                          fontSize: '12px',
                          fontWeight: '400',
                          color: '#8c8c8c',
                          marginTop: '4px',
                        }}>
                        {vertexInfo.desc}
                      </div>
                    )}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      width: '100%',
                    }}>
                    <Input
                      placeholder="起始值"
                      style={{ flex: 1 }}
                      allowClear
                      value={condition.value}
                      onChange={(e) =>
                        handleConditionChange(index, 'value', e.target.value)
                      }
                    />
                    <span
                      style={{
                        fontSize: '13px',
                        color: '#1890ff',
                        fontWeight: 700,
                        letterSpacing: '1px',
                        userSelect: 'none',
                        padding: '0 2px',
                      }}>
                      TO
                    </span>
                    <Input
                      placeholder="终点值"
                      style={{ flex: 1 }}
                      allowClear
                      value={condition.value2}
                      onChange={(e) =>
                        handleConditionChange(index, 'value2', e.target.value)
                      }
                    />
                  </div>
                </div>
              )
            })}
        </div>
      </div>
    )
  }

  return (
    <div style={{ padding: '16px' }}>
      <Card bordered={false} bodyStyle={{ padding: 16 }}>
        <Form
          form={form}
          layout="horizontal"
          size="middle"
          labelCol={{ flex: '150px' }}
          wrapperCol={{ flex: 'auto' }}
          initialValues={{ depth: 1, region: 'SGP' }}
          style={{ marginBottom: 12 }}>
          <Row gutter={SEARCH_FORM_ROW_GUTTER}>
            <Col {...SEARCH_FORM_COL_PROPS}>
              <Form.Item
                {...FILTER_FORM_ITEM_PROPS}
                label="图配置服务编号"
                name="configId"
                rules={[{ required: true, message: '请选择图配置服务编号' }]}>
                <Select
                  placeholder="请选择图配置服务编号"
                  showSearch
                  allowClear
                  optionFilterProp="label"
                  onChange={(value) => {
                    setCurrentConfigId(value || '')
                    form.setFieldsValue({ configId: value })
                  }}
                  options={configOptions.map((item) => ({
                    label: item.desc
                      ? `${item.configId}（${item.desc}）`
                      : item.configId,
                    value: item.configId,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col {...SEARCH_FORM_COL_PROPS}>
              <Form.Item
                {...FILTER_FORM_ITEM_PROPS}
                label="数据源"
                name="region"
                rules={[{ required: true, message: '请选择数据源' }]}>
                <Radio.Group
                  options={REGION_OPTIONS}
                  optionType="button"
                  buttonStyle="solid"
                />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={SEARCH_FORM_ROW_GUTTER}>
            <Col {...MEDIUM_SELECTOR_COL_PROPS}>
              <Form.Item
                {...FILTER_FORM_ITEM_PROPS}
                label="介质"
                colon={false}>
                {renderMediumSelector()}
              </Form.Item>
            </Col>
            <Col {...SEARCH_FORM_COL_PROPS}>
              <Form.Item
                {...FILTER_FORM_ITEM_PROPS}
                label="阶数"
                name="depth"
                rules={[{ required: true, message: '请选择阶数' }]}>
                <Select style={TIME_RANGE_PICKER_STYLE}>
                  <Select.Option value={1}>1 阶</Select.Option>
                  <Select.Option value={2}>2 阶</Select.Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={SEARCH_FORM_ROW_GUTTER}>
            <Col {...SEARCH_FORM_COL_PROPS}>
              <Form.Item
                {...FILTER_FORM_ITEM_PROPS}
                label="异构图介质类型"
                name="nodeTypesFilter">
                <Select
                  mode="multiple"
                  allowClear
                  showSearch
                  maxTagCount="responsive"
                  optionFilterProp="label"
                  placeholder="请选择异构图介质类型"
                  options={nodeTypeOptions}
                  style={TIME_RANGE_PICKER_STYLE}
                />
              </Form.Item>
            </Col>
            <Col {...SEARCH_FORM_COL_PROPS}>
              <Form.Item
                {...FILTER_FORM_ITEM_PROPS}
                label="边类型"
                name="edgeTypesFilter">
                <Select
                  mode="multiple"
                  allowClear
                  showSearch
                  maxTagCount="responsive"
                  optionFilterProp="label"
                  placeholder="请选择边类型"
                  options={edgeSceneOptions}
                  style={TIME_RANGE_PICKER_STYLE}
                />
              </Form.Item>
            </Col>
            <Col {...EDGE_TIME_COL_PROPS}>
              <Form.Item
                {...FILTER_FORM_ITEM_PROPS}
                label="边创建时间"
                name="edgeCreateTime">
                <RangePicker
                  showTime
                  allowClear
                  format={DATE_TIME_FORMAT}
                  placeholder={['开始时间', '结束时间']}
                  style={TIME_RANGE_PICKER_STYLE}
                />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            wrapperCol={{ flex: 'auto' }}
            style={{ marginBottom: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Space>
                <Button
                  type="primary"
                  icon={<SearchOutlined />}
                  onClick={handleSearch}>
                  查询
                </Button>
                <Button onClick={handleReset}>重置</Button>
              </Space>
            </div>
          </Form.Item>
        </Form>

        <Spin spinning={loading}>
          {searched && !loading ? (
            <div
              ref={graphContainerRef}
              style={{
                backgroundColor: '#fff',
                padding: isFullscreen ? 16 : 0,
                height: isFullscreen ? '100vh' : 'auto',
              }}>
              <Card
                type="inner"
                title={
                  <Space size={12} wrap>
                    <span style={{ fontWeight: 600 }}>同构图</span>
                    {graphMeta && (
                      <span
                        style={{
                          fontSize: 12,
                          color: '#8c8c8c',
                          fontWeight: 400,
                        }}>
                        1阶关联节点个数
                        <span style={{ color: '#ff4d4f', margin: '0 2px' }}>
                          {graphMeta.l1}
                        </span>
                        个，2阶关联节点个数
                        <span style={{ color: '#ff4d4f', margin: '0 2px' }}>
                          {graphMeta.l2}
                        </span>
                        个
                      </span>
                    )}
                  </Space>
                }
                extra={
                  <Space size={8}>
                    {canDownloadGraphData && (
                      <Button
                        type="primary"
                        size="small"
                        icon={<DownloadOutlined />}
                        loading={downloadLoading}
                        onClick={handleDownloadGraphData}>
                        下载数据
                      </Button>
                    )}
                    <Tooltip title={isFullscreen ? '退出全屏' : '全屏查看'}>
                      <Button
                        type="text"
                        size="small"
                        icon={
                          isFullscreen ? (
                            <FullscreenExitOutlined />
                          ) : (
                            <FullscreenOutlined />
                          )
                        }
                        onClick={toggleFullscreen}
                      />
                    </Tooltip>
                  </Space>
                }
                style={{
                  minHeight: graphHeight,
                  height: isFullscreen ? '100%' : 'auto',
                }}
                bodyStyle={
                  graphData && graphData.nodes && graphData.nodes.length
                    ? { padding: 0 }
                    : {
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minHeight: graphHeight - 56,
                      }
                }>
                {graphData && graphData.nodes && graphData.nodes.length ? (
                  <GraphCanvas
                    data={graphData}
                    rootId={graphMeta?.rootId}
                    levels={graphMeta?.levels || {}}
                    parent={graphMeta?.parent || {}}
                    height={graphHeight - 56}
                    onEdgeClick={handleEdgeClick}
                  />
                ) : graphTooLarge ? (
                  <Empty
                    description={
                      (() => {
                        const body = graphData
                        const queryNodeCount = body?.nodes?.length || 0
                        const totalNodeCount = body?.totalNodeCount || 0
                        const firstStepCount = body?.firstStepCount || 0
                        const secondStepCount = body?.secondStepCount || 0

                        const details = []
                        if (queryNodeCount > 0) details.push(`查询出的节点数：${queryNodeCount}`)
                        if (totalNodeCount > 0) details.push(`总节点数：${totalNodeCount}`)
                        if (firstStepCount > 0) details.push(`一阶节点数：${firstStepCount}`)
                        if (secondStepCount > 0) details.push(`二阶节点数：${secondStepCount}`)

                        return details.length > 0
                          ? `本次查询的节点数量过大，${details.join('，')}，请点击下载按钮下载查询结果`
                          : '本次查询的节点数量过大，请点击下载按钮下载查询结果'
                      })()
                    }>
                    <Button
                      type="primary"
                      loading={downloadLoading}
                      onClick={handleDownloadGraphData}>
                      下载
                    </Button>
                  </Empty>
                ) : (
                  <Empty description="暂无图分析数据" />
                )}
              </Card>
            </div>
          ) : (
            !searched && (
              <div
                style={{
                  minHeight: 240,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#999',
                  fontSize: 14,
                }}>
                请输入查询条件后点击查询，查看图分析关联结果
              </div>
            )
          )}
        </Spin>
      </Card>

      <Modal
        title={
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              paddingRight: 32,
            }}>
            <Space align="baseline" wrap size={12}>
              <span style={{ fontWeight: 600, fontSize: 16 }}>异构图</span>
              {!heteroLoading && heteroPathBody && heteroSummaryText ? (
                <span style={{ fontSize: 13, color: '#8c8c8c', fontWeight: 400 }}>
                  {heteroSummaryText}
                </span>
              ) : null}
            </Space>
            <Tooltip title={isHeteroFullscreen ? '退出全屏' : '全屏'}>
              <Button
                type="text"
                size="small"
                icon={
                  isHeteroFullscreen ? (
                    <FullscreenExitOutlined />
                  ) : (
                    <FullscreenOutlined />
                  )
                }
                onClick={toggleHeteroFullscreen}
              />
            </Tooltip>
          </div>
        }
        open={heteroModalOpen}
        onCancel={closeHeteroModal}
        footer={null}
        width={isHeteroFullscreen ? '100%' : 960}
        zIndex={10000}
        getContainer={getHeteroModalContainer}
        destroyOnClose
        modalRender={(modal) => (
          <div
            ref={heteroModalRef}
            style={
              isHeteroFullscreen
                ? {
                    height: '100%',
                    width: '100%',
                    background: '#fff',
                    display: 'flex',
                    flexDirection: 'column',
                  }
                : undefined
            }>
            {modal}
          </div>
        )}
        style={
          isHeteroFullscreen
            ? {
                top: 0,
                paddingBottom: 0,
                maxWidth: '100%',
                margin: 0,
              }
            : undefined
        }
        styles={{
          body: {
            padding: '12px 16px 20px',
            ...(isHeteroFullscreen ? { flex: 1, overflow: 'hidden' } : {}),
          },
        }}>
        {heteroLoading ? (
          <div
            style={{
              minHeight: heteroGraphHeight,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Spin size="large" tip="路径查询中..." />
          </div>
        ) : heteroPathBody &&
          heteroEndpoints.left &&
          heteroEndpoints.right ? (
          <HeteroPathGraphCanvas
            data={heteroPathBody}
            leftNode={heteroEndpoints.left}
            rightNode={heteroEndpoints.right}
            homogeneousNodes={graphData?.nodes || []}
            height={heteroGraphHeight}
          />
        ) : (
          <div
            style={{
              minHeight: heteroGraphHeight,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Empty description="暂无路径数据" />
          </div>
        )}
      </Modal>
    </div>
  )
}

export default GraphAnalysis
