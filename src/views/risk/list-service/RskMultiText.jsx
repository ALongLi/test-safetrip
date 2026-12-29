import { ProFormGroup } from '@ant-design/pro-form'
import { Col, Input, Row } from 'antd'

export default function RskMultiText({ record, value = [], onChange }) {
  const typeList = record?.keyType?.split('&&')
  const descList = record?.desc?.split('&&')

  const handleInputChange = (val, index) => {
    const next = [...(value || [])]
    next[index] = val
    onChange?.(next)
  }

  return (
    <ProFormGroup key="group">
      <Row align={'middle'} gutter={[0, 24]}>
        {typeList?.map((type, i) => {
          return (
            <Row key={i} align={'middle'} gutter={[0, 24]}>
              <Col>
                {i == 0 ? null : '&&'} <span>{descList[i]}：</span>
              </Col>
              <Col
                style={{
                  marginRight: 20,
                }}>
                <Input
                  placeholder="请输入"
                  value={value?.[i] || ''}
                  onChange={({ target: { value } }) => {
                    handleInputChange(value, i)
                  }}
                />
              </Col>
            </Row>
          )
        })}
      </Row>
    </ProFormGroup>
  )
}
