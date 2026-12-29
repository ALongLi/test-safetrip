import { fuzzyQueryTrippalEmpInfo } from '@/services/bench'
import { debounce } from '@/util'
import { Button, Checkbox, Form, Input, Modal, Select } from 'antd'
import React, { useEffect, useState } from 'react'
import { connect } from 'react-redux'
import styles from './index.module.scss'
const { Option } = Select
const FormItem = Form.Item
const formLayout = {
  labelCol: { span: 4 },
  wrapperCol: { span: 16 },
}
// const { TextArea } = Input
function CreateForm(props) {
  const { createModalVisible, setCreateModalVisible, demandFormValues, onSubmit, roleList } = props
  const [demandForm] = Form.useForm()
  const [reviewList, setReviewList] = useState([])
  useEffect(() => {
    demandForm.setFieldsValue({
      role: demandFormValues?.role?.split(',') || [],
      name: demandFormValues?.name,
      mailAddress: demandFormValues?.mailAddress,
      account: demandFormValues?.account
        ? {
            value: demandFormValues?.account,
            label: demandFormValues?.account,
          }
        : undefined,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demandFormValues])
  /**
   * 提交
   */

  const submit = async () => {
    const fieldsValue = await demandForm.validateFields()
    await onSubmit({
      state: 1,
      ...demandFormValues,
      ...fieldsValue,
      role: fieldsValue?.role?.join(','),
      account: fieldsValue?.account?.value,
    })
  }
  const handleSearchUser = debounce(async (val) => {
    if (val?.length >= 2) {
      let res = await fuzzyQueryTrippalEmpInfo({ queryText: val })
      if (res.code === 'success') {
        setReviewList(res.body)
      } else {
        setReviewList([])
      }
    } else {
      setReviewList([])
    }
  }, 500)
  const handleChange = (val) => {
    // const accountCode = demandForm.getFieldValue('account')
    if (val) {
      // demandForm.setFieldsValue({
      //   account: val?.value,
      // })
      reviewList.forEach((item) => {
        if (val?.value === item.empaccount) {
          demandForm.setFieldsValue({
            mailAddress: item.email,
            name: item.displayname,
          })
        }
      })
    }
  }
  const renderContent = () => {
    return (
      <>
        <Form
          name="demandForm"
          form={demandForm}
          preserve={false}
          // initialValues={{
          //   ...demandFormValues,
          // }}
          {...formLayout}>
          <FormItem
            name="account"
            label="域账号"
            rules={[{ required: true, message: '请输入域账号！' }]}>
            {/* <Input
              placeholder="请输入域账号"
             ></Input> */}
            <Select
              showSearch
              placeholder="至少输入两个字符进行搜索"
              allowClear
              labelInValue
              // mode="multiple"
              filterOption={false}
              onChange={handleChange}
              disabled={!(Object.keys(demandFormValues).length === 0)}
              onSearch={handleSearchUser}>
              {reviewList.map((item) => (
                <Option value={item.empaccount} key={item.empcode}>
                  {item.description}
                </Option>
              ))}
            </Select>
          </FormItem>
          <FormItem
            name="name"
            label="用户名"
            rules={[{ required: true, message: '请输入用户名！' }]}>
            <Input placeholder="请输入用户名" disabled></Input>
          </FormItem>
          <FormItem
            name="mailAddress"
            label="邮箱"
            rules={[{ required: true, message: '请输入邮箱！' }]}>
            <Input placeholder="请输入邮箱" disabled></Input>
          </FormItem>
          <FormItem
            name="role"
            label="所属权限组"
            // initialValue={demandFormValues?.role?.split() || []}
            rules={[{ required: true, message: '所属权限组不能为空！' }]}>
            {/* <Checkbox.Group>
              <Row>
                {roleList.map((item) => (
                  <Col span={8} key={item.key}>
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
            <Checkbox.Group
              options={roleList.map((item) => ({
                label: item.value,
                value: item.key,
              }))}
            />
          </FormItem>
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
        setReviewList([])
        setCreateModalVisible(false)
      }}
      footer={renderFooter()}>
      {renderContent()}
    </Modal>
  )
}
function mapStateToProps(state) {
  const { roleList } = state
  return { roleList }
}
export default connect(mapStateToProps)(CreateForm)
