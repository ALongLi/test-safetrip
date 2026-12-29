import React from 'react'
import { Button, Form, Input } from 'antd'
import { CloseOutlined, PlusOutlined } from '@ant-design/icons'
import { t } from '@/views/demand-create-v2/locale'

/**
 * 「其他输入组」（需求 4.5 ~ 4.8），对应原型 `Ci`
 *
 * **术语说明**：本版「supplement」指的是**可增删多条的输入组**，而不再是上一版的「单个补充文本框」，
 * 值类型随之由 `string` 变为 `string[]`。`helpers.js` 的 `supplementLogic` 键名刻意保留未改名——
 * 它描述的是**触发条件**（`triggerValue` + `matchMode`：本字段的值包含 / 等于「其他」占位），
 * 而触发条件在本版完全没变，改名只会连带改四个函数的调用点，没有行为收益。
 * 用户可见文案已统一改用「其他输入组」（locale key `otherGroup*`），避免术语与代码命名对不上。
 *
 * 实现要点：
 * - 基于 `Form.List` 而非受控数组组件：值天然是数组，与 `string[]` 吻合；
 *   `buildPaymentChannelInitValues` 下发 `{ [扁平键]: ['Account Updater', ...] }` 即完成回填，
 *   组件内部不需要再同步一份 state；增删行直接用 `add('')` / `remove(name)`
 * - `name` 是 `getSupplementFormName(module, fieldName, 'other')` 产出的**扁平字符串**
 *   （如 `cardPaymentChannel_basicAbility__other`），`Form.List` 视其为单段路径；
 *   它不是后端的键，故刻意不放进 `cardPaymentChannel` 命名空间
 * - 「至少一条非空」是**列表级**校验（`getPaymentSupplementRules` 的产物），
 *   错误态由 `<Form.ErrorList errors={errors} />` 渲染在虚线容器内
 * - 每行固定纯 `Input`：不做候选建议下拉。候选词里有四条与 `BASIC_ABILITY_OPTIONS`
 *   的标准枚举重叠，用户从下拉选走就会把本应以码值提交的能力写成自由文本
 * - 不持有 form 实例（`Form.List` 自己从 Form context 取）
 *
 * @param {object} props
 * @param {string} props.name 扁平表单键，见 getSupplementFormName
 * @param {Array} [props.rules] 列表级校验规则，来自 getPaymentSupplementRules
 * @param {boolean} [props.disabled] 整组只读（提交中 / 不可编辑态）
 */
function OtherInputList({ name, rules, disabled }) {
  const placeholder = t('demandCreate.payChannel.otherItemPlaceholder')
  const removeLabel = t('demandCreate.payChannel.otherGroupRemove')

  return (
    <Form.List name={name} rules={rules}>
      {(fields, { add, remove }, { errors }) => (
        <div className="p12 mb8" style={{ border: '1px dashed #d9d9d9', borderRadius: 6 }}>
          <div className="df aic jcsb mb8">
            <span className="c999">{t('demandCreate.payChannel.otherGroupLabel')}</span>
            <Button
              type="link"
              size="small"
              icon={<PlusOutlined />}
              disabled={disabled}
              onClick={() => add('')}>
              {t('demandCreate.payChannel.otherGroupAdd')}
            </Button>
          </div>
          {/* 空态：零行时给一个整宽入口，避免只剩右上角一个小链接 */}
          {/* 文案自带「+」，故不叠加 PlusOutlined，避免出现两个加号 */}
          {fields.length === 0 && (
            <Button type="dashed" block disabled={disabled} onClick={() => add('')}>
              {t('demandCreate.payChannel.otherGroupEmpty')}
            </Button>
          )}
          {fields.map((field) => (
            // key 只给外层容器；Form.Item 显式只取 name，不展开 field（field 含 key，
            // 展开会把 key 一并传进 Form.Item，语义上该 key 属于这一行的容器）
            <div className="df aic mb8" key={field.key}>
              <div style={{ flex: 1 }}>
                <Form.Item name={field.name} noStyle>
                  <Input placeholder={placeholder} disabled={disabled} />
                </Form.Item>
              </div>
              <Button
                type="text"
                icon={<CloseOutlined />}
                title={removeLabel}
                aria-label={removeLabel}
                disabled={disabled}
                onClick={() => remove(field.name)}
              />
            </div>
          ))}
          <Form.ErrorList errors={errors} />
        </div>
      )}
    </Form.List>
  )
}

export default OtherInputList
