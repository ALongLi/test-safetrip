import React, { useState, useMemo, useEffect } from 'react'
import { Form, Button, Modal, Checkbox, Input, Row, Col } from 'antd'
// import { generateDemandId, saveDemandInfo, submitDemandInfo } from '@/services/bench'
// import { UploadOutlined } from '@ant-design/icons'
import { connect } from 'react-redux'
import styles from './index.module.scss'
const FormItem = Form.Item
const formLayout = {
  labelCol: { span: 4 },
  wrapperCol: { span: 18 },
}
const { TextArea } = Input
function CreateForm(props) {
  const { createModalVisible, setCreateModalVisible, demandFormValues, onSubmit, authorityList } =
    props
  const [demandForm] = Form.useForm()
  const [demandForm2] = Form.useForm()
  const [demandFormValuesArr, setDemandFormValuesArr] = useState([])

  useEffect(() => {
    const val = demandFormValues?.authority?.split(',')
    Object.keys(authorityList).forEach((item) => {
      demandForm.setFieldsValue({
        [item]: val,
      })
    })
    demandForm2.setFieldsValue({
      role: demandFormValues.role,
      roleDesc: demandFormValues.roleDesc,
    })
  }, [demandFormValues])
  /**
   * 提交
   */

  const submit = async () => {
    const fieldsValue = await demandForm.validateFields()
    const fieldsValue2 = await demandForm2.validateFields()
    const values = Array.from(new Set(Object.values(fieldsValue)))
      ?.flat()
      ?.filter(Boolean)
      ?.toString()
    await onSubmit({
      state: 1,
      ...demandFormValues,
      authority: values,
      roleDesc: fieldsValue2.roleDesc,
      role: fieldsValue2.role,
    })
  }

  const renderContent = () => {
    return (
      <>
        <Form
          name="demandForm2"
          form={demandForm2}
          preserve={false}
          //   initialValues={{
          //     ...demandFormValues,
          //   }}
          {...formLayout}>
          <FormItem
            name="role"
            label="权限组编码"
            rules={[{ required: true, message: '请输入权限组编码！' }]}>
            <Input
              placeholder="请输入权限组编码"
              disabled={!(Object.keys(demandFormValues).length === 0)}></Input>
          </FormItem>
          <FormItem
            name="roleDesc"
            label="权限组名称"
            rules={[{ required: true, message: '请输入角色名称！' }]}>
            <Input placeholder="请输入角色名称"></Input>
          </FormItem>
        </Form>
        <Form
          name="demandForm"
          form={demandForm}
          preserve={false}
          //   initialValues={{
          //     ...demandFormValues,
          //   }}
          {...formLayout}>
          {Object.keys(authorityList).map((items) => {
            return (
              <FormItem
                name={items}
                label={items}
                key={items}
                // initialValue={[]}
              >
                <Checkbox.Group
                  options={authorityList[items].map((item) => ({
                    label: item.value,
                    value: item.key,
                  }))}
                />
                {/* <Checkbox.Group>
                  <Row>
                    {authorityList[items].map((item) => (
                      <Col span={12} key={item.key}>
                        <Checkbox
                          value={item.key}
                          key={item.key}
                          style={{
                            lineHeight: '32px',
                          }}>
                          {item.value}
                        </Checkbox>
                      </Col>
                    ))}
                  </Row>
                </Checkbox.Group> */}
              </FormItem>
            )
          })}
        </Form>
      </>
    )
  }
  const renderFooter = () => {
    return (
      <>
        <Button type="primary" onClick={submit}>
          确认提交
        </Button>
        <Button
          onClick={() => {
            setCreateModalVisible(false)
          }}>
          取消关闭
        </Button>
      </>
    )
  }
  return (
    <Modal
      width={640}
      bodyStyle={{ padding: '32px 20px' }}
      destroyOnClose
      maskClosable={false}
      visible={createModalVisible}
      wrapClassName={styles.createModal}
      title={'权限组管理'}
      onCancel={() => {
        setCreateModalVisible(false)
      }}
      footer={renderFooter()}>
      {renderContent()}
    </Modal>
  )
}
function mapStateToProps(state) {
  const { authorityList } = state
  return { authorityList }
}
export default connect(mapStateToProps)(CreateForm)
