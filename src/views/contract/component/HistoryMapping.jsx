import React, { useState, useRef, useEffect, useImperativeHandle } from 'react'
import { EditableProTable } from '@ant-design/pro-table'
import { Form, Card, Button, Select, Popover, message, Popconfirm, Modal, Table, Space } from 'antd'
import ProTable from '@ant-design/pro-table'
import { ExclamationCircleOutlined } from '@ant-design/icons'
const { confirm } = Modal
import { queryServiceList } from '@/services/accessContract'
import { querystring } from '@ctrip/nfes-util'
import './HistoryMapping.ctc.css'

function Index(props) {
  const { goto, query } = props
  const { type, serviceName, serviceCode,eventName } = query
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
      dataIndex: 'remark',
    },
    // {
    //   title: '创建人',
    //   dataIndex: 'createUserName',
    // },
    // {
    //   title: '创建时间',
    //   dataIndex: 'createAt',
    // },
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
        const { serviceName, ruleVersion, serviceCode,eventName,serviceContractId } = record
        return (
          <Space size="middle">
            <a
              onClick={() => {
                goto(`contract/accessManage/contractDetail?serviceContractId=${serviceContractId}&eventName=${eventName}&serviceName=${serviceName}&serviceCode=${serviceCode}&type=view`)
              }}>
              查看
            </a>
            <a
              disable={true}
              onClick={() => {
                goto(`contract/accessManage/contractDetail?serviceContractId=${serviceContractId}&eventName=${eventName}&serviceName=${serviceName}&serviceCode=${serviceCode}&type=edit`)
              }}>
              编辑
            </a>
          </Space>
        )
      },
    },
  ]

  useEffect(() => {
    const result = async () => {
      const data = await queryServiceList({ serviceCode, serviceName,eventName })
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
    </Card>
  )
}
export default Index
