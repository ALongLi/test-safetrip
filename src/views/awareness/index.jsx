/*
 * @Author: binbinyu
 * @Date: 2024-12-12 11:15:13
 * @LastEditors: binbinyu
 * @LastEditTime: 2024-12-26 10:27:20
 * @FilePath: \activityplatform-front\src\views\awareness\index.jsx
 * @Description: 
 * Copyright (c) 2024 by ${git_name_email}, All Rights Reserved. 
 */
/*
 * @Author: binbinyu
 * @Date: 2024-12-12 11:15:13
 * @LastEditors: binbinyu
 * @LastEditTime: 2024-12-16 12:28:23
 * @FilePath: \activityplatform-front\src\views\awareness\index.jsx
 * @Description: 营销活动感知页
 * Copyright (c) 2024 by ${git_name_email}, All Rights Reserved. 
 */

import { cancelRiskCampaign, distributeCampaign, riskCampaignQuery } from '@/services/awarenes'
import { ModalForm, ProFormSelect } from '@ant-design/pro-form'
import { Button, Form, Modal, Space, Tag, message } from 'antd'
import ProTable from 'csr!@ant-design/pro-table'
import { useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import './index.ctc.css'
import './index.scss'

function Index(props) {
  const { goto } = props
  const actionRef = useRef()
  const formRef = useRef()
  const { enumMap, userInfo, reviewUser,enumList } = useSelector(
    ({ enumList, userInfo, enumMap, reviewUser }) => {
      return { enumList, userInfo, enumMap, reviewUser }
    }
  )
  const [distributeForm] = Form.useForm()
  const [cancelForm] = Form.useForm()
  const [selectedRowKeys, setSelectedRowKeys] = useState([])
  const [distributeModal,setDistributeModal] = useState(false)
  const [cancelModal,setCancelModal] = useState(false)
  const [currentRecord,setCurrentRecord] = useState({})
  console.log('enumMap---', enumMap,enumList)
  const columns = [
   
    {
      title: '营销活动编号',
      dataIndex: 'code',
      hideInTable: true,
      //hideInSearch: true,
    },
    {
      title: '营销活动名称',
      dataIndex: 'name',
      hideInTable: true,
      //hideInSearch: true,
    },
    {
      title: '营销活动来源',
      dataIndex: 'sourcePlatform',
      hideInTable: true,
      valueEnum: enumMap.RiskCampaignSource,
      fieldProps: {
        allowClear: true,
      },
    },
    {
      title: '营销活动状态',
      dataIndex: 'status',
      hideInTable: true,
      valueEnum: enumMap.RiskCampaignStatus,
      fieldProps: {
        allowClear: true,
      },
    },
    {
      title: '提交人',
      dataIndex: 'submitter',
      hideInTable: true,
      //hideInSearch: true,
    },
    {
      title: '所属部门',
      dataIndex: 'department',
      hideInTable: true,
      //hideInSearch: true,
    },
    {
      title: '处理人',
      dataIndex: 'handler',
      hideInTable: true,
      valueEnum: enumMap.RiskCampaignHandler,
      fieldProps: {
        allowClear: true,
      },
    },
    {
      title: '发现时间',
      dataIndex: 'createAt',
      valueType: 'dateRange',
      hideInTable: true,
    },
    {
      title: '子活动ID',
      dataIndex: 'subCampaignCode',
      hideInTable: true,
      //hideInSearch: true,
    },
    {
      title: '营销活动内容',
      dataIndex: 'name',
      width:'60%',
      hideInSearch: true,
      render: (val, record) => {
       console.log('record',record)
        return (
          <>
            <div className='campCode'>营销活动编号：{record?.code}</div>
            {record?.code ? (
              <div className='campName'
              onClick={() => 
                goto('/awareDetail?type=detailView&id='+record?.code)
              }
              style={{ cursor: 'pointer' }}
              title='点击查看详情'
            
             >营销活动名称：<span style={{color:'#1677FF',cursor:'pointer'}}>{record?.name}</span></div>
            ) : (
              <div className='campName'
             
            
             >营销活动名称：<span >{record?.name}</span></div>
            )}
            
            <div className='campInfo'>
              <div>营销活动来源：<Tag color='blue'>{record?.sourcePlatform ? enumMap?.RiskCampaignSource?.[record?.sourcePlatform] : ''}</Tag></div>
            
            
            </div>
            <div className='campInfo'>
              <div>子活动ID：<Tag color='blue'>{record?.subCampaignCode}</Tag></div>
              <div>提交人：<Tag color='blue'>{record?.submitter}</Tag></div>
              <div>所属部门：<Tag color='blue'>{record?.department}</Tag></div>
              {/* <div>预算币种：<Tag color='blue'>{record?.budgetCurrencyType ? enumMap?.CurrencyType?.[record?.budgetCurrencyType] : ''}</Tag></div>
               */}
               <div>人民币预算：<Tag color='blue'>{record?.cnyBudget}</Tag></div>
             

            </div>
            <div className='campInfo'>
              <div>每日平均请求量级：<Tag color='blue'>{record?.dailyQueryCount}</Tag></div>
              <div>初次请求时间：<Tag color='blue'>{record?.startQueryTime}</Tag></div>
              <div>活动参与人数：<Tag color='blue'>{record?.userCount}</Tag></div>
              <div>AppId：<Tag color='blue'>{record?.appId}</Tag></div>
            </div>
            <div className='campInfo'>
            <div>奖品类型：<Tag color='blue'>{record?.awardType ? enumMap?.AwardType?.[record?.awardType] : ''}</Tag></div>
            <div>coins子规则类型：<Tag color='blue'>{record?.coinsSubRuleType}</Tag></div>
             
            </div>
           
          </>
        )
      },
    },
    {
      title: '操作详情',
      dataIndex: 'handler',
      hideInSearch: true,
      render: (val, record) => {
        console.log('record',record)
         return (
           <>
             <div className='campDesc'>处理人：{enumMap?.RiskCampaignHandler?.[record?.handler]}</div>
             <div className='campDesc'>发现时间：{record?.discoveryTime}</div>
             <div className='campDesc'>营销活动状态：{record?.status ? enumMap.RiskCampaignStatus?.[record?.status] : ''}</div>
             {record?.relatedMarketingCampaignId ? (<div className='campDesc'
               onClick={() => 
                goto('/review?id='+record?.relatedMarketingCampaignId)
              }
              style={{ cursor: 'pointer' }}
              title='点击跳转需求详情页'
             >
              需求编号：<span style={{color:'#1677FF',cursor:'pointer'}}>{record?.relatedMarketingCampaignId}</span>
              
              </div>) : (<div className='campDesc'
              
           
             >
              需求编号：<span>{record?.relatedMarketingCampaignId}</span>
              
              </div>)}
             <div className='campBtn'>
                <Button type="primary" onClick={() => {
                  if (record?.sourcePlatform === 'huaguo3') {
                    goto('/demand-create-v2?marketId=' + record?.code)
                  } else {
                    goto('/awareDetail?type=detailFormCampaign&id=' + record?.code)
                  }
                }}
                disabled = {record?.status == 'noneRisk'|| record?.status == 'draft' || record?.status == 'processing' || record?.status == 'completed' }
                >
                  编辑
                </Button>
                <Button type="primary" 
                  disabled = {record?.status == 'noneRisk'  || record?.status == 'draft' || record?.status == 'processing' || record?.status == 'completed' }
                  onClick={() => {
                    setCancelModal(true)
                    setCurrentRecord(record)
                  }
                }>
                  无需处理
                </Button>
                <Button type="primary" 
                  disabled = {
                    record?.status == 'noneRisk'  || record?.status == 'draft' || record?.status == 'processing' || record?.status == 'completed' }
                  onClick={() => {
                    if (record?.sourcePlatform === 'huaguo3') {
                      goto('/demand-create-v2?marketId=' + record?.code)
                      return
                    }
                    if(record?.submitter && record?.submitter !=''){
                   
                      goto('/detail?type=editFormCampaign&id='+record?.code)
                    }else{
                       Modal.confirm({
                        title: '创建需求',
                        content: '请先点击编辑按钮补充提交人',
                      })
                    }
                   
                  }
                  
                }>
                  创建需求
                </Button>


             </div>
            
           </>
         )
       },
    },
    
  ]
  const onSelectChange = (selectedRowKeys) => {
    setSelectedRowKeys(selectedRowKeys)
  }
  return (
    <div>
      <ProTable
        className="customTable"
        headerTitle=""
        rowKey="id"
        actionRef={actionRef}
        formRef={formRef}
        request={async (params, sorter, filter) => {
          console.log('sorter',sorter,filter)
          const relParams = {
            ...params,
            pageNo: params.current,
            createStartTime:params.createAt ? params.createAt[0] : '',
            createEndTime: params.createAt ? params.createAt[1] : '',
            
          }
          delete relParams.current
          delete relParams.createAt
          let respose = {}
          respose = await riskCampaignQuery(relParams)
          const { body, code } = respose
          console.log('body',body)
          if (code == '0') {
            return {
              data: body.data,
              total: body.totalCount,
              success: true,
            }
          }
        }}
        columns={columns}
        toolBarRender={() => [
          <Space key="distribute">
            <Button
              type="primary"
              disabled={selectedRowKeys?.length == 0}
              onClick={() => setDistributeModal(true)}>
              分配
            </Button>
          </Space>,
        ]}
        search={{
          defaultCollapsed: false,
          labelWidth: 120,
          optionRender: (searchConfig, formProps, dom) => [
            ...dom.reverse(),
            // <Button
            //   key="old"
            //   onClick={() => {
            //     goto('/bench/approval-old')
            //   }}>
            //   旧版审批
            // </Button>,
          ],
        }}
        rowSelection={{
          selectedRowKeys,
          onChange: onSelectChange,
        }}

        manualRequest={false}
      />
      <ModalForm
          title="分配活动"
         
          open={distributeModal}
          form={distributeForm}
          width={500}
          autoFocusFirstInput
          modalProps={{
            destroyOnClose: true,
            onCancel: () => {
              distributeForm.resetFields()
              setDistributeModal(false)
            },
          }}
          submitTimeout={2000}
          submitter={{
            searchConfig: {
              submitText: '分配',
            },
          }}
          onFinish={async (values) => {
            console.log('values',values,selectedRowKeys)
            const { code } = await distributeCampaign({
              ids:selectedRowKeys,
              ...values,
            })
            if (code === '0') {
              message.success('提交成功')
              actionRef.current.reload()
              setDistributeModal(false)
            }

          }}
          
          >

            <ProFormSelect
              name="user"
              label="处理人"
              fieldProps={{
                showSearch: true,
                options: enumList?.RiskCampaignHandler,
               // fieldNames: { label: 'nameZh', value: 'code' },
              }}
              // disabled={operType === 'edit'}
              rules={[{ required: true, message: '不能为空' }]}
            />
      </ModalForm>
      <ModalForm
          title="无需处理？"
         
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
              ids:[currentRecord?.code],
            })
            if (code === '0') {
              message.success('操作成功')
              actionRef.current.reload()
              setCancelModal(false)
            }

          }}
          
          >

           是否确认当前营销活动无需处理？
      </ModalForm>


     
    </div>
  )
}
export default Index
