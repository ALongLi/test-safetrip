import React, { useEffect, useState, useRef } from 'react'
import { Input, Select, Button, Tag, Table, Space } from 'antd'
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons'
import { t } from '@/views/demand-review/locale'
// 校验规则与枚举值维护两列复用 NSE 字段表的搬运层（见 SceneFieldTable 目录）：
// 「校验规则」从旧的校验器平铺（ReviewPanel/ValidatorInput）改为 IF/ELSE 分支，
// 「枚举值维护」是本期新增列。入参表其余部分（操作类型 / 字段路径 / 确认进度）是
// 平台特有的，NSE 侧没有，故只换列、不整表替换
import EnumValueMaintain from '@/views/demand-review/components/SceneFieldTable/EnumValueMaintain'
import ValidatorBranch from '@/views/demand-review/components/SceneFieldTable/ValidatorBranch'
import { processOutputValidators } from '@/views/demand-review/components/SceneFieldTable/normalize'
import { getOperatorsV2, queryFieldListAsTree } from '@/components/NewAndOr/util/attrFeature'
import { getFieldTypeEnum } from '@/services/nse-biz-scene'

// 样式沿用 ReviewPanel/index.scss 与 index.ctc.css，本组件只在 ReviewPanel 子树内渲染

export function flattenFields(fields, acc) {
  const out = acc || []
  if (!Array.isArray(fields)) return out
  fields.forEach((f) => {
    out.push(f)
    if (Array.isArray(f.children) && f.children.length > 0) flattenFields(f.children, out)
  })
  return out
}

/**
 * 字段类型下拉的兜底值
 *
 * 正常走 getFieldTypeEnum（与出参表同一个来源，见 SceneFieldTable/EditTableScene 的
 * 「类型」列），接口不可用时才用这份。取值与 api.json 的
 * FieldNodeRequest.type 描述逐字对齐：Boolean / Integer / Float / String / Map /
 * List<Boolean> / List<Integer> / List<Float> / List<String> / List<Map>。
 *
 * 原先这里写死的是 String / Number / Boolean / Map / List——其中 Number 与 List
 * 后端枚举里根本没有（FieldNode.type 为 BOOLEAN / INTEGER / FLOAT / STRING / MAP /
 * LIST_*），选中后下发的是后端不认的值，且与出参表的下拉对不上
 */
const FIELD_TYPE_FALLBACK = [
  'Boolean',
  'Integer',
  'Float',
  'String',
  'Map',
  'List<Boolean>',
  'List<Integer>',
  'List<Float>',
  'List<String>',
  'List<Map>',
].map((v) => ({ value: v, label: v }))

function opTypeLabel(v) {
  return v === 'ADD' ? t('demandReview.opType.add') : t('demandReview.opType.update')
}

function SubContractCheckTable({
  tabKey,
  subContractCode,
  eventPoint,
  fields,
  editable,
  validatorList,
  registerApi,
  onFieldsDirty,
}) {
  const keyRef = useRef(0)
  const [rows, setRows] = useState(() =>
    flattenFields(fields).map((f) => ({
      ...f,
      _key: `f_${keyRef.current++}`,
    }))
  )
  const [confirmed, setConfirmed] = useState({})
  // ValidatorBranch 的条件编辑器依赖左值树与运算符全量表，按子契约拉一次。
  // 入参固定 validateType = REQUEST；withAppId / isDraft 与 NSE 侧一致
  // （放开非 eventBody 的 appid、以及本次草稿里新增的字段）
  const [operResult, setOperResult] = useState({})
  const [attrResult, setAttrResult] = useState({ map: {}, list: [] })
  // 字段类型下拉：与出参表同一个来源，保证两个 tab 的可选类型一致
  const [fieldTypeOptions, setFieldTypeOptions] = useState(FIELD_TYPE_FALLBACK)

  useEffect(() => {
    let alive = true
    getFieldTypeEnum()
      .then((res) => {
        if (!alive) return
        const body = res && res.code == '0' ? res.body : null
        if (Array.isArray(body) && body.length > 0) {
          // 出参表的映射是 { label: item.value, value: item.value }，这里保持一致
          setFieldTypeOptions(body.map((item) => ({ value: item.value, label: item.value })))
        }
      })
      .catch(() => {
        // 拉不到就留着兜底值，不让下拉变空
      })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    let alive = true
    const init = async () => {
      const oper = await getOperatorsV2()
      const attr = await queryFieldListAsTree({
        masterDecisionFlowNo: '',
        replaceConfigMark: false,
        validateType: 'REQUEST',
        epNo: eventPoint,
        withAppId: true,
        isDraft: true,
        configNo: subContractCode,
      })
      if (!alive) return
      setOperResult(oper)
      setAttrResult(attr)
    }
    init()
    return () => {
      alive = false
    }
  }, [eventPoint, subContractCode])

  const confirmedCount = Object.keys(confirmed).filter((k) => confirmed[k]).length
  const total = rows.length

  const updateRow = (key, field, val) => {
    setRows((prev) => prev.map((r) => (r._key === key ? { ...r, [field]: val } : r)))
  }

  const removeRow = (key) => {
    setRows((prev) => prev.filter((r) => r._key !== key))
    setConfirmed((prev) => {
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  const addRow = () => {
    const _key = `m_${keyRef.current++}`
    setRows((prev) => [
      ...prev,
      {
        _key,
        name: '',
        path: '',
        type: 'String',
        required: false,
        desc: '',
        remark: '',
        opType: 'ADD',
        validatorConfigList: [],
        enumConfig: [],
        validateBranches: [],
      },
    ])
  }

  const confirmRow = (key) => setConfirmed((prev) => ({ ...prev, [key]: true }))

  const confirmAll = () => {
    const map = {}
    rows.forEach((r) => {
      map[r._key] = true
    })
    setConfirmed(map)
  }

  // 把行数据收敛成提交体需要的 fields 形状（剔除 _key 等本地字段）
  const toFieldPayload = (list) =>
    list.map((r) => ({
      name: r.name,
      path: r.path,
      type: r.type,
      required: r.required,
      desc: r.desc,
      remark: r.remark,
      opType: r.opType,
      validatorConfigList: r.validatorConfigList || [],
      // 本期新增：枚举值维护与 IF/ELSE 校验分支
      enumConfig: r.enumConfig || [],
      validateBranches: r.validateBranches || [],
    }))
  /**
   * 提交体用的字段树
   *
   * 走搬运层的 processOutputValidators 把 validateBranches[i].expressionJson 统一成字符串
   * （后端要串），不另写一份转换；它同时会把字段级遗留的 validatorConfigList 置空数组
   * （校验规则已迁到 validateBranches）。
   *
   * 但它还会产出 validate / validatorConfigs 两个键——那是 cloudweb 表格的前端态，
   * 本仓的 FieldNodeRequest 没有这两个字段（只有 nodeId / configNo / validateBranches /
   * enumConfig / name / path / type / required / desc / remark / rule / opType /
   * accessRemark / validatorConfigList / children），下发未声明的键有被反序列化拒绝的风险，
   * 故在出口剥掉
   */
  const collectFields = () =>
    processOutputValidators(toFieldPayload(rows)).map((f) => {
      const { validate, validatorConfigs, ...rest } = f
      return rest
    })

  /**
   * 入参字段相对「进入页面时的值」是否有实质改动，用于「修改原因」的显隐与必填。
   *
   * 这些值只活在本组件内部 state、不回写 agents，ReviewPanel 的基线深比较看不到，
   * 所以必须由这里告诉它。
   * 原先是在增删改时上抛一个只增不减的标记——「新增一行又删掉」会永久留痕，
   * 修改原因的输入框再也撤不掉，故改成每次 rows 变化后与初值做一次真实比较。
   * 比较用 collectFields 的产物（已剔除 _key 等本地字段），两侧同一口径
   */
  const initialFieldsRef = useRef(null)
  useEffect(() => {
    // 初值在挂载时定死一次；rows 的初始化与它同源，故这里直接取当次的 collectFields
    if (initialFieldsRef.current === null) {
      initialFieldsRef.current = JSON.stringify(collectFields())
      return
    }
    if (typeof onFieldsDirty !== 'function') return
    onFieldsDirty(JSON.stringify(collectFields()) !== initialFieldsRef.current)
  }, [rows])

  // 「批量确认并发布」已挪到 SubContractTabs 外层（要和越权、一致率配置一起发布），
  // 本组件只对外暴露取值与确认两个动作，不再自己持有发布按钮与 loading。
  // 每渲染回写：collectFields 闭包里的 rows 必须是当次渲染的值
  const apiRef = useRef(null)
  apiRef.current = { collectFields, confirmAll }
  useEffect(() => {
    // 单参注册，与两个配置 tab 的 registerApi 同款；
    // 刻意不在 cleanup 里注销——外层按钮在 tab 容器上，读 api 时本组件可能已被 Tabs 卸载
    if (typeof registerApi === 'function') {
      registerApi({
        collectFields: () => apiRef.current.collectFields(),
        confirmAll: () => apiRef.current.confirmAll(),
      })
    }
  }, [])

  const columns = [
    {
      title: t('demandReview.column.opType'),
      dataIndex: 'opType',
      width: 96,
      render: (v, r) => (
        // editable ? (
        //   <Select
        //     size="small"
        //     value={r.opType === 'ADD' ? 'ADD' : 'UPDATE'}
        //     options={OP_TYPE_OPTIONS}
        //     style={{ width: 80 }}
        //     onChange={(val) => updateRow(r._key, 'opType', val)}
        //   />
        // ) :
        <span>{opTypeLabel(v)}</span>
      ),
    },
    {
      title: t('demandReview.column.name'),
      dataIndex: 'name',
      width: 130,
      render: (v, r) =>
        editable && r.opType === 'ADD' ? (
          <Input
            size="small"
            value={v || ''}
            onChange={(e) => updateRow(r._key, 'name', e.target.value)}
          />
        ) : (
          <span>{v || '-'}</span>
        ),
    },
    {
      title: t('demandReview.column.path'),
      dataIndex: 'path',
      width: 180,
      render: (v, r) => (
        // editable && r.opType === 'ADD' ?
        <Input
          size="small"
          value={v || ''}
          onChange={(e) => updateRow(r._key, 'path', e.target.value)}
        />
      ),

      // : (
      //   <span>{v || '-'}</span>
      // ),
    },
    {
      title: t('demandReview.column.type'),
      dataIndex: 'type',
      width: 110,
      render: (v, r) =>
        editable && r.opType === 'ADD' ? (
          <Select
            size="small"
            showSearch
            value={v || undefined}
            options={fieldTypeOptions}
            // List<Boolean> 这类取值比原来的 100px 长，放宽避免截断
            style={{ width: 130 }}
            placeholder={t('demandReview.column.type')}
            onChange={(val) => updateRow(r._key, 'type', val)}
          />
        ) : (
          <span>{v || '-'}</span>
        ),
    },
    {
      title: t('demandReview.column.required'),
      dataIndex: 'required',
      width: 90,
      render: (v, r) =>
        editable ? (
          <Select
            size="small"
            value={v === true}
            options={[
              { value: true, label: t('demandReview.label.yes') },
              { value: false, label: t('demandReview.label.no') },
            ]}
            style={{ width: 70 }}
            onChange={(val) => updateRow(r._key, 'required', val)}
          />
        ) : (
          <span>{v === true ? t('demandReview.label.yes') : t('demandReview.label.no')}</span>
        ),
    },
    {
      title: t('demandReview.column.desc'),
      dataIndex: 'desc',
      width: 160,
      render: (v, r) =>
        editable ? (
          <Input
            size="small"
            value={v || ''}
            onChange={(e) => updateRow(r._key, 'desc', e.target.value)}
          />
        ) : (
          <span>{v || '-'}</span>
        ),
    },
    {
      title: t('demandReview.column.enumRemark'),
      dataIndex: 'remark',
      width: 180,
      render: (v, r) =>
        editable ? (
          <Input
            size="small"
            value={v || ''}
            onChange={(e) => updateRow(r._key, 'remark', e.target.value)}
          />
        ) : (
          <span>{v || '-'}</span>
        ),
    },
    {
      title: t('demandReview.column.enumConfig'),
      dataIndex: 'enumConfig',
      width: 300,
      render: (v, r) => (
        <EnumValueMaintain
          value={r.enumConfig}
          type={editable ? 'edit' : 'view'}
          // 这几种类型不提供枚举值编辑（与 NSE 侧同口径）
          disabled={[
            'Map',
            'List<Boolean>',
            'List<Integer>',
            'List<Float>',
            'List<String>',
            'List<Map>',
          ].includes(r && r.type)}
          fieldName={r && r.name}
          fieldDesc={r && r.desc}
          onChange={(enumConfig) => updateRow(r._key, 'enumConfig', enumConfig)}
        />
      ),
    },
    {
      title: t('demandReview.column.validatorRule'),
      dataIndex: 'validateBranches',
      width: 900,
      render: (v, r) => (
        // 校验规则改为 IF/ELSE 分支：每个分支 = 生效条件 + 校验类型（枚举 / 格式 / 无固定格式），
        // DEFAULT 分支默认存在且不可删，自上而下命中第一个满足条件的分支即短路。
        // 条件表达式组件与越权校验复用同一套（ValidatorBranch 内部走 AndOrConfig）
        //
        // 必须给一个确定的 minWidth：本表是 scroll={{ x: 'max-content' }}（按内容定宽），
        // 而条件列表的容器在 ValidatorBranch.scss 里是 `width: 100% !important`，
        // 父级宽度不确定时它会塌成 min-content，左值/运算符/右值 随之换行竖排。
        // NSE 侧的出参表没这个问题，因为那张表是 scroll={{ x: 1600 }} 的定宽。
        // 旧的 ValidatorInput 当时也是靠 minWidth 包一层才正常
        <div style={{ minWidth: 880 }}>
          <ValidatorBranch
            label=""
            level={1}
            mode={editable ? 'edit' : 'view'}
            attrList={attrResult.list || []}
            attrResult={attrResult}
            operResult={operResult}
            masterDecisionFlowNo=""
            recordId={r._key}
            validateBranches={r.validateBranches || []}
            validatorList={validatorList}
            epNo={eventPoint}
            configNo={subContractCode}
            validateType="REQUEST"
            parentPath={r.path}
            draftFields={rows}
            onChange={(nextBranches) => updateRow(r._key, 'validateBranches', nextBranches)}
          />
        </div>
      ),
    },
    {
      title: t('demandReview.column.operation'),
      width: 150,
      render: (_, r) => (
        <Space>
          {editable && (
            <Button
              size="small"
              type="text"
              icon={<DeleteOutlined />}
              onClick={() => removeRow(r._key)}
            />
          )}
        </Space>
      ),
    },
  ]

  return (
    <div className="inner-card mb16">
      <div className="df aic jcsb mb8">
        <div className="df aic">
          <span className="fw500 mr8">{t('demandReview.section.subContractCheck')}</span>
          <Tag color="blue">{subContractCode}</Tag>
          <span className="field-hint">{t('demandReview.hint.subContractFields')}</span>
        </div>
        {editable && (
          <Space>
            <Button size="small" icon={<PlusOutlined />} onClick={addRow}>
              {t('demandReview.action.addFieldManually')}
            </Button>
          </Space>
        )}
      </div>
      <div className="field-hint mb8">
        {t('demandReview.label.confirmedProgress', [confirmedCount, total, eventPoint || ''])}
      </div>
      <Table
        size="small"
        rowKey="_key"
        pagination={false}
        dataSource={rows}
        columns={columns}
        scroll={{ x: 'max-content' }}
        childrenColumnName="__noChildren"
      />
    </div>
  )
}

export default SubContractCheckTable
