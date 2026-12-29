import ProTable from 'csr!@ant-design/pro-table'
import { Button, Space } from 'antd'
import { PoweroffOutlined, PlusOutlined } from '@ant-design/icons'
import AuthWrapper from '@/components/AuthWrapper'
import { safeQuery } from '@/services/my'
import { useDispatch, useSelector } from 'react-redux'
import './index.ctc.css'
import './index.scss'
import { useRef } from 'react'
function Index(props) {
  const { goto } = props
  const actionRef = useRef()
  const formRef = useRef()
  const { enumMap } = useSelector(({ enumList, userInfo,enumMap }) => {
    return { enumList, userInfo,enumMap }
  })
  const columns = [
    {
      title: '需求编号',
      dataIndex: 'jobCode',
    },
    {
      title: '需求类型',
      dataIndex: 'type',
      valueEnum:enumMap.CampaignType
    },
    {
      title: '是否自动化',
      dataIndex: 'isAuto',
      valueType: 'select',
      valueEnum: {
        true: { text: '是' },
        false: { text: '否' },
      },
    },
    {
      title: '提交人',
      dataIndex: 'submitter',
    },
    {
      title: '所属部门',
      dataIndex: 'department',
    },
    {
      title: '需求名称',
      dataIndex: 'name',
    },
    {
      title: '需求创建时间',
      dataIndex: 'createAt',
      valueType: 'date',
    },
    {
      title: '预计上线时间',
      dataIndex: 'launchDate',
      hideInSearch: true,
    },
    {
      title: '风险建议状态',
      dataIndex: 'status',
      hideInSearch: true,
      valueEnum:enumMap.Status
    },
    {
      title: '风险评估时间',
      dataIndex: 'reviewAt',
      hideInSearch: true,
    },
    {
      title: '操作',
      key: 'option',
      width: 100,
      valueType: 'option',
      fixed: 'right',
      align: 'center',
      render: (_, record) => [
        <a
          key="look"
          onClick={() => {
            goto(`/detailsView?id=${record.jobCode}`)
          }}>
          查看
        </a>,
        <a
          key="look"
          onClick={() => {
            goto(`/review?id=${record.jobCode}`)
          }}>
          审批
        </a>,
      ],
    },
  ]
  return (
    <div>
      <div className="fs20 mb20">需求列表</div>
      <ProTable
        className="customTable"
        headerTitle="需求列表"
        rowKey="demandId"
        actionRef={actionRef}
        formRef={formRef}
        request={async (params, sorter, filter) => {
          const relParams = {
            ...params,
            pageNo: params.current,
            status:['review','pass']
          }
          const { body, code } = await safeQuery(relParams)
          if (code == '0') {
            return {
              data: body.data,
              total:body.totalCount,
              success: true,
            }
          }
        }}
        columns={columns}
        toolBarRender={() => [
          <Space>
            {/* 创建入口已迁移到 /demand-create-v2，旧的 /detail 现在只会把人再转一次 */}
            <Button type="primary" icon={<PlusOutlined />} onClick={() => goto('/demand-create-v2')}>
              创建需求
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
        manualRequest={false}
      />
    </div>
  )
}
export default Index
