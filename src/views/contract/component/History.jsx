import React, { useState, useRef, useEffect, useImperativeHandle } from 'react'
import { EditableProTable } from '@ant-design/pro-table'
import { Form, Card, Button, Select, Popover, message, Popconfirm, Modal, Table, Space } from 'antd'
import ProTable from '@ant-design/pro-table'
import { ExclamationCircleOutlined } from '@ant-design/icons'
const { confirm } = Modal
import { queryVersionList, queryDiff, revert } from '@/services/contract'
import { querystring } from '@ctrip/nfes-util'
import './History.ctc.css'
import './History.scss'

function Index(props) {
  const { goto, query } = props
  const { type, serviceName, serviceCode, ruleVersion } = query
  const [dataSource, setDataSource] = useState([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [diffView, setDiffView] = useState([])
  const epNo = querystring('epNo', location.href)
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
      dataIndex: 'comment',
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
            <a
              onClick={() => {
                goto(
                  `/contract/contractService/detailsView?serviceName=${serviceName}&serviceCode=${serviceCode}&ruleVersion=${ruleVersion}&type=view`
                )
              }}>
              查看
            </a>
            <a
              disable={true}
              onClick={() => {
                // rollback(record)
                goto(
                  `/contract/contractService/details?serviceName=${serviceName}&serviceCode=${serviceCode}&ruleVersion=${ruleVersion}&type=edit`
                )
              }}>
              编辑
            </a>
          </Space>
        )
      },
    },
  ]
  const rollback = async (record) => {
    const { ruleVersion, serviceName, serviceCode } = record
    confirm({
      title: '回退提示',
      icon: <ExclamationCircleOutlined />,
      content: `确定要回退吗`,
      onOk: async () => {
        const result = await revert({ serviceName, serviceCode, ruleVersion })
        if (result.code == '0') {
          Modal.info({
            title: '回退提示',
            content: <div>回退成功</div>,
            onOk() {
              goto('/contract/contractService')
            },
          })
        } else {
          message.error('回退失败')
        }
      },
      onCancel() {
        console.log('Cancel')
      },
    })
  }
  useEffect(() => {
    const result = async () => {
      const data = await queryVersionList({ serviceCode, serviceName })
      if (data.code == '0') {
        setDataSource(data.body)
      }
    }
    result()
  }, [])
  return (
    <Card title="历史版本">
      <ProTable
        rowKey="version"
        columns={columns}
        toolbar={false}
        search={false}
        dataSource={dataSource}
        size="large"
        options={{ density: false }}
      />
      <Modal
        title="版本比对详情"
        footer={false}
        width={'70%'}
        open={isModalOpen}
        onCancel={() => {
          setIsModalOpen(false)
        }}>
        {diffView}
      </Modal>
    </Card>
  )
}
export default Index
