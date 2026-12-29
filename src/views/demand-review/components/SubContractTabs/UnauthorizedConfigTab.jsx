import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Button, Card, ConfigProvider, Empty, Form, Input, Skeleton, Space, Tag } from 'antd'
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons'
import NewAndOr from '@/components/NewAndOr'
import { queryFieldList } from '@/services/nse-contract'
import { MODULE_KEY, SUB_CONTRACT_FIELD } from '@/views/demand-review/constants'
import { buildLeftOptionsFromFieldList, isAgentGeneratedRow } from '@/views/demand-review/helpers'
import { t } from '@/views/demand-review/locale'

// 后端 schema 未发布，字段名一律从 constants.js 取（定位关键字 PENDING_BE_FIELD），
// 本文件不内联任何字段名字面量
const FIELD = SUB_CONTRACT_FIELD.UNAUTHORIZED_CONDITION

// NewAndOr 的 configType。取 'BIZ_SCENE_CONTRACT' 而非空串的三条理由：
// ① 它是 NewAndOr 内「测试」按钮的渲染开关（configType 为空则不渲染，R2.6 无从满足）；
// ② 它让 conditionItem 的左值 placeholder 走「请选择左值」而不是「请选择左值(特征、属性、指标)」；
// ③ 它让 TestModal 默认「入参测试」——越权规则的左值就是契约请求字段，入参测试是语义匹配的那个。
const CONFIG_TYPE = 'BIZ_SCENE_CONTRACT'

/**
 * NewAndOr 的 getData() 失败时 message 可能是数组（checkNotEmpty / checkExpressVal 返回多条），
 * 也可能是后端返回的单串。统一拼成一行可读文案，供 ReviewPanel 的定位提示拼接（R2.5）
 */
export function toErrorText(message) {
  const fallback = t('demandReview.validate.conditionCheckFailed')
  if (Array.isArray(message)) {
    const text = message
      .filter((m) => m !== null && m !== undefined && m !== '')
      .map((m) => String(m))
      .join('；')
    return text || fallback
  }
  if (typeof message === 'string' && message) return message
  if (message === null || message === undefined) return fallback
  return String(message)
}

/**
 * 回填用的行归一化：保证 desc 为串、条件为 graphJSON 串（后端若下发对象则序列化）。
 * 其余键（含只读的 AgentGeneratedFlag）原样保留——它要驱动行级 🤖 标签，
 * 但不会被归集写回（validateAndCollect / snapshot 只产出 desc 与条件两键，R4.1 只读不写）
 */
function normalizeRows(list) {
  if (!Array.isArray(list)) return []
  return list.map((row) => {
    const r = row && typeof row === 'object' ? row : {}
    const condition = r[FIELD]
    let conditionText = ''
    if (typeof condition === 'string') conditionText = condition
    else if (condition && typeof condition === 'object') conditionText = JSON.stringify(condition)
    return { ...r, desc: typeof r.desc === 'string' ? r.desc : '', [FIELD]: conditionText }
  })
}

/**
 * 越权配置更新 tab
 *
 * @param {object}   props.subContract      子契约详情，读存量配置与 AgentGeneratedFlag（只读不写）
 * @param {object}   props.initialSnapshot  SubContractConfigSnapshot，跨 agent 切回时的人工值
 * @param {string}   props.eventPoint       子契约所在接入点，左值选项与测试的定位参数
 * @param {string}   props.subContractCode  = NSE 业务契约 configNo，TestModal 的「测试历史」入口开关
 * @param {boolean}  props.editable
 * @param {Function} props.onConfigDirty    **无参**回调，subContractKey 由容器自行绑定
 * @param {Function} props.registerApi      (api) => void，api 仅含 snapshot / validateAndCollect
 */
function UnauthorizedConfigTab(props) {
  const {
    subContract,
    initialSnapshot,
    eventPoint,
    subContractCode,
    editable = false,
    onConfigDirty,
    registerApi,
  } = props

  const [form] = Form.useForm() // R2.1 / R7.1：本 tab 自持 Form 实例，不外泄
  // null = 未就绪（正在拉取 / 无接入点）；[] = 拉到了但字段树为空
  //
  // ⚠️ 这份数据**不再下传给 NewAndOr** 作左值选项（左值已改为 cloudweb 同款的
  // AttrFeatTreeSelect 树形，由 NewAndOr 内部按 configType 自行拉 queryFieldListAsTreeNode）。
  // 它现在只承担「该接入点有没有可用请求字段」的就绪闸门：无字段 → 出 Empty、
  // readyRef 置 false，让 snapshot / validateAndCollect 知道这里配不出越权规则。
  // 代价是同一接入点的字段被拉两次（本处 queryFieldList + NewAndOr 内部的树接口），
  // 两者用途不同、互不替代，暂按重复请求接受
  const [leftOptions, setLeftOptions] = useState(null)

  // R7.2：NewAndOr 的 ref 只在本组件内部持有。
  // 对外（ConfigError.rowIndex）的契约是行下标，但内部按 Antd Form.List 的 field.key 存放：
  // 删掉中间一行后下标会整体前移，而 NewAndOr 实例（React key 为 field.key）不会重建，
  // 用下标做存储键会让 ref 与行错位。故存储按 key、取用时经 rowKeysRef 把下标翻成 key。
  const andOrRefs = useRef({})
  const rowKeysRef = useRef([])

  // 下面两个 api 方法在挂载时注册一次，闭包里不能读渲染期的 state，就绪状态走 ref
  const readyRef = useRef(false)

  // 回填（R2.9）：优先取跨 agent 切回时的人工值快照，其次取子契约存量 / Agent 返回值。
  // 两者形状一致，回填逻辑只有一条。只在挂载时求值一次——之后的值由 Form 自己持有
  const initialRows = useMemo(() => {
    const snap = initialSnapshot && initialSnapshot[MODULE_KEY.UNAUTHORIZED]
    if (snap && snap.mounted === true && Array.isArray(snap.value)) return normalizeRows(snap.value)
    return normalizeRows(subContract && subContract[FIELD])
  }, [])

  useEffect(() => {
    if (!eventPoint) {
      setLeftOptions(null)
      return undefined
    }
    let alive = true
    setLeftOptions(null)
    queryFieldList(eventPoint)
      .then((res) => {
        if (!alive) return
        // 接口失败或字段树为空都落到 []，由渲染层出 Empty，不给一个空下拉让用户点（见 design Error Handling）
        const list =
          res && res.code == '0' ? buildLeftOptionsFromFieldList(res.body?.requestFieldList) : []
        setLeftOptions(list)
      })
      .catch(() => {
        if (alive) setLeftOptions([])
      })
    return () => {
      alive = false
    }
  }, [eventPoint])

  const ready = !!eventPoint && Array.isArray(leftOptions) && leftOptions.length > 0
  readyRef.current = ready

  const readRows = () => {
    const rows = form.getFieldValue(FIELD)
    return Array.isArray(rows) ? rows : []
  }

  const getAndOrHandle = (index) => {
    const rowKey = rowKeysRef.current[index]
    if (rowKey === undefined || rowKey === null) return null
    const holder = andOrRefs.current[rowKey]
    return (holder && holder.current) || null
  }

  /**
   * 同步取值，不校验、不发请求。用于卸载前保值（切 agent）与暂存。
   * 条件值走 NewAndOr 的 getRawData()（跳过 filterGraphData，半填的行不会被丢），
   * 取不到时回落 Form 里的回填原值
   */
  const snapshot = () => {
    // 未就绪（无接入点 / 字段树为空 / 还在拉取）时没有可信的人工值，
    // mounted=false 让 ReviewPanel 下发子契约的存量原值
    if (!readyRef.current) return { mounted: false, value: [], valid: undefined, errors: [] }
    return {
      mounted: true,
      value: readRows().map((row, i) => {
        const handle = getAndOrHandle(i)
        const raw = handle ? handle.getRawData() : ''
        return { desc: (row && row.desc) || '', [FIELD]: raw || (row && row[FIELD]) || '' }
      }),
      valid: undefined,
      errors: [],
    }
  }

  /**
   * 逐行跑 NewAndOr 的完整校验（checkNotEmpty → checkExpressVal → expression/simple/check），
   * 通过的行收敛为 { desc, [FIELD]: graphJSON }（R2.8）。
   * 失败只写进 errors，不抛错——四个提交入口靠返回的 valid 决定是否阻断
   */
  const validateAndCollect = async () => {
    // 未就绪时无可校验内容，valid 置 true：这类子契约本就配不了越权规则，
    // 不能让它永久阻断提交（ReviewPanel 把 valid === undefined 视作「未校验」而阻断）
    if (!readyRef.current) return { mounted: false, value: [], valid: true, errors: [] }
    const rows = readRows()
    const value = []
    const errors = []
    for (let i = 0; i < rows.length; i++) {
      const handle = getAndOrHandle(i)
      let res = null
      try {
        res = handle ? await handle.getData() : null
      } catch (e) {
        res = null
      }
      if (!res || res.code !== '0') {
        errors.push({ rowIndex: i, message: toErrorText(res && res.message) })
        continue
      }
      value.push({ desc: (rows[i] && rows[i].desc) || '', [FIELD]: res.graphJSON })
    }
    return { mounted: true, value, valid: errors.length === 0, errors }
  }

  useEffect(() => {
    // 两个方法只读 form 实例与 ref，没有渲染期闭包值，注册一次即可。
    // 刻意不在 cleanup 里注册 null：容器卸载时要先同步收集一次快照（R7.3），
    // 置空会让收集结果取决于父子 cleanup 的执行顺序
    if (typeof registerApi === 'function') registerApi({ snapshot, validateAndCollect })
  }, [])

  // 卡片层的增删改都上抛 dirty。NewAndOr 内部的编辑不走 Form，捕捉不到，
  // 但容器已在「访问配置 tab」时就置 dirty（R5.1），编辑必然发生在访问之后，不漏判
  const notifyDirty = () => {
    if (typeof onConfigDirty === 'function') onConfigDirty()
  }

  if (!eventPoint) {
    return (
      <Empty
        image={Empty.PRESENTED_IMAGE_SIMPLE}
        description={t('demandReview.hint.selectEventPointForSubContract')}
      />
    )
  }

  // 左值未就绪前不渲染 NewAndOr：它挂载即 init()，左值 map 会被竞态覆盖（NewAndOr 改造点 3）
  if (leftOptions === null) {
    return (
      <div>
        <div className="c999 mb8">{t('demandReview.label.leftValueLoading')}</div>
        <Skeleton active paragraph={{ rows: 4 }} />
      </div>
    )
  }

  if (leftOptions.length === 0) {
    return (
      <Empty
        image={Empty.PRESENTED_IMAGE_SIMPLE}
        description={t('demandReview.empty.subContractRequestFields')}
      />
    )
  }

  const andOrLabels = {
    addAndCondition: t('demandReview.action.addCondition'),
    check: t('demandReview.action.checkCondition'),
    test: t('demandReview.action.testCondition'),
    descPlaceholder: t('demandReview.placeholder.unauthorizedDesc'),
  }

  const getAndOrRef = (rowKey) => {
    if (!andOrRefs.current[rowKey]) andOrRefs.current[rowKey] = { current: null }
    return andOrRefs.current[rowKey]
  }

  return (
    // R1.7：Form 的 disabled 只覆盖 Form 体系内的控件，NewAndOr 的左右值不在其中；
    // cloudweb 的 mode='view' 又只隐藏增删按钮、输入框仍可编辑。两层叠加才真正只读
    <ConfigProvider componentDisabled={!editable}>
      <Form
        form={form}
        layout="vertical"
        disabled={!editable}
        initialValues={{ [FIELD]: initialRows }}
        onValuesChange={notifyDirty}>
        <div className="c999 mb16">{t('demandReview.hint.unauthorizedConfig')}</div>
        <Form.List name={FIELD}>
          {(fields, { add, remove }) => {
            // 行下标 → field.key 的映射，供 api 方法把 rowIndex 翻成 ref
            rowKeysRef.current = fields.map((f) => f.key)
            return (
              <>
                {fields.length === 0 && (
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description={t('demandReview.empty.unauthorizedRules')}
                  />
                )}
                {fields.map((field, index) => {
                  const row = form.getFieldValue([FIELD, field.name]) || {}
                  return (
                    <Card
                      key={field.key}
                      size="small"
                      className="mb16"
                      title={`#${index + 1}`}
                      extra={
                        <Space>
                          {/* R4.3：标识由后端 / Agent 下发，人工新增的行上不存在，自然不显示 */}
                          {isAgentGeneratedRow(row) && (
                            <Tag color="blue">{t('demandReview.label.agentGenerated')}</Tag>
                          )}
                          {editable && (
                            <Button
                              type="link"
                              danger
                              size="small"
                              icon={<DeleteOutlined />}
                              onClick={() => {
                                delete andOrRefs.current[field.key]
                                remove(field.name)
                                notifyDirty()
                              }}>
                              {t('demandReview.action.removeUnauthorizedRule')}
                            </Button>
                          )}
                        </Space>
                      }>
                      {/* layout 单独覆盖成 horizontal：外层 Form 是 vertical，会让 label 独占一行、
                          control 宽 100%（antd 的 genVerticalStyle），描述框被拉满整行。
                          这里只要一个紧凑的内联输入框，且 horizontal 下 label::after 的冒号
                          不再被隐藏，正好渲染成「描述：」，不用把冒号写进文案 */}
                      <Form.Item
                        name={[field.name, 'desc']}
                        layout="horizontal"
                        label={t('demandReview.field.unauthorizedDesc')}>
                        <Input
                          allowClear
                          style={{ width: 200 }}
                          placeholder={t('demandReview.placeholder.unauthorizedDesc')}
                        />
                      </Form.Item>
                      {/* 条件本体不进 Form.Item：它由 NewAndOr 自持状态，
                          Form 里那份只作回填来源与 snapshot 的回落值。
                          「+ 添加条件」「条件校验」「测试」三个入口都由 NewAndOr 自己渲染 */}
                      {/* 刻意**不传** leftOptions，与 cloudweb 的越权配置
                          （contract-scene/Details 的 UnauthorizedRuleRow）用法保持一致：
                          左值走 NewAndOr 默认的 AttrFeatTreeSelect 树形选择器，数据源由
                          configType='BIZ_SCENE_CONTRACT' 分派到 queryFieldListAsTreeNode，
                          即本子契约所在接入点的请求字段树（带层级与类型后缀）。
                          传 leftOptions 会切到扁平 Select 分支（自定义左值模式），
                          与 NSE 侧交互不一致。
                          运算符下拉依赖树数据异步到达后的重算，见 conditionItem 的迁移改造点 10 */}
                      <NewAndOr
                        andOrRef={getAndOrRef(field.key)}
                        data={row[FIELD] || ''}
                        mode={editable ? 'edit' : 'view'}
                        configType={CONFIG_TYPE}
                        configNo={subContractCode || ''}
                        epNo={eventPoint}
                        showTips={false}
                        labels={andOrLabels}
                      />
                    </Card>
                  )
                })}
                {editable && (
                  <Button
                    type="dashed"
                    block
                    icon={<PlusOutlined />}
                    onClick={() => {
                      add({ desc: '', [FIELD]: '' })
                      notifyDirty()
                    }}>
                    {t('demandReview.action.addUnauthorizedRule')}
                  </Button>
                )}
              </>
            )
          }}
        </Form.List>
      </Form>
    </ConfigProvider>
  )
}

export default UnauthorizedConfigTab
