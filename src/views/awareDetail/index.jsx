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
  Modal,
  Table,
  message,
} from 'antd'
import { useDispatch, useSelector } from 'react-redux'
import { showLoading, hideLoading } from '@/components/SpinLoading'
import { ModalForm, ProFormSelect } from '@ant-design/pro-form'
import {
  riskCampaignSave,
  cancelRiskCampaign
} from '@/services/awarenes'
import { SceneList } from '@/components/Demand'
import dayjs from 'dayjs'

const { TextArea } = Input

const FormItem = Form.Item
const { confirm } = Modal
import './index.scss'
import './index.ctc.css'

const layout = {
  labelCol: {
    xl: { span: 10 },
    xxl: { span: 4 },
  },
  wrapperCol: {
    xl: { span: 14 },
    xxl: { span: 20 },
  },
}

function Index(props) {
  const { goto, detail, query } = props
  const { type, id } = query
  const [form] = Form.useForm()
  const formRef = useRef()
  const [cancelForm] = Form.useForm()
  const [cancelModal,setCancelModal] = useState(false)
  const { enumList, enumMap, userInfo } = useSelector(({ enumList, userInfo, enumMap }) => {
    return { enumList, userInfo, enumMap }
  })

  useEffect(() => {
   
  }, [])
  const onFinish = async (values) => {
   console.log('编辑values---',values)
    showLoading()

    const result = await riskCampaignSave({ 
      id: detail?.code,
    
      updateUserId:detail?.updateUserId,
      ...values 
    
    })
    hideLoading()
    if (result.code == '0') {
      Modal.info({
        title: '保存结果',
        content: <div>{result?.message}</div>,
        onOk() {
          history.go(-1)
        },
      })
  } else {
      Modal.error({
        title: '保存结果',
        content: <div>{result?.message}</div>,
      })
    }
   
  }


  const renderBtn = () => {
    let btnArr = []
     if(type == 'detailFormCampaign') {
        btnArr.push(
          <Button type="primary" htmlType="submit">
              保存
            </Button>

        )
     }
     if(type == 'detailView'){
        btnArr.push(
          <Button type="primary" 
          
          onClick={() => {
                goto('/awareDetail?type=detailFormCampaign&id='+detail?.code)
            }
           }
           disabled = {detail?.status == 'noneRisk'|| detail?.status == 'draft' || detail?.status == 'processing' || detail?.status == 'completed' }
          >
              编辑
            </Button>

        )
     }
      btnArr.push(
       
        <Button type="primary"
            // style={{backgroundColor:'#ccc',color:'#666'}}
            onClick={
              () => {
              setCancelModal(true)
              }
            }
            disabled = {detail?.status == 'noneRisk'  || detail?.status == 'draft' || detail?.status == 'processing' || detail?.status == 'completed' }
        
        >
          无需处理
        </Button>,
        <Button type="primary" 
        onClick={() => {
          if(detail?.submitter && detail?.submitter !=''){
                   
            goto('/detail?type=editFormCampaign&id='+detail?.code)
          }else{
             Modal.confirm({
              title: '创建需求',
              content: '请先补充提交人后点击保存按钮',
              onOk() {
                
              },
            })
          }
            
          
          }
          
        }
        disabled = {detail?.status == 'noneRisk'  || detail?.status == 'draft' || detail?.status == 'processing' || detail?.status == 'completed' }
        >
          创建需求
        </Button>

      )
    return btnArr
  }
  return (
    <div>
     <Form 
        form={form} 
        {...layout} 
        initialValues={{ ...detail }} 
        onFinish={onFinish}
       >
        <Card className="mb16 br8">
          <div className="fs16 fwb mb32">活动基本信息</div>
            <Row gutter={16}>
                <Col span={12}>
                  <FormItem
                    label="营销活动编号"
                    name="code"
                    >
                     {detail?.code}
                  </FormItem>
                </Col>
                <Col span={12}>
                  <FormItem
                    label="营销活动名称"
                    name="name"
                    >
                    {/* <Input  /> */}
                    {detail?.name}
                  </FormItem>
                </Col>
                <Col span={12}>
                  <FormItem
                    label="营销活动状态"
                    name="status"
                    >
                      {/* <Select 
                        disabled
                        options={enumList?.RiskCampaignStatus}></Select> */}
                        {enumMap?.RiskCampaignStatus?.[detail?.status]}
                  </FormItem>
                </Col>
                <Col span={12}>
                  <FormItem
                    label="营销活动来源"
                    name="sourcePlatform"
                    >
                    {/* <Select options={enumList?.RiskCampaignSource}></Select> */}
                    {enumMap?.RiskCampaignSource?.[detail?.sourcePlatform]}
                  </FormItem>
                </Col>
                <Col span={12}>
                  <FormItem
                   label={
                    <>
                      
                      <span>提交人</span>
                      <span style={{color:'red'}}>(域账户名)</span>
                    </>
                  }
                    name="submitter"
                    >
                    <Input  placeholder='请输入域账户名'
                      disabled={type == 'detailView'} 
                      
                    />
                  </FormItem>
                  
                </Col>
                <Col span={12}>
                  <FormItem
                    label="所属部门"
                    name="department"
                    >
                      {detail?.department}
                    {/* <Input disabled /> */}
                  </FormItem>
                </Col>
                
                <Col span={12}>
                  <FormItem
                    label="处理人"
                    name="handler"
                    >
                    {/* <Select 
                      disabled
                      options={enumList?.RiskCampaignHandler}></Select> */}
                      {enumMap?.RiskCampaignHandler?.[detail?.handler]}
                  </FormItem>
                </Col>
                <Col span={12}>
                  <FormItem
                    label="发现时间"
                    name="discoveryTime"
                    >
                    {detail?.discoveryTime}
                  </FormItem>
                </Col>
                <Col span={12}>
                  <FormItem
                    label="上线时间"
                    name="updateAt"
                    >
                        {detail?.updateAt}
                    {/* <DatePicker
                      showTime
                      className="w100b"
                      
                      format="YYYY-MM-DD HH:mm:ss"
                    style={{ width: '100%' }} /> */}
                  </FormItem>
                </Col>
                <Col span={12}>
                  <FormItem
                    label="需求编号"
                    name="relatedMarketingCampaignId"
                    >
                    {detail?.relatedMarketingCampaignId ? (
                       <span style={{color:'#1677FF',cursor:'pointer'}}
                      
                       onClick={() => 
                         goto('/review?id='+detail?.relatedMarketingCampaignId)
                       }
                      
                       title='点击跳转需求详情页'
                     >{detail?.relatedMarketingCampaignId}</span>
                    ): (
                      <span 
                     >{detail?.relatedMarketingCampaignId}</span>
                    )}
                   
                  </FormItem>
                </Col>
            </Row>
        </Card>
        <Card className="mb16 br8">
          <div className="fs16 fwb mb32">活动详细信息</div>
            <Row gutter={16}>
              {/* <Col span={12}>
              <FormItem
                label={
                  <>
                    
                    <span>预算</span>
                  </>
                }
            style={{ marginBottom: '0PX' }}>
                <Space.Compact className="w100b">
                  <FormItem
                    name="budgetCurrencyType"
                    
                    className="w30b"
                    >
                    
                    <Select
                      defaultValue="请选择币种"
                      options={enumList?.CurrencyType}
                      className="bgcSelect"
                      disabled
                      
                    />
                    
                  </FormItem>
                  <FormItem
                    name="budget"
                    rules={[{ required: true, message: `预算不可为空` }]}
                    className="w70b">
                    <InputNumber  disabled style={{ width: '100%' }} precision={0} />
                  </FormItem>
                </Space.Compact>
              </FormItem>
              </Col> */}
               <Col span={12}>
                  <FormItem
                    label="预算币种"
                    name="budgetCurrencyType"
                    >
                    {enumMap?.CurrencyType?.[detail?.budgetCurrencyType]}
                  </FormItem>
                </Col>
                <Col span={12}>
                  <FormItem
                    label="预算"
                    name="budget"
                    >
                     {detail?.budget}
                  </FormItem>
                </Col>
                <Col span={12}>
                  <FormItem
                    label="人民币预算"
                    name="cnyBudget"
                    >
                     {detail?.cnyBudget}
                  </FormItem>
                </Col>
                
                <Col span={12}>
                  <FormItem
                    label="子活动ID"
                    name="subCampaignCode"
                    
                    >
                    {/* <Input disabled /> */}
                    {detail?.subCampaignCode}
                  </FormItem>
                </Col>
                <Col span={12}>
                  <FormItem
                    label="奖品类型"
                    name="awardType"
                    >
                      {/* <Select
                      
                        options={enumList?.AwardType}
                       disabled
                        
                      /> */}
                      {enumMap?.AwardType?.[detail?.awardType]}
                  </FormItem>
                </Col>
                <Col span={12}>
                  <FormItem
                    label="coins子规则类型"
                    name="coinsSubRuleType"
                    >
                     
                      {detail?.coinsSubRuleType}
                  </FormItem>
                </Col>
                <Col span={12}>
                  <FormItem
                    label="每日平均请求量级"
                    name="dailyQueryVolume"
                    >
                      {/* <InputNumber  disabled/> */}
                      {detail?.dailyQueryCount}
                  </FormItem>
                </Col>
                
                <Col span={12}>
                  <FormItem
                    label="AppId"
                    name="appId"
                    >
                      {/* <Input disabled /> */}
                      {detail?.appId}
                  </FormItem>
                </Col>
                
            </Row>
        </Card>
        <Card className="mb16 br8">
            <SceneList formRef={form} />
        </Card>
        <div className={'fmDetails_footer'}>
            <div className={'fmDetails_footer_left'}></div>
            <Space>
              {renderBtn()}
              <Button
                onClick={() => {
                  goto('/awareness')
                }}>
                返回列表页
              </Button>
            </Space>
        </div>
        
        <ModalForm
          title="无需处理?"
          open={cancelModal}
          form={cancelForm}
          width={500}
          autoFocusFirstInput
          modalProps={{
            destroyOnClose: true,
            onCancel: () => {
              cancelForm.resetFields()
              setCancelModal(false)
            },
          }}
          submitTimeout={2000}
          submitter={{
            searchConfig: {
              submitText: '确定无需处理',
            },
          }}
          onFinish={async (values) => {
              console.log('values',values,selectedRowKeys)
              const { code } = await cancelRiskCampaign({
                ids:[detail?.code],
             
              })
              if (code === '0') {
                message.success('操作成功')
                history.go(-1)
                setCancelModal(false)

              }

            }}
          >
            是否确认当前营销活动无需处理？
        </ModalForm>


      </Form>
    </div>
  )
}
export default Index
