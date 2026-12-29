import React from 'react'
import { Form, Input, Button, Row, Col } from 'antd'
import { DeleteOutlined } from '@ant-design/icons'
import { canRemoveCoupon } from '@/views/demand-create-v2/helpers'
import { t } from '@/views/demand-create-v2/locale'

// 区块标题：沿用评审页 / 创建页「文档解析字段」那一行的 inline style
const sectionTitleStyle = {
  fontSize: 16,
  color: '#000',
  borderTop: '1px solid #f0f0f0',
  paddingTop: 16,
}

/**
 * 券信息多组录入（需求 7.1 ~ 7.6）
 * 仅在「需求类型」为政府补贴时由父级条件渲染；表单值挂在 Form.List name="couponInfos"，
 * 不持有 form 实例（Form.List 自己从 Form context 取），父级通过
 * buildCouponInfosPayload / normalizeCouponInfos 完成提交与回填
 * @param {object} props
 * @param {boolean} [props.disabled] 整块只读（提交中 / 不可编辑态）
 */
function CouponInfoList({ disabled }) {
  return (
    <>
      <div className="mb12" style={sectionTitleStyle}>
        {t('demandCreate.coupon.sectionTitle')}
      </div>
      <Form.List name="couponInfos" initialValue={[{}]}>
        {(fields, { add, remove }) => (
          <>
            {fields.map((field) => (
              <Row gutter={16} key={field.key}>
                <Col span={10}>
                  <Form.Item
                    name={[field.name, 'couponId']}
                    label={t('demandCreate.coupon.couponId')}
                    rules={[
                      { required: true, message: t('demandCreate.coupon.couponIdRequired') },
                    ]}>
                    <Input
                      maxLength={64}
                      disabled={disabled}
                      placeholder={t('demandCreate.placeholder.input')}
                    />
                  </Form.Item>
                </Col>
                <Col span={10}>
                  <Form.Item
                    name={[field.name, 'description']}
                    label={t('demandCreate.coupon.description')}
                    rules={[
                      { required: true, message: t('demandCreate.coupon.descriptionRequired') },
                    ]}>
                    <Input
                      maxLength={200}
                      disabled={disabled}
                      placeholder={t('demandCreate.placeholder.input')}
                    />
                  </Form.Item>
                </Col>
                <Col span={4} className="df aic">
                  {/* 仅剩一组时禁用删除，保证至少保留一组录入行（需求 7.6） */}
                  <Button
                    type="text"
                    icon={<DeleteOutlined />}
                    title={t('demandCreate.coupon.remove')}
                    aria-label={t('demandCreate.coupon.remove')}
                    disabled={disabled || !canRemoveCoupon(fields.length)}
                    onClick={() => remove(field.name)}
                  />
                </Col>
              </Row>
            ))}
            {/* 文案自带「+」，故不再叠加 PlusOutlined，避免出现两个加号 */}
            <Button type="dashed" block disabled={disabled} onClick={() => add({})}>
              {t('demandCreate.coupon.add')}
            </Button>
          </>
        )}
      </Form.List>
    </>
  )
}

export default CouponInfoList
