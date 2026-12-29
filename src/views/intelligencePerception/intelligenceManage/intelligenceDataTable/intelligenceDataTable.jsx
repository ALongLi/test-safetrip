import React, { useEffect, useState } from 'react'
import ProTable from 'csr!@ant-design/pro-table'
import { Button, message, Space, Modal, Form, Input, Radio, Row, Col } from 'antd'
import './intelligenceDataTable.scss'
import { ProFormSelect, ProFormText } from '@ant-design/pro-form'
import { saveToSampleLib, getBatchId } from '@/services/IntelligencePerception'
import { getEnv } from '@/util'
import { regionEnum, region } from '@/util/env'
import AuthWrapper from '@/components/AuthWrapper'
const FormItem = Form.Item
const { TextArea } = Input
const formLayout = {
  labelCol: { span: 5 },
  wrapperCol: { span: 17 },
}

//去重 + 初始排序：按订单时间倒序
const deleteRepeat = (dataList) => {
  const newMap = {}
  // 去重
  dataList?.map(item => {
    newMap[item?.orderId] = item
  })
  // 排序
  const newSortedArr = Object.values(newMap)?.sort((a, b) => {
    return new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime()
  })
  return newSortedArr
}

const IntelligenceDataTable = ({ actionRef, no, isIM, type, ext, linkUrl, enumMap, hasAuth, setDealModalShow, setDealType, setIsInfoModalView }) => {
  const { orderList } = ext
  const [sampleForm] = Form.useForm()
  const [selectedRowKeys, setSelectedRowKeys] = useState([])
  const [isSampleModalShow, setIsSampleModalShow] = useState(false)
  const [dataSource, setDataSource] = useState(deleteRepeat(orderList))
  const [showDataSource, setShowDataSource] = useState(deleteRepeat(orderList))
  const [showViewEntrance, setShowViewEntrance] = useState(ext?.sampleLibSaveCount > 0)
  const [productLine, setProductLine] = useState('')
  const [matchText, setMatchText] = useState('')

  const columns = [
    {
      title: '产线',
      dataIndex: 'orderType',
      sorter: (a, b) => a?.orderType - b?.orderType,
      valueEnum: enumMap?.orderTypeMap,
    },
    {
      title: '订单id',
      dataIndex: 'orderId',
      sorter: (a, b) => a?.orderId - b?.orderId,
      render: (_, { orderId, orderType }) => {
        const newUrl = linkUrl['hrefForOrderId']
        return <a onClick={() => { window.open(newUrl?.replace('{orderId}', orderId).replace('{orderType}', orderType)) }}>{orderId}</a>
      }
    },
    {
      title: '用户UID',
      dataIndex: 'uid',
      sorter: (a, b) => (a?.uid || '').localeCompare((b?.uid || ''), 'zh-CN'),
      render: (_, { uid }) => {
        const newUrl = linkUrl['hrefForUid']
        return <a onClick={() => { window.open(newUrl?.replace('{uid}', uid)) }}>{uid}</a>
      }
    },
    {
      title: '订单时间',
      dataIndex: 'orderDate',
      sorter: (a, b) => new Date(a?.orderDate).getTime() - new Date(b?.orderDate).getTime(),
    },
    {
      title: '订单额',
      dataIndex: 'orderAmount',
      sorter: (a, b) => a?.orderAmount - b?.orderAmount,
      render: (_, { orderAmount }) => {
        return <>{parseFloat(orderAmount).toFixed(2)}</>
      }
    },
    {
      title: '支付方式',
      dataIndex: 'payType',
      sorter: (a, b) => (a?.payType || '').localeCompare((b?.payType || ''), 'zh-CN'),
    },
    {
      title: '订单描述',
      dataIndex: 'orderDesc',
      sorter: (a, b) => (a?.orderDesc || '').localeCompare((b?.orderDesc || ''), 'zh-CN'),
    },
    //礼品卡时，这些字段不需要
    ...!isIM ? [{
      title: '站点',
      dataIndex: 'locale',
      sorter: (a, b) => (a?.locale || '').localeCompare((b?.locale || ''), 'zh-CN'),
    },
    {
      title: '卡国',
      dataIndex: 'carbin_nationality',
      sorter: (a, b) => (a?.carbin_nationality || '').localeCompare((b?.carbin_nationality || ''), 'zh-CN'),
    },
    {
      title: '币种',
      dataIndex: 'currency',
      sorter: (a, b) => (a?.currency || '').localeCompare((b?.currency || ''), 'zh-CN'),
    },
    {
      title: '平台',
      dataIndex: 'orderPlatform',
      sorter: (a, b) => (a?.orderPlatform || '').localeCompare((b?.orderPlatform || ''), 'zh-CN'),
    }] : []
  ]
  const [allCol, setAllCol] = useState(columns)

  useEffect(() => {
    if (enumMap?.orderTypeMap) {
      const extraColName = {} //额外的列信息--从sampleLibExtendInfo字段里取
      orderList.map(recordItem => {
        if (recordItem?.sampleLibExtendInfo && recordItem.sampleLibExtendInfo.length != 0) {
          const extraColObj = JSON.parse(recordItem?.sampleLibExtendInfo)
          Object.keys(extraColObj).map(key => {
            if (extraColObj[key].length != 0 && !Object.keys(extraColName).includes(key)) {
              extraColName[key] = {
                title: key,
                dataIndex: key,
                sorter: (a, b) => {
                  const preData = a?.sampleLibExtendInfo && a?.sampleLibExtendInfo.length != 0 ? JSON.parse(a?.sampleLibExtendInfo)[key] || '' : ''
                  const nextData = b?.sampleLibExtendInfo && b?.sampleLibExtendInfo.length != 0 ? JSON.parse(b?.sampleLibExtendInfo)[key] || '' : ''
                  const isNumber = typeof preData == 'number' || typeof nextData == 'number'
                  return isNumber ? preData - nextData : preData.localeCompare(nextData, 'zh-CN')
                },
                render: (_, { sampleLibExtendInfo }) => {
                  let value = JSON.parse(sampleLibExtendInfo)?.[key] || ''
                  if (typeof value == 'string' && value.startsWith('http')) {
                    const linkArr = value.split(',')
                    return <>{linkArr.map((item, index) => {
                      let label = item
                      if (key == '会话ID地址') {
                        const parsedUrl = new URL(item);
                        const params = new URLSearchParams(parsedUrl.search);
                        label = params.get('inputTypeContent')
                      }
                      return <div><a key={index} href={item} style={{ wordBreak: 'break-all' }}>{label}</a></div>
                    })}</>
                  } else {
                    return <div>{sampleLibExtendInfo.length != 0 ? value : null}</div>
                  }
                }
              }
            }

          })
        }
      })
      setAllCol([...columns, ...Object.values(extraColName)])
    }
  }, [enumMap])




  const getProductLineMap = () => {
    // 取出orderList所有的产线
    const productLineMap = {}

    orderList.map(item => {
      productLineMap[item?.orderType] = enumMap?.orderTypeMap?.[item?.orderType] || item?.orderType
    })
    return productLineMap
  }


  //加入样本库
  /**
   * type:primary--加入样本库 assist--保存并协查  info--保存并通知
   */
  const handleOk = async (type) => {
    const values = await sampleForm.validateFields()
    const { code, message: msg } = await saveToSampleLib({
      ...values,
      no, //情报编号
      orderIdList: selectedRowKeys,
      caseLibTypeName: enumMap?.caseLibTypeMap[values?.caseLibTypeCode]
    })
    if (code == '0') {
      message.success(msg || '添加成功')
      setIsSampleModalShow(false)
      setShowViewEntrance(true)
      setSelectedRowKeys([])
      sampleForm.resetFields()
      actionRef.current.reload() //日志表格数据刷新
      if (type == 'assist') {
        setDealType('assist')
        setDealModalShow(true)
      } else if (type == 'info') {
        setIsInfoModalView(true)
      }
    } else {
      message.info(msg || '添加失败')
    }

  }

  //查看已录样本
  const viewSample = () => {
    const env = getEnv()
    let url = env == 'pro' ?
      region == regionEnum.SHA ? 'http://front.risk.ctripcorp.com/offline4j/sample-library?menu=sub13&title=%E6%A0%B7%E6%9C%AC%E5%BA%93&workId={no}'
        : 'http://front.risk.sgp.tripws.com/offline4j/sample-library?menu=sub13&title=%E6%A0%B7%E6%9C%AC%E5%BA%93&workId={no}'
      : 'http://offlineweb.risk.fat254.qa.nt.ctripcorp.com/offline4j/sample-library?menu=sub13&title=%E6%A0%B7%E6%9C%AC%E5%BA%93&workId={no}'
    window.open(url.replace('{no}', no))
  }

  const filterProductLine = (val) => {
    setProductLine(val)
    filterShowData(matchText, val)
  }

  /**
   * 文本匹配
   */
  const getMatchData = (value) => {
    const newVal = value.trim()
    setMatchText(newVal)
    filterShowData(newVal, productLine)
  }

  /**
   * 根据文本匹配输入框(text) 和 产线下拉框(line) 筛选出符合条件的数据 
   * @param {*} text 模糊匹配文本
   * @param {*} line 产线
   */
  const filterShowData = (text, line) => {
    let filterArr
    let filterKeys = [] //保存筛选出来的所有的key,便于校验勾选项
    if (text?.trim().length == 0 && !line) {// 1.两个搜索条件都为空
      filterArr = dataSource
    } else if (text?.trim().length == 0 && line) { //2.文本内容清空了，产线有值 =>筛选出匹配产线
      filterArr = dataSource.filter(item => item.orderType == line)
    } else if (text?.trim().length != 0) { //3文本匹配有值，产线有/无
      // 文本匹配和产线都有值
      filterArr = dataSource.filter(recordItem => {
        if (line && (recordItem.orderType != line)) return false //产线校验
        let isCheck = false //内容校验
        let wholeRecord = { ...recordItem, ...recordItem?.sampleLibExtendInfo }
        if (enumMap?.orderTypeMap?.[wholeRecord?.orderType].indexOf(text) > -1) { //输入的是产线枚举label
          isCheck = true
        } else {
          for (let key in wholeRecord) {
            if (String(wholeRecord[key]).indexOf(text) > -1) {
              isCheck = true
              filterKeys.push(wholeRecord['orderId'])
            }
          }
        }
        return isCheck
      })

    }
    setShowDataSource(filterArr)
    // 如果之前选中的，但是此时经过筛选后，已经不在页面展示，则丢弃
    setSelectedRowKeys(selectedRowKeys.filter(key => filterKeys.includes(key)))

  }


  return (
    <div className='intelligence-table-container' style={{ maxWidth: '100%' }}>
      <ProTable
        search={false}
        rowKey="orderId"
        // columns={columns}
        columns={allCol}
        dataSource={showDataSource}
        rowSelection={type == 'edit' ? {
          selectedRowKeys,
          onChange: (selectedRowKeys) => {
            setSelectedRowKeys(selectedRowKeys)
          },
        } : false}
        scroll={showDataSource?.length != 0 ? { y: 650, x: 1500 } : null}
        toolBarRender={() => [
          <Space key='deal' style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
            {/* 左侧 */}
            <div style={{ marginleft: '0px' }}>
              {type == 'edit' && <AuthWrapper auth={['FP31225']}><Button
                key="add"
                type="primary"
                disabled={selectedRowKeys.length == 0 || !hasAuth}
                onClick={async () => {
                  sampleForm.resetFields()
                  // 获取批次编号
                  const { code, body, message: msg } = await getBatchId({ no })
                  if (code == '0') {
                    //业务场景是礼品卡的情报，自动默认选中--异常感知_IM_C礼品卡诈骗 todo
                    sampleForm.setFieldsValue({
                      batchId: body,
                      ...isIM ? { caseLibTypeCode: 'exaw_IM_cgiftcardfraud' } : {}
                    })
                    setIsSampleModalShow(true)
                  } else {
                    message.info(msg || '生成批次编号失败')
                  }
                }}>
                加入样本库
              </Button></AuthWrapper>}
              {/* 只有操作过样本录入后，才会显示 */}
              {showViewEntrance && <a key='sample' style={{ display: 'inline-block', marginLeft: '8px' }} onClick={viewSample}>
                (点击查看已录样本)
              </a>}
            </div>
            {/* 右侧 */}
            {type == 'edit' && <Space size='large'>
              <ProFormText placeholder='文本匹配' onChange={e => getMatchData(e.target.value)} />
              <ProFormSelect
                label='产线'
                allowClear
                showSearch
                placeholder="请选择产线"
                style={{ width: '150px' }}
                valueEnum={getProductLineMap}
                onChange={val => filterProductLine(val)}
              />
            </Space>}
          </Space>
        ]}
        options={{
          reload: false,
          density: false,
          fullScreen: false,
          setting: false

        }}
        pagination={{
          defaultCurrent: 1,
          pageSize: 100,
          pageSizeOptions: ['100', '500', '1000']

        }}
      />

      {/* 加入样本库 */}
      <div className="add-sample-container">
        <Modal title="加入样本库" open={isSampleModalShow} footer={false} onCancel={() => { setIsSampleModalShow(false) }}>
          <Form form={sampleForm} {...formLayout}>
            <div style={{ margin: '12px 15px' }}>当前选中{selectedRowKeys.length}条数据</div>
            <FormItem name="caseLibTypeCode" label="案件库类型" rules={[{ required: true, message: '请选择！' }]}>
              <ProFormSelect placeholder='请选择' valueEnum={enumMap?.caseLibTypeMap} style={{ width: '250px' }} showSearch />
            </FormItem>
            <FormItem name='riskTag' label='风险标签'>
              <Radio.Group
                buttonStyle="solid"
                className="my-radio-group"
              >
                <Row gutter={[15, 15]}>
                  <Col><Radio.Button value={'black'}>黑</Radio.Button></Col>
                  <Col><Radio.Button value={'white'}>白</Radio.Button></Col>
                  <Col><Radio.Button value={'grey'}>灰</Radio.Button></Col>
                </Row>
              </Radio.Group>
            </FormItem>
            <FormItem name="riskLevel" label="风险等级">
              <ProFormSelect placeholder='请选择' valueEnum={{ 1: '1级(极低风险)', 2: '2级(低风险)', 3: '3级(中风险)', 4: '4级(高风险)', 5: '5级(极高风险)' }} style={{ width: '250px' }} />
            </FormItem>
            <FormItem name="batchId" label="批次编号">
              <Input style={{ width: '250px' }} />
            </FormItem>
            <FormItem name="markRemark" label="处理备注">
              <TextArea placeholder='请输入' />
            </FormItem>
            <div style={{ display: 'flex', justifyContent: 'space-around' }}>
              <Button type='primary' onClick={() => { handleOk('primary') }}>保存</Button>
              <Button type='primary' onClick={() => { handleOk('assist') }}>保存并协查</Button>
              <Button type='primary' onClick={() => { handleOk('info') }}>保存并通知</Button>
              <Button onClick={() => { setIsSampleModalShow(false) }}>关闭</Button>
            </div>
          </Form>
        </Modal>
      </div>
    </div>
  )
}
export default IntelligenceDataTable