import { MinusCircleOutlined, PlusCircleOutlined, PlusOutlined } from '@ant-design/icons'
import { Button, Checkbox, Input, Select, Space, Modal, Form, Spin } from 'antd'
import { useEffect, useImperativeHandle, useState, useMemo, useRef } from 'react'
import { cloneDeep, debounce } from 'lodash-es'
import { Expression } from '@/components/Expression'
import { generateUUID } from '@/util'
import { convertExpressionToStr, convertStrToExpression } from '@/util/expression'
import { createFeiShuGroup, queryFeiShuGroupList, queryEmpInfo } from '@/services/monitor'
import './index.scss'

const deepClone = cloneDeep

const buildEmpOption = (emp) => {
  if (!emp) return null
  const account = emp.account || emp.empAccount || emp.empaccount || ''
  if (!account) return null
  const empCode = emp.empCode || emp.empcode || ''
  const name = emp.displayName || emp.chineseName || emp.empName || emp.name || ''
  const label = `${empCode ? `${empCode}-` : ''}${account}${name ? `(${name})` : ''}`
  return { value: account, label, emp }
}

/** 员工搜索下拉（逻辑与 demand-create-v2 抄送人一致） */
function EmpSearchSelect({ value: valueProp, mode, disabled, placeholder, onChange }) {
  const isMultiple = mode === 'multiple'
  const valueRef = useRef(valueProp)
  const [value, setValue] = useState(() =>
    isMultiple ? valueProp || [] : valueProp || undefined
  )
  const [options, setOptions] = useState([])
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    valueRef.current = valueProp
    setValue(isMultiple ? valueProp || [] : valueProp || undefined)
  }, [valueProp, isMultiple])

  // 草稿回填：先用账号本身作为 label 兜底，后续搜索命中同一账号会覆盖
  useEffect(() => {
    const selected = isMultiple
      ? (valueProp || [])
      : valueProp
        ? [valueProp]
        : []
    if (!selected.length) return
    setOptions((prev) => {
      const seen = new Set(prev.map((o) => o.value))
      const seeds = selected
        .filter((v) => !seen.has(v))
        .map((v) => ({ value: v, label: v }))
      return seeds.length ? [...prev, ...seeds] : prev
    })
  }, [valueProp, isMultiple])

  const handleSearch = useMemo(
    () =>
      debounce(async (val) => {
        const keyword = (val || '').trim()
        if (!keyword) {
          setOptions([])
          return
        }
        setSearching(true)
        try {
          const res = await queryEmpInfo(keyword)
          const list =
            res && res.code == '0'
              ? Array.isArray(res.body)
                ? res.body
                : res.body
                  ? [res.body]
                  : []
              : []
          const searchOpts = list.map(buildEmpOption).filter(Boolean)
          const selected = isMultiple
            ? valueRef.current || []
            : valueRef.current
              ? [valueRef.current]
              : []
          setOptions((prev) => {
            const map = new Map()
            prev
              .filter((o) => selected.includes(o.value))
              .forEach((o) => map.set(o.value, o))
            searchOpts.forEach((o) => map.set(o.value, o))
            return Array.from(map.values())
          })
        } finally {
          setSearching(false)
        }
      }, 500),
    [isMultiple]
  )

  useEffect(() => () => handleSearch.cancel(), [handleSearch])

  return (
    <Select
      mode={mode}
      showSearch
      allowClear
      filterOption={false}
      style={{ width: '100%' }}
      placeholder={placeholder}
      disabled={disabled}
      value={value}
      options={options}
      onSearch={handleSearch}
      notFoundContent={searching ? <Spin size="small" /> : null}
      onChange={(nextValue) => {
        valueRef.current = nextValue
        setValue(nextValue)
        onChange?.(nextValue)
      }}
    />
  )
}

let tempMetricData = []
export const Metric = (props) => {
  const { value = [], metricRef = {}, enumData = {}, type = 'edit' } = props
  const readOnly = type === 'view'
  const [data, setMetricData] = useState(value)
  useEffect(() => {
    tempMetricData = value
  }, [])

  /*
   初始一个行索引值
   1.修改或复制时，遍历下数组中的所有code，截取出数字，取出最大的，再加1
   2.新增时(数组为空)从1开始
  */
  const genInitIndex = () => {
    let maxVal = 1
    if (value.length > 0) {
      let number = []
      value.forEach((item) => {
        const max = /(\d+)$/.exec(item.code)
        if (max) {
          number.push(max[1])
        }
      })
      maxVal = number.length == 0 ? 1 : Math.max(...number) + 1
    } else {
      maxVal = 1
    }

    return maxVal
  }

  const initIndex = genInitIndex()
  const [countIndex, setCountIndex] = useState(initIndex)
  const [fsModalOpen, setFsModalOpen] = useState(false)
  const [fsForm] = Form.useForm()
  const [fsGroupOptions, setFsGroupOptions] = useState(enumData.allFSGroup || [])
  const [fsTarget, setFsTarget] = useState(null) // { rowIndex, alertIndex }

  useEffect(() => {
    setFsGroupOptions(enumData.allFSGroup || [])
  }, [enumData.allFSGroup])

  useImperativeHandle(metricRef, () => ({
    getData: () => {
      return tempMetricData
    },
  }))

  const metricOpt = (optType, index) => {
    if (readOnly) return
    let tempdata = deepClone(tempMetricData)
    if (optType == 'add') {
      tempdata.push({
        alertConfigs: [],
        cacheKey: [],
        code: `M${countIndex}`,
        condition: '',
        name: '',
        visible: true,
      })
      setMetricData(tempdata)
      setCountIndex(countIndex + 1)
    } else if (optType == 'del') {
      tempdata.splice(index, 1)
      setMetricData(tempdata)
    } else if (optType == 'copy') {
      const copydata = deepClone(tempdata[index])
      copydata.code = `M${countIndex}`
      tempdata.splice(index + 1, 0, copydata)
      setMetricData(tempdata)
      setCountIndex(countIndex + 1)
    }
    tempMetricData = tempdata
  }
  const expressChange = (exprData, index) => {
    tempMetricData[index].condition = convertExpressionToStr(exprData)
  }
  const groupNotionSearch = (inputValue, option) => {
    if (option.label.indexOf(inputValue) > -1) {
      return true
    }
    return false
  }
  const baseChange = (key, index, val) => {
    tempMetricData[index][key] = val
    setMetricData(deepClone(tempMetricData))
  }
  const repetOpt = (optType, rowIndex, catchIndex, val) => {
    if (readOnly) return
    let tempdata = deepClone(tempMetricData)
    if (!tempdata[rowIndex].cacheKey) {
      tempdata[rowIndex].cacheKey = []
    }
    if (optType == 'add') {
      tempdata[rowIndex].cacheKey.push('')
    } else if (optType == 'del') {
      tempdata[rowIndex].cacheKey.splice(catchIndex, 1)
    } else if (optType == 'change') {
      tempdata[rowIndex].cacheKey[catchIndex] = val
      tempMetricData = tempdata
      return
    }
    setMetricData(tempdata)
    tempMetricData = tempdata
  }
  const alarmOpt = (optType, rowIndex, alarmIndex, key, val) => {
    if (readOnly && optType !== 'change') return
    let tempdata = deepClone(tempMetricData)
    if (!tempdata[rowIndex].alertConfigs) {
      tempdata[rowIndex].alertConfigs = []
    }
    if (optType == 'add') {
      tempdata[rowIndex].alertConfigs.push({
        alertConditions: [{ type: 'GTE_10AVERAGE', nparam: '', xparam: '' }],
        owner: '',
        accounts: [],
        level: '',
        chatGroups: [],
        frequency: 'FIVE_MINUTE',
        timeRange: [],
      })
    } else if (optType == 'del') {
      tempdata[rowIndex].alertConfigs.splice(alarmIndex, 1)
    } else if (optType == 'change') {
      if (readOnly) return
      tempdata[rowIndex].alertConfigs[alarmIndex][key] = val
      tempMetricData = tempdata
      return
    }
    setMetricData(tempdata)
    tempMetricData = tempdata
  }

  const containerOpt = (optType, rowIndex, alarmIndex, containerIndex, key, val) => {
    if (readOnly && optType !== 'change') return
    let tempdata = deepClone(tempMetricData)
    if (optType == 'add') {
      if (containerIndex != undefined) {
        tempdata[rowIndex].alertConfigs[alarmIndex].alertConditions.splice(containerIndex + 1, 0, {
          type: 'GTE_10AVERAGE',
          nparam: '',
          xparam: '',
        })
      } else {
        tempdata[rowIndex].alertConfigs[alarmIndex].alertConditions.push({
          type: 'GTE_10AVERAGE',
          nparam: '',
          xparam: '',
        })
      }
    } else if (optType == 'del') {
      tempdata[rowIndex].alertConfigs[alarmIndex].alertConditions.splice(containerIndex, 1)
    } else if (optType == 'change') {
      if (readOnly) return
      tempdata[rowIndex].alertConfigs[alarmIndex].alertConditions[containerIndex][key] = val
      tempMetricData = tempdata
      return
    }
    setMetricData(tempdata)
    tempMetricData = tempdata
  }

  const renderAlarm = (rowIndex, alertConfigs) => {
    const view = alertConfigs?.map((item, alertIndex) => {
      const { alertConditions, accounts, level, frequency, timeRange, owner, chatGroups } = item
      const alarmView = (
        <>
          <div className="flex mb20px items-center">
            <div className="w80 text-center">条件：</div>
            <div className="w-full box-border border border-gray-300 p-[-5px]">
              {alertConditions?.map((containerItem, containerIndex) => {
                return (
                  <div
                    className="flex relative mb20px condition-row"
                    key={`container_${generateUUID()}`}>
                    <Input
                      defaultValue="类型"
                      disabled
                      style={{
                        width: '60px',
                        backgroundColor: '#d2d2d2 !important',
                      }}
                    />
                    <Select
                      style={{ width: '30%', marginRight: '20px' }}
                      defaultValue={containerItem.type}
                      options={enumData.alertConditionType}
                      disabled={readOnly}
                      onChange={(v) =>
                        containerOpt('change', rowIndex, alertIndex, containerIndex, 'type', v)
                      }></Select>
                    <Input
                      addonBefore="N"
                      defaultValue={containerItem.nparam}
                      disabled={readOnly}
                      onChange={(e) =>
                        containerOpt(
                          'change',
                          rowIndex,
                          alertIndex,
                          containerIndex,
                          'nparam',
                          e.target.value
                        )
                      }
                      style={{ width: '20%', marginRight: '20px' }}
                    />
                    <Input
                      addonBefore="X"
                      defaultValue={containerItem.xparam}
                      disabled={readOnly}
                      onChange={(e) =>
                        containerOpt(
                          'change',
                          rowIndex,
                          alertIndex,
                          containerIndex,
                          'xparam',
                          e.target.value
                        )
                      }
                      style={{ width: '20%', marginRight: '20px' }}
                    />
                    {!readOnly && (
                      <Space>
                        <PlusCircleOutlined
                          onClick={() => containerOpt('add', rowIndex, alertIndex, containerIndex)}
                          className="dynamic-add-button"
                        />
                        <MinusCircleOutlined
                          onClick={() => containerOpt('del', rowIndex, alertIndex, containerIndex)}
                          className="dynamic-delete-button"
                        />
                      </Space>
                    )}
                  </div>
                )
              })}

              {!readOnly && (
                <Button type="dashed" onClick={() => containerOpt('add', rowIndex, alertIndex)}>
                  新增条件
                </Button>
              )}
            </div>
          </div>
          <div className="flex mb20px items-center">
            <div className="w80 text-center">Owner：</div>
            <div className="w100%">
              <EmpSearchSelect
                value={owner}
                disabled={readOnly}
                placeholder="输入域账户名搜索"
                onChange={(v) => alarmOpt('change', rowIndex, alertIndex, 'owner', v)}
              />
            </div>
          </div>
          <div className="flex mb20px items-center">
            <div className="w80 text-center">通知：</div>
            <div className="w100%">
              <EmpSearchSelect
                mode="multiple"
                value={accounts}
                disabled={readOnly}
                placeholder="输入域账户名搜索"
                onChange={(v) => alarmOpt('change', rowIndex, alertIndex, 'accounts', v)}
              />
            </div>
          </div>
          <div className="flex mb20px items-center">
            <div className="w80 text-center">群通知：</div>
            <div className="w100%">
              <div className="flex items-center">
                <Select
                  showSearch
                  filterOption={groupNotionSearch}
                  mode="multiple"
                  style={{ flex: 1, minWidth: 0, marginRight: 8 }}
                  options={fsGroupOptions}
                  value={chatGroups || []}
                  disabled={readOnly}
                  onChange={(v) => {
                    alarmOpt('change', rowIndex, alertIndex, 'chatGroups', v)
                    setMetricData(deepClone(tempMetricData))
                  }}></Select>
                {!readOnly && (
                  <Button
                    style={{ whiteSpace: 'nowrap' }}
                    onClick={() => {
                      setFsTarget({ rowIndex, alertIndex })
                      setFsModalOpen(true)
                    }}
                    type="primary">
                    新建群聊
                  </Button>
                )}
              </div>
            </div>
          </div>
          <div className="flex mb20px items-center">
            <div className="w80 text-center">告警等级：</div>
            <div className="w100%">
              <Select
                style={{ width: '100%' }}
                options={enumData?.alertLevel}
                defaultValue={level + '' || []}
                disabled={readOnly}
                onChange={(v) => alarmOpt('change', rowIndex, alertIndex, 'level', v)}></Select>
            </div>
          </div>

          <div className="flex mb20px items-center">
            <div className="w80 text-center">通知频率：</div>
            <div className="w100%">
              <Select
                style={{ width: '100%' }}
                options={enumData.alertFrequency}
                defaultValue={frequency || 'FIVE_MINUTE'}
                disabled={readOnly}
                onChange={(v) => alarmOpt('change', rowIndex, alertIndex, 'frequency', v)}></Select>
            </div>
          </div>
          <div className="flex items-center">
            <div className="w80 text-center">通知时段：</div>
            <div className="w100%">
              <Select
                mode="multiple"
                style={{ width: '100%' }}
                options={enumData.alertTimeRange}
                defaultValue={timeRange || []}
                disabled={readOnly}
                onChange={(v) => alarmOpt('change', rowIndex, alertIndex, 'timeRange', v)}></Select>
            </div>
          </div>
        </>
      )
      return (
        <div className="flex mb20px borderD9D9D9" key={`alarm_${rowIndex}_${alertIndex}`}>
          <div className="w90% left p20">{alarmView}</div>
          {!readOnly && (
            <div className="w10% flex items-center justify-center">
              <Button type="primary" danger onClick={() => alarmOpt('del', rowIndex, alertIndex)}>
                删除
              </Button>
            </div>
          )}
        </div>
      )
    })
    return view
  }
  const renderMetric = () => {
    const view = data.map((item, index) => {
      const { name, visible, condition, cacheKey = [], alertConfigs = [] } = item
      const formatCondit = convertStrToExpression(condition)
      const listView = (
        <>
          <div className="flex mb20px items-center">
            <div className="w70 text-center">名称：</div>
            <div className={`w95%`}>
              <Input
                defaultValue={name}
                disabled={readOnly}
                onChange={(e) => baseChange('name', index, e.target.value)}
              />
            </div>
          </div>
          <div className="flex mb20px items-center">
            <div className="w70 text-center">设置：</div>
            <div className="w95%">
              <Checkbox
                defaultChecked={visible}
                disabled={readOnly}
                onChange={(e) => baseChange('visible', index, e.target.checked)}>
                默认展示
              </Checkbox>
            </div>
          </div>
          <div className="flex mb20px items-center">
            <div className="w70 text-center">指标：</div>
            <div className="w95% p20 borderD9D9D9">
              <Expression
                key={`condition_${item.code}`}
                value={formatCondit}
                onChange={(exp_data) => {
                  expressChange(exp_data, index)
                }}
                name={`${item.code}`}
                type={readOnly ? 'view' : 'add'}
              />
            </div>
          </div>
          <div className="flex mb20px items-center">
            <div className="w70 text-center">去重：</div>
            <div className="w95% borderD9D9D9 p20">
              {cacheKey?.map((repetItem, repetIndex) => {
                return (
                  <div key={`cacheKey_${generateUUID()}`} className="flex mb10 items-center">
                    <div className="">值表达式：</div>
                    <div className="w50% mr20">
                      <Input
                        defaultValue={repetItem}
                        disabled={readOnly}
                        onChange={(e) => repetOpt('change', index, repetIndex, e.target.value)}
                      />
                    </div>
                    {!readOnly && (
                      <div>
                        <Button
                          type="primary"
                          danger
                          onClick={() => repetOpt('del', index, repetIndex)}>
                          删除
                        </Button>
                      </div>
                    )}
                  </div>
                )
              })}
              {!readOnly && (
                <Button type="dashed" onClick={() => repetOpt('add', index)} icon={<PlusOutlined />}>
                  新增值表达式
                </Button>
              )}
            </div>
          </div>
          <div className="flex items-center">
            <div className="w70 text-center">报警：</div>
            <div className="w95% borderD9D9D9 p20">
              {renderAlarm(index, alertConfigs)}
              {!readOnly && (
                <Button type="dashed" onClick={() => alarmOpt('add', index)}>
                  新增报警
                </Button>
              )}
            </div>
          </div>
        </>
      )
      return (
        <div
          className="flex mb20px borderD9D9D9"
          style={{ borderColor: '#565656' }}
          key={`${item.code}`}>
          <div className="w90% left p20" style={{ borderRightColor: '#565656' }}>
            {listView}
          </div>
          {!readOnly && (
            <div className="w10% flex items-center justify-center p20">
              <Space>
                <Button type="primary" danger onClick={() => metricOpt('del', index)}>
                  删除
                </Button>
                <Button type="primary" onClick={() => metricOpt('copy', index)}>
                  复制
                </Button>
              </Space>
            </div>
          )}
        </div>
      )
    })
    return view
  }
  return (
    <div className="metric-container">
      {renderMetric()}
      {!readOnly && (
        <Button className="" type="primary" onClick={() => metricOpt('add')}>
          新增指标
        </Button>
      )}
      <Modal
        title="新建飞书群聊"
        open={fsModalOpen}
        onCancel={() => {
          setFsModalOpen(false)
          setFsTarget(null)
          fsForm.resetFields()
        }}
        onOk={async () => {
          const values = await fsForm.validateFields()
          const groupId = (values.groupId || '').trim()
          const groupName = (values.groupName || '').trim()
          const res = await createFeiShuGroup({
            groupId,
            groupName,
          })
          if (res?.code === '0') {
            const refresh = await queryFeiShuGroupList()
            const feishuGroups = (refresh?.body || []).map((g) => ({
              value: g.groupId,
              label: g.groupName || g.groupId,
            }))
            if (!feishuGroups.find((g) => g.value === groupId)) {
              feishuGroups.push({ value: groupId, label: groupName || groupId })
            }
            setFsGroupOptions(feishuGroups)

            if (fsTarget) {
              const { rowIndex, alertIndex } = fsTarget
              const tempdata = deepClone(tempMetricData)
              const alertCfg = tempdata?.[rowIndex]?.alertConfigs?.[alertIndex]
              if (alertCfg) {
                const current = alertCfg.chatGroups || []
                alertCfg.chatGroups = current.includes(groupId)
                  ? current
                  : [...current, groupId]
                tempMetricData = tempdata
                setMetricData(tempdata)
              }
            }

            setFsModalOpen(false)
            setFsTarget(null)
            fsForm.resetFields()
          }
        }}>
        <Form form={fsForm} layout="vertical">
          <Form.Item
            name="groupId"
            label="群ID"
            rules={[{ required: true, message: '请输入群ID' }]}>
            <Input placeholder="请输入群ID" />
          </Form.Item>
          <Form.Item
            name="groupName"
            label="群名称"
            rules={[{ required: true, message: '请输入群名称' }]}>
            <Input placeholder="请输入群名称" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default Metric
