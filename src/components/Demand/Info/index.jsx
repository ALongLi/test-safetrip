import React, { useState, useMemo, useEffect, useRef } from 'react'
import {
  Card,
  Row,
  Col,
  Form,
  Select,
  Input,
  DatePicker,
  Upload,
  Button,
  Space,
  InputNumber,
  Checkbox,
  Radio,
  message,
  Tooltip,
} from 'antd'
import { UploadOutlined, QuestionCircleOutlined } from '@ant-design/icons'
const CheckboxGroup = Checkbox.Group
const { TextArea } = Input
const FormItem = Form.Item
const { RangePicker } = DatePicker
import { useDispatch, useSelector } from 'react-redux'
import { getFetchUrl } from '@/config/serviceUrl'
import { getQconfig } from '@/services/common'
import { getEnv } from '@/util/env'
import { BackAppEnum } from '@/config/enum'
import { querystring } from '@ctrip/nfes-util'
import './index.ctc.css'
import './index.scss'

const formItemLayout = {
  labelCol: {
    xl: { span: 3 },
    xxl: { span: 2 },
  },
  wrapperCol: {
    xl: { span: 20 },
    xxl: { span: 21 },
  },
}
//营销基本信息
export function DemandBaseInfo(props) {
  const { formRef, handleType, marketType } = props
  const { enumList, userInfo, reviewUser } = useSelector(({ enumList, userInfo, reviewUser }) => {
    return { enumList, userInfo, reviewUser }
  })
  
  console.log('reviewUser--',reviewUser,enumList)
  const detail = formRef.getFieldValue()
  let disabled = true,
    reviewUserDisable = true,
    isRequired = true
  const type = querystring('type', location.search)
  //判断是否可编辑
  const checkDisable = () => {
    if (['editFormCampaign'].includes(type)) {
      //草稿、作废不可编辑
      isRequired = true
      disabled = false
      reviewUserDisable = false
      return
    }
    if (['copy', 'add','editFormCampaign'].includes(type)) {
      //新增、复制都可编辑
      disabled = false
      reviewUserDisable = false
      return
    }
    if (['draft'].includes(detail?.status)) {
      //草稿可编辑
      disabled = false
      reviewUserDisable = false
    }
    if (['review', 'pass'].includes(detail?.status)) {
      //需求评审、评审结论阶段，管理员可编辑
      const len = userInfo.permissions.filter((item) => {
        return item.code == 'FP28580'
      })
      if (len.length > 0) {
        reviewUserDisable = false
      }
    }
  }
  checkDisable()

  const env = getEnv()
  const file = formRef.getFieldValue('file') || {}
  const uploadUrl = getFetchUrl(env, 'files/upload', BackAppEnum.WEBPORTAL)
  const downloadUrl = getFetchUrl(env, `files/download/${file.fileId}`, BackAppEnum.WEBPORTAL)
  const uploadProp = {
    name: 'file',
    action: uploadUrl,
    headers: {
      authorization: 'authorization-text',
    },
    withCredentials: true,
    onChange(info) {
      if (info.file.status === 'done') {
        const response = info.file.response
        if (response.code == '0') {
          message.info(`文件上传成功`)
          formRef.setFieldsValue({ file: { ...file, fileId: response.body.fileId } })
        }
      } else if (info.file.status === 'error') {
        message.error(`文件上传失败`)
      }
    },
    onRemove: (file) => {
      if (disabled == true) {
        message.error(`不可删除`)
        return false
      }
      console.log(file)
      formRef.setFieldsValue({ file: null })
    },
    defaultFileList: file.fileId
      ? [
          {
            uid: file.fileId,
            name: file.fileName,
            status: 'done',
            url: downloadUrl,
          },
        ]
      : [],
    maxCount: 1,
  }
  return (
    <Row gutter={16}>
      <Col span={12}>
        <FormItem
          label="提交人"
          name="submitter"
          rules={[{ required: isRequired, message: `提交人不可为空` }]}>
          <Input disabled />
        </FormItem>
      </Col>
      <Col span={12}>
        <FormItem
          label="所属部门"
          name="department"
          rules={[{ required: isRequired, message: `所属部门不可为空` }]}>
          <Input disabled />
        </FormItem>
      </Col>
      
      <Col span={12}>
        <FormItem
          label="需求类型"
          name="type"
          rules={[{ required: isRequired, message: '需求类型不可为空' }]}>
          <Select
            options={enumList.CampaignType}
            disabled={disabled}
            onChange={(value) => {
              // 只清空评审人，具体设置逻辑由父组件处理
              formRef.setFieldValue('reviewUser', [])
              handleType(value,'editDemand')
            }}>
          </Select>
        </FormItem>
      </Col>


      <Col span={12}>
        <FormItem
          label="上线时间"
          name="launchDate"
          rules={[{ required: isRequired, message: `上线时间不可为空` }]}>
          <DatePicker
            showTime
            className="w100b"
            disabled={disabled}
            format="YYYY-MM-DD HH:mm:ss"
            onChange={(value, dateString) => {
              console.log('Selected Time: ', value)
              console.log('Formatted Selected Time: ', dateString)
            }}
          />
        </FormItem>
      </Col>
      <Col span={12}>
        <FormItem
          label="需求名称"
          name="name"
          disabled={disabled}
          rules={[{ required: isRequired, message: `需求名称不可为空` }]}>
          <Input disabled={disabled} maxLength={64} placeholder="最多64个字符" />
        </FormItem>
      </Col>
      <Col span={12}>
        <FormItem label="抄送人" name="ccRecipients">
          <Input disabled={disabled} />
        </FormItem>
      </Col>
      <Col span={12}>
        <FormItem label="评审人" name="reviewUser">
          <Select
            mode="multiple"
            options={type === 'editFormCampaign' ? enumList?.RiskCampaignHandler : reviewUser.list[marketType]}
            disabled={reviewUserDisable}
            // 添加 onChange 处理，确保值格式正确
            onChange={(values) => {
              // 确保值是字符串数组
              const cleanValues = values.filter(val => typeof val === 'string')
              formRef.setFieldValue('reviewUser', cleanValues)
            }}
          />
        </FormItem>


      </Col>
      {marketType != 'MARKET_RISK' && (
        <Col span={24}>
          <FormItem
            label="需求描述"
            name="desc"
            {...formItemLayout}
            rules={[{ required: isRequired, message: `需求描述不可为空` }]}>
            <TextArea onChange={(e) => {}} placeholder="需求描述" rows={4} disabled={disabled} />
          </FormItem>
        </Col>
      )}

      <Col span={12}>
        <FormItem label="上传附件" name="file">
          <Upload {...uploadProp}>
            <Button icon={<UploadOutlined />} disabled={disabled}>
              添加附件
            </Button>
          </Upload>
        </FormItem>
      </Col>
    </Row>
  )
}

//营销详细信息
export function DemandDetailInfo(props) {
  const { formRef } = props
  const detail = formRef.getFieldValue()
  const [marketPlatform, setMarketPlatform] = useState(detail.marketPlatform)
  const type = querystring('type', location.search)
  let disabled = false,
  isRequired = true
  if(type == 'editFormCampaign'){
    isRequired= true
     disabled = false
  }
  if (type == 'copy') {
    disabled = false
  } else if (
    ['pass', 'review', 'dev', 'test', 'verfy', 'online', 'discard'].includes(detail?.status)
  ) {
    disabled = true
  }
  const { enumList, userInfo } = useSelector(({ enumList, userInfo }) => {
    return { enumList, userInfo }
  })
  return (
    <>
      <div className="w100b h1 bgce8e5e5"></div>
      <div className="fs16 fwb mt24 mb24">营销需求详情</div>
      <Row gutter={16}>
        <Col span={12}>
          <FormItem
            label={
              <>
                {isRequired && (<span className="cff4d4f pr5">*</span>)}
                <span>预算</span>
              </>
            }
            style={{ marginBottom: '0PX' }}>
            <Space.Compact className="w100b">
              <FormItem
                name="budgetCurrencyType"
                rules={[{ required: isRequired, message: `预算不可为空` }]}
                className="w30b">
                {/* <Space.Compact className="w100b"> */}
                <Select
                  defaultValue="请选择币种"
                  options={enumList.CurrencyType}
                  className="bgcSelect"
                  disabled={disabled}
                />
              </FormItem>
              <FormItem
                name="budget"
                rules={[{ required: isRequired, message: `预算不可为空` }]}
                className="w70b">
                <InputNumber disabled={disabled} style={{ width: '100%' }} precision={0} />
              </FormItem>
            </Space.Compact>
          </FormItem>
        </Col>
        <Col span={12}>
          <FormItem
            label={
              <>
                {isRequired && (<span className="cff4d4f pr5">*</span>)}
                <span>集团出资占比</span>
              </>
            }
            style={{ marginBottom: '0px' }}>
            <Space.Compact className="w100b">
              <FormItem
                name="investRatio"
                className="w90b"
                rules={[{ required: isRequired, message: `预算不可为空` }]}>
                <InputNumber min={0} max={100} style={{ width: '100%' }} disabled={disabled} />
              </FormItem>
              <span className="pt5 ml5">%</span>
            </Space.Compact>
          </FormItem>
        </Col>
        <Col span={12}>
          <FormItem
            label={
              <>
                {isRequired && (<span className="cff4d4f pr5">*</span>)}
                <span>单用户奖励上限</span>
              </>
            }
            style={{ marginBottom: '0PX' }}>
            <Space.Compact className="w100b">
              <FormItem
                name="maxRewardPerUserCurrencyType"
                rules={[{ required: isRequired, message: `币种不可为空` }]}
                className="w30b">
                {/* <Space.Compact className="w100b"> */}
                <Select
                  defaultValue="请选择币种"
                  options={enumList.CurrencyType}
                  className="bgcSelect"
                  disabled={disabled}
                />
              </FormItem>
              <FormItem
                name="maxRewardPerUser"
                rules={[{ required: isRequired, message: `奖励上限不可为空` }]}
                className="w70b">
                <Input disabled={disabled} />
              </FormItem>
            </Space.Compact>
          </FormItem>
        </Col>
        <Col span={12}>
          <FormItem
            label={
              <>
                {isRequired && ( <span className="cff4d4f pr5">*</span>)}
                <span>预估每秒请求峰值</span>
              </>
            }
            style={{ marginBottom: '0px' }}>
            <Space.Compact className="w100b">
              <FormItem
                name="qps"
                className="w90b"
                rules={[{ required: isRequired, message: `预估每秒请求峰值不可为空` }]}>
                <InputNumber
                  min={1}
                  max={100000000}
                  style={{ width: '100%' }}
                  disabled={disabled}
                />
              </FormItem>
              <span className="pt5 ml5">次</span>
            </Space.Compact>
          </FormItem>
        </Col>

        <Col span={12}>
          <FormItem
            label="渠道"
            name="marketChannel"
            rules={[{ required: isRequired, message: `渠道不可为空` }]}>
            <CheckboxGroup options={enumList.MarketChannel} disabled={disabled} />
          </FormItem>
        </Col>
        <Col span={12}>
          <FormItem
            label="周期类型"
            name="marketPeriodType"
            rules={[{ required: isRequired, message: `周期类型不可为空` }]}>
            <Select options={enumList.MarketPeriodType} disabled={disabled}></Select>
          </FormItem>
        </Col>
      
        <Col span={12}>
          <FormItem
            label="平台"
            name="marketPlatform"
            rules={[{ required: isRequired, message: '平台不可为空' }]}>
            <CheckboxGroup
              options={enumList.MarketPlatform}
              disabled={disabled}
              onChange={(value) => {
                setMarketPlatform(value)
                // 新增：通知父组件平台变化（需要通过props传递回调）
                if (props.onPlatformChange) {
                  props.onPlatformChange(value)
                }
              }}
            />
          </FormItem>
        </Col>
        <Col span={12}>
          <FormItem
            label={
              <span className="abctest">
                期望防范风险类型
                <Tooltip placement="top" title={'默认：账号异常、设备异常'}>
                  <QuestionCircleOutlined />
                </Tooltip>
              </span>
            }
            name="preventRiskType"
            labelCol={{
              xl: { span: 5 },
              xxl: { span: 5 },
            }}
            wrapperCol={{
              xl: { span: 15 },
              xxl: { span: 19 },
            }}
            rules={[{ required: isRequired, message: `期望防范风险类型不可为空` }]}>
            <CheckboxGroup options={enumList.PreventRiskType} disabled={disabled} />
          </FormItem>
        </Col>
        <Col span={12}>
          {formRef.getFieldValue('marketPlatform')?.includes('TRIP') ? (
            <FormItem
              label="站点"
              name="marketSite"
              rules={[{ required: isRequired, message: `站点不可为空` }]}>
              <Select mode="multiple" options={enumList.MarketSite} disabled={disabled}></Select>
            </FormItem>
          ) : (
            <FormItem label="站点" name="marketSite" rules={[{ required: false }]}>
              <Select mode="multiple" options={enumList.MarketSite} disabled={disabled}></Select>
            </FormItem>
          )}
        </Col>
      </Row>
    </>
  )
}