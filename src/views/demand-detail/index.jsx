import { DemandBaseInfo, DemandDetailInfo, SceneList } from '@/components/Demand'
import { hideLoading, showLoading } from '@/components/SpinLoading'
import {
  addInformation,
  copy,
  copyAndSubmit,
  discard,
  logQuery,
  save,
  submit,
} from '@/services/demand-detail'
import { ExclamationCircleOutlined } from '@ant-design/icons'
import {
  Button,
  Card,
  Col,
  Form,
  Modal,
  Space,
  Table,
  message
} from 'antd'
import dayjs from 'dayjs'
import { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import './index.ctc.css'
import './index.scss'
// import {channel,platform,site,period,riskType} from '@/config/enum'
const { confirm } = Modal

const layout = {
  labelCol: {
    xl: { span: 6 },
    xxl: { span: 4 },
  },
  wrapperCol: {
    xl: { span: 16 },
    xxl: { span: 18 },
  },
}

function Index(props) {
  const { goto, detail, query } = props
  console.log("detail1224--",detail)
  const { type, id } = query
  console.log("type--",type)
  const [form] = Form.useForm()
  const formRef = useRef()
  const [marketType, setMarketType] = useState(detail.type || '')
  const [currentPlatforms, setCurrentPlatforms] = useState(detail.marketPlatform || []) // 新增平台状态
  
  const { enumList, enumMap, userInfo, reviewUser } = useSelector(({ enumList, userInfo, enumMap, reviewUser }) => {
    return { enumList, userInfo, enumMap, reviewUser }
  })
  
  const [logSource, setLogSource] = useState([])
  const otherActicity = []
  if (detail.type != 'MARKET_RISK') {
    //非营销风险评审，组装下它的数据
    otherActicity.push({
      code: '1', //这里code没什么用，标识这条记录唯一的编号
      name: detail.name,
      status: detail.status,
      updateAt: detail.updateAt,
      riskMessage: detail.riskMessage,
    })
  }

  // 旧的创建入口（/detail?type=add，以及不带 type 的 /detail）已被 /demand-create-v2 取代，
  // 但不少人把它存进了收藏夹（首页「去提交」按钮与旧评审列表的「创建需求」也曾指向这里）。
  // 这里直接转到新入口并给一条提示说明原因，免得在旧表单里填完一轮才发现提错了地方。
  //
  // 判定用「没有 id」而不是 type === 'add'：/detail 还承担 V1 需求的查看、复制与
  // editFormCampaign，这三种都带 id，不会被误拦
  const redirectedRef = useRef(false)
  useEffect(() => {
    if (id || redirectedRef.current) return
    redirectedRef.current = true
    message.info('需求创建入口已迁移，正在为你跳转到新的创建页')
    goto('/demand-create-v2')
  }, [id])

  useEffect(() => {
    if (!detail.jobCode) {
      return
    }
    const getLog = async () => {
      const result = await logQuery(detail.jobCode)
      if (result.code == '0') {
        setLogSource(result.body)
      }
    }
    getLog()
  }, [])
  useEffect(() => {
    if(type == 'editFormCampaign') {
      form.setFieldsValue({
        submitter: detail?.submitter,
        department: detail.department,
      })
    }else{
      form.setFieldsValue({
        submitter: userInfo.userName,
        department: userInfo.department,
      })
    }
   
  }, [userInfo,type])
  const addScene = () => {
    const subActivities = form.getFieldValue('subActivities') || []
    subActivities.push({ awards: [] })
    form.setFieldsValue({
      subActivities: subActivities,
    })
  }

  const onDiscard = () => {
    confirm({
      title: '作废确认',
      icon: <ExclamationCircleOutlined />,
      content: '确认作废此需求吗？',
      onOk: async () => {
        const result = await discard(detail.jobCode)
        Modal.info({
          title: '操作结果',
          content: <div>{result.message}</div>,
          onOk: () => {
            if(type == 'editFormCampaign'){
              history.go(-1)
            }else{
              goto('/my')
            }
          },
        })
      },
      onCancel() {
        console.log('Cancel')
      },
    })
  }


  // 确保数据格式正确
  const getData = (values) => {
    // 创建一个新对象，避免修改原始数据
    const processedValues = { ...values }
    
    // 处理日期格式
    processedValues.launchDate = processedValues.launchDate 
      ? dayjs(processedValues.launchDate).format('YYYY-MM-DD HH:mm:ss') 
      : ''
    
    // 处理子活动时间
    processedValues?.subActivities?.forEach((item) => {
      item.activityStartTime = item.activityTime?.[0] 
        ? dayjs(item.activityTime[0]).format('YYYY-MM-DD HH:mm:ss') 
        : ''
      item.activityEndTime = item.activityTime?.[1] 
        ? dayjs(item.activityTime[1]).format('YYYY-MM-DD HH:mm:ss') 
        : ''
      // 删除原始的 activityTime 字段，避免发送多余数据
      delete item.activityTime
    })
    
    // 处理文件字段
    processedValues.fileId = processedValues?.file?.fileId
    // 删除 file 对象，只保留 fileId
    delete processedValues.file
    
    // 确保数组字段格式正确（防止包含非字符串值）
    const arrayFields = ['reviewUser', 'marketChannel', 'marketPlatform', 'preventRiskType', 'marketSite']
    arrayFields.forEach(field => {
      if (processedValues[field]) {
        // 确保数组中的值都是字符串
        processedValues[field] = processedValues[field].filter(item => 
          typeof item === 'string' || typeof item === 'number'
        )
      }
    })
    
    if (processedValues.type != 'MARKET_RISK') {
      // 非营销风险评审，只要这几个字段就够了
      const filteredValues = {
        submitter: processedValues.submitter,
        department: processedValues.department,
        type: processedValues.type,
        launchDate: processedValues.launchDate,
        name: processedValues.name,
        desc: processedValues.desc,
        ccRecipients: processedValues.ccRecipients,
        fileId: processedValues.fileId,
        reviewUser: processedValues.reviewUser,
      }
      return filteredValues
    }
    
    if (query.id && query.type != 'editFormCampaign') {
      processedValues.jobCode = query.id
    }
    
    if (query.type == 'editFormCampaign' || detail.relatedRiskCampaignId) {
      processedValues.relatedRiskCampaignId = detail.relatedRiskCampaignId
    }
    
    return processedValues
  }


  const onFinish = async (values) => {
    try {
      const params = getData(values)
      
      // 添加调试日志，查看发送的数据格式
      console.log('提交的数据:', JSON.stringify(params, null, 2))
      
      // 验证关键字段格式
      if (params.reviewUser && !Array.isArray(params.reviewUser)) {
        console.error('reviewUser 格式错误:', params.reviewUser)
        message.error('评审人数据格式错误')
        return
      }
      
      showLoading()
      const result = await submit({ ...params })
      hideLoading()
      
      if (result.code == '0') {
        Modal.info({
          title: '保存结果',
          content: <div>{result.message}</div>,
          onOk() {
            if (type == 'editFormCampaign') {
              history.go(-1)
            } else {
              goto('/my')
            }
          },
        })
      } else {
        Modal.error({
          title: '保存结果',
          content: <div>{result.message}</div>,
        })
      }
    } catch (error) {
      hideLoading()
      console.error('提交失败:', error)
      message.error('提交失败，请检查数据格式')
    }
  }

  //暂存
  const tempSubmit = async () => {
    if(type != 'editFormCampaign'){
      await form.validateFields()
    }
   
    const values = form.getFieldsValue()
    const params = getData(values)
    showLoading()
    const result = await save({ ...params })
    hideLoading()
    if (result.code == '0') {
      Modal.info({
        title: '保存结果',
        content: <div>{result.message}</div>,
        onOk() {
          if(type == 'editFormCampaign'){
            history.go(-1)
          }else{
            goto('/my')
          }
        },
      })
    } else {
      Modal.error({
        title: '保存结果',
        content: <div>{result.message}</div>,
      })
    }
  }
  //补齐未填的ID
  const onReplenish = async () => {
    await form.validateFields()
    const values = form.getFieldsValue()
    const params = getData(values)
    showLoading()
    const result = await addInformation({ ...params })
    hideLoading()
    if (result.code == '0') {
      Modal.info({
        title: '保存结果',
        content: <div>{result.message}</div>,
        onOk() {
          if(type == 'editFormCampaign'){
            history.go(-1)
          }else{
            goto('/my')
          }
        },
      })
    }else{
      Modal.error({
        title: '保存结果',
        content: <div>{result.message}</div>,
      })
    }
  }
  const copyData = async (type) => {
    await form.validateFields()
    const values = form.getFieldsValue()
    const params = getData(values)
    showLoading()
    let result = {}
    if (type == 'copyAndSubmit') {
      result = await copyAndSubmit(params)
    } else {
      result = await copy(params)
    }
    hideLoading()
    if (result.code == '0') {
      Modal.info({
        title: '保存结果',
        content: <div>{result.message}</div>,
        onOk() {
          if(type == 'editFormCampaign'){
            history.go(-1)
          }else{
            goto('/my')
          }
        },
      })
    }
  }
  const renderBtn = () => {
    let btnArr = []
    if (query.type == 'copy') {
      return (
        <>
          <Button type="primary" onClick={copyData}>
            复制草稿
          </Button>
          <Button
            type="primary"
            onClick={() => {
              copyData('copyAndSubmit')
            }}>
            复制并提交
          </Button>
        </>
      )
    }

    //新建或草稿状态, 才可以操作提交、暂存按钮
    if (detail.status == 'draft' || !query.id || type == 'editFormCampaign') {
      btnArr.push(
        <>
          <Button type="primary" onClick={tempSubmit}>
            暂存
          </Button>
          <Button type="primary" htmlType="submit">
            提交
          </Button>
        </>
      )
    }

    if (['pass', 'review'].includes(detail.status)) {
      btnArr.push(
        <Button type="primary" onClick={onReplenish}>
          保存
        </Button>
      )
    }

    //上线，终止，这两个状态之外，可操作终止按钮
    if (!['online', 'discard'].includes(detail.status) && query.type != 'editFormCampaign' && query.type != 'add') {
      btnArr.push(
        <Button className="" type="primary" danger onClick={onDiscard}>
          作废
        </Button>
      )
    }
    return btnArr
  }


  // 修改只返回 value 数组
  const getDefaultReviewersFromConfig = (demandType, platformList, type) => {
    const reviewerConfig = reviewUser.list[demandType] || []
    let reviewers = []
    
    if (type == 'editDemand') {
      // 改了需求类型
      reviewers = reviewerConfig.filter((item) => {
        return item.isDefault == true
      })
    }
    
    if (type == 'editPlatform') {
      // 改了平台
      reviewers = reviewerConfig.filter((item) => {
        let isCheck = false
        platformList.forEach((platItem) => {
          // 判断该审核人是否有具有特定平台
          if (item.condition?.platformType.includes(platItem)) {
            isCheck = true
            return
          }
        })
        return isCheck
      })
      
      if (reviewers.length == 0) {
        // 当一个都没匹配上时，用jianbo song, xueyi rong兜底
        reviewers = reviewerConfig.filter((item) => {
          return ['TR030562', 'TR034453'].includes(item.value)
        })
      }
    }
    
    // 只返回 value 数组，而不是完整对象数组
    return reviewers.map(item => item.value)
  }

  // 修改原有setDefaultReviewers 函数
  const setDefaultReviewers = (demandType,platformList,optType) => {
    // 只在新建、复制或editFormCampaign时设置默认值
    if (['add', 'copy', 'editFormCampaign'].includes(type)) {
      const defaultReviewers = getDefaultReviewersFromConfig(demandType,platformList,optType)
      form.setFieldValue('reviewUser', defaultReviewers)
    }
  }


  // 处理需求类型变化
  const handleTypeChange = (value, type) => {
    setMarketType(value)
    // 清空评审人
    form.setFieldValue('reviewUser', [])
    
    if (type === 'editDemand') {
      // 改了需求类型
      form.setFieldValue('marketPlatform', [])
      setDefaultReviewers(value, [], type)
    } else {
      // 其他情况保持当前平台
      const currentPlatforms = form.getFieldValue('marketPlatform') || []
      setDefaultReviewers(value, currentPlatforms, type)
    }
  }


  // 处理平台变化的回调
  const handlePlatformChange = (platformList) => {
    setCurrentPlatforms(platformList)
    // 如果是营销风险类型，根据平台变化更新评审人
    if (marketType === 'MARKET_RISK') {
      setDefaultReviewers(marketType, platformList, 'editPlatform')
    }
  }


  return (
    <div>
      <Card className="mb16 br8">
        <div className="fs16 fwb mb32">基本需求信息</div>
        <Form form={form} {...layout} initialValues={{ ...detail }} onFinish={onFinish}>
        <DemandBaseInfo
          formRef={form}
          handleType={handleTypeChange} // 修改为新的处理函数
          marketType={marketType}
        />
        {marketType == 'MARKET_RISK' && (
          <DemandDetailInfo
            formRef={form}
            onPlatformChange={handlePlatformChange}
          />
          )}
          {marketType == 'MARKET_RISK' && (
            <Col span={24} className="pb24">
              <SceneList formRef={form} />
              <Button
                type="dashed"
                className="mt16"
                disabled={detail.status == 'pass' ? true : false}
                onClick={addScene}>
                添加子场景
              </Button>
            </Col>
          )}

          <div className={'fmDetails_footer'}>
            <div className={'fmDetails_footer_left'}></div>
            <Space>
              {renderBtn()}
              <Button
                onClick={() => {
                  if(type == 'editFormCampaign'){
                    history.go(-1)
                  }else{
                    goto('/my')
                  }
                  
                }}>
                返回列表页
              </Button>
            </Space>
          </div>
        </Form>
        {detail.jobCode && query.type != 'copy' && (
          <>
            <div className="w100b h1 bgce8e5e5 mt10"></div>
            <div className="fs16 fwb mt24 mb24">评审意见</div>
            <Table
              columns={[
                {
                  title: detail.type == 'MARKET_RISK' ? '子场景名称' : '需求名称',
                  dataIndex: detail.type == 'MARKET_RISK' ? 'activityName' : 'name',
                },
                {
                  title: '结果',
                  dataIndex: 'status',
                  render: (value) => {
                    return <span>{enumMap?.Status[value]}</span>
                  },
                },
                {
                  title: '风控建议',
                  dataIndex: 'riskMessage',
                },
                {
                  title: '更新时间',
                  dataIndex: 'updateAt',
                  editable: false,
                },
              ]}
              dataSource={
                detail.type == 'MARKET_RISK' ? detail.subActivities : otherActicity
              }></Table>
            {detail.jobCode && query.type != 'copy' && (
              <>
                <div className="fs16 fwb mt24 mb24">日志记录</div>
                <Table
                  rowKey={'id'}
                  columns={[
                    {
                      title: '操作人',
                      dataIndex: 'operator',
                      width: 100,
                    },
                    {
                      title: '操作明细',
                      dataIndex: 'detail',
                      width: 150,
                    },
                    {
                      title: '备注',
                      dataIndex: 'remark',
                    },
                    {
                      title: '状态',
                      dataIndex: 'status',
                    },
                    {
                      title: '更新时间',
                      dataIndex: 'operateAt',
                    },
                  ]}
                  dataSource={logSource}></Table>
              </>
            )}
          </>
        )}
      </Card>
    </div>
  )
}
export default Index