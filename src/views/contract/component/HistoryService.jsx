import React, { useState, useEffect } from 'react'
import { Form, Card, Select, message, Modal, Table, Space, Input, Tag } from 'antd'
import ProTable from '@ant-design/pro-table'
const { confirm } = Modal
import { queryVersionList, copyContractService } from '@/services/accessContract'
import { serviceEnum } from '@/config/eventConfigEnum'
import { querystring } from '@ctrip/nfes-util'
import AuthWrapper from '@/components/AuthWrapper'
import './HistoryService.ctc.css'
import './History.scss'

function Index(props) {
  const { goto, query, contractData } = props
  const { type, eventName, ruleVersion } = query
  const [dataSource, setDataSource] = useState([])

  const [copyModalVisible, setCopyModalVisible] = useState(false)
  const [currentRecord, setCurrentRecord] = useState(null)
  const [copyLoading, setCopyLoading] = useState(false)
  const [form] = Form.useForm()

  const epNo = querystring('epNo', location.href)

  const handleCopyConfirm = async () => {
    try {
      setCopyLoading(true)
      const values = await form.validateFields()
      // 构造接口参数
      const params = {
        eventName: eventName,
        eventVersion: currentRecord.eventVersion,
        sourceServiceEncode: values.sourceServiceEncode,
        targetServiceEncode: currentRecord.serviceEncode,
      }
      const res = await copyContractService(params)

      if (res.code === '0') {
        message.success('复制成功')
        setCopyModalVisible(false)
        form.resetFields()
        // 刷新数据
        const data = await queryVersionList({ eventName })
        if (data.code == '0') setDataSource(data.body)
      } else {
        message.error(res.message || '复制失败')
      }
    } catch (error) {
      console.error('复制出错:', error)
    } finally {
      setCopyLoading(false)
    }
  }

  // 获取源服务编码选项
  const getSourceServiceOptions = () => {
    if (!contractData || !currentRecord) return []

    return contractData.map(item => ({
      label: item.serviceEncode,
      value: item.serviceEncode,
      disabled: item.serviceEncode === currentRecord.serviceEncode // 当前服务编码置灰
    }))
  }

  // 自定义展开图标渲染函数
  const customExpandIcon = ({ expanded, onExpand, record }) => {
    // 如果是当前版本
    if (record.ruleVersion == contractData[0]?.eventVersion) {
      return (
        <Tag
          color="blue"
        >
          当前
        </Tag>
      )
    }
    return (<></>)
  }

  // 设置当前行样式
  const setRowClassName = (record) => {
    if (record.ruleVersion == contractData[0]?.eventVersion) {
      return 'current-version-row'
    }
    return ''
  }

  const columns = [
    {
      title: '版本号',
      dataIndex: 'ruleVersion',
    },
    {
      title: '类别',
      dataIndex: 'status',
      valueEnum: {
        DRAFT: { text: '草稿版本', status: 'Warning' },
        GRAY: { text: '灰度版本', status: 'Processing' },
        ONLINE: { text: '线上版本', status: 'Processing' },
        HISTORY: { text: '历史版本', status: 'Default' },
      },
    },
    {
      title: '变更描述',
      dataIndex: 'remark',
    },
    {
      title: '创建人',
      dataIndex: 'createUserName',
    },
    {
      title: '创建时间',
      dataIndex: 'createAt',
    },
    {
      title: '更新人',
      dataIndex: 'updateUserName',
    },
    {
      title: '更新时间',
      dataIndex: 'updateAt',
    },
    {
      title: '操作',
      render: (_, record, rowIndex) => {
        const { serviceName, ruleVersion, serviceCode } = record
        return (
          <Space size="middle">
            <AuthWrapper auth={['FP37124']}>
              <a
                onClick={() => {
                  goto(
                    `/contract/accessManage/detailsView?eventName=${record.eventName}&ruleVersion=${record.ruleVersion}&type=view`
                  )
                }}>
                查看
              </a>
            </AuthWrapper>
            <AuthWrapper auth={['FP37123', 'FP37122']}>
              <a
                onClick={() => {
                  goto(
                    `/contract/accessManage/details?eventName=${record.eventName}&ruleVersion=${record.ruleVersion}&type=edit`
                  )
                }}>
                编辑
              </a>
            </AuthWrapper>
          </Space>
        )
      },
    },
  ]

  useEffect(() => {
    const result = async () => {
      const data = await queryVersionList({ eventName })
      if (data.code == '0') {
        setDataSource(data.body)
      }
    }
    result()
  }, [])
  const expandedRowRender = (row, index) => {
    const { status } = row
    return (
      <Table
        bordered
        columns={[
          {
            title: '接入服务',
            dataIndex: 'serviceName',
            key: 'date',
            render: (_, record) => {
              return serviceEnum[record.serviceName].text
            },
          },
          { title: '租户编码', dataIndex: 'tenantId' },
          { title: '服务编码', dataIndex: 'serviceEncode', key: 'name' },
          {
            title: '操作',
            key: 'operation',
            width: 150,
            valueType: 'option',
            render: (val, record) => {
              return (
                <Space size="middle">
                  <AuthWrapper auth={['FP37124']}>
                    <a
                      onClick={() => {
                        goto(
                          `contract/accessManage/contractDetail?serviceName=${record.serviceName}&serviceContractId=${record.serviceContractId}&type=view`
                        )
                      }}>
                      查看
                    </a>
                  </AuthWrapper>
                  <AuthWrapper auth={['FP37123', 'FP37122']}>
                    <a
                      className=""
                      onClick={() => {
                        goto(
                          `contract/accessManage/contractDetail?serviceName=${record.serviceName}&serviceContractId=${record.serviceContractId}&type=edit`
                        )
                      }}>
                      编辑
                    </a>
                  </AuthWrapper>
                  {status === 'DRAFT' && (
                    <AuthWrapper auth={['FP37123', 'FP37122']}>
                      <a
                        className=""
                        onClick={() => {
                          setCurrentRecord(record)
                          setCopyModalVisible(true)
                        }}>
                        复制
                      </a>
                    </AuthWrapper>
                  )}
                </Space>
              )
            },
          },
        ]}
        headerTitle={false}
        search={false}
        options={false}
        dataSource={contractData}
        pagination={false}
      />
    )
  }

  return (
    <Card title="历史版本">
      <ProTable
        rowKey="ruleVersion"
        columns={columns}
        toolbar={false}
        search={false}
        dataSource={dataSource}
        size="large"
        options={{ density: false }}
        rowClassName={setRowClassName} // 添加行样式
        expandable={{
          expandedRowRender,
          rowExpandable: (record) => {
            return record.ruleVersion == contractData[0]?.eventVersion
          },
          expandedRowKeys: [contractData[0]?.eventVersion],
          expandIcon: customExpandIcon  // 使用自定义图标
        }}
      />
      <Modal
        title="复制配置"
        open={copyModalVisible}
        confirmLoading={copyLoading}
        onOk={handleCopyConfirm}
        onCancel={() => {
          setCopyModalVisible(false)
          form.resetFields()
        }}
        destroyOnClose
      >
        <Form
          form={form}
          labelCol={{ span: 6 }}
          wrapperCol={{ span: 18 }}
        >
          <Form.Item
            label="源服务编码"
            name="sourceServiceEncode"
            rules={[{ required: true, message: '请选择源服务编码' }]}
          >
            <Select
              placeholder="请选择源服务编码"
              options={getSourceServiceOptions()}
            />
          </Form.Item>
          <Form.Item
            label="目标服务编码"
          >
            <Input
              value={currentRecord?.serviceEncode || ''}
              disabled
              placeholder="当前服务编码"
            />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  )
}

export default Index
