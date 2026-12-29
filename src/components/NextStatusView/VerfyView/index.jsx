import React, { useState, useMemo, useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Table, Select, Input, message, Button } from 'antd'
const { TextArea } = Input
import { testCaseJobcode, testCase } from '@/services/demand-detail'
import { nseSite } from '@/config/serviceUrl'
import { getEnv } from '@/util/env'
import './index.scss'
import './index.ctc.css'
import dayjs from 'dayjs'
export default function Index(props) {
  const { dataSource } = props
  const [guide, setGuide] = useState([]) //开发指引
  const [caseParam, setCase] = useState([])
  const { enumList, enumMap } = useSelector(({ enumList, userInfo, enumMap }) => {
    return { enumList, userInfo, enumMap }
  })
  const env = getEnv()
  useEffect(() => {
    const init = async () => {
      const testCase = await testCaseJobcode(dataSource.jobCode)
      if (testCase.code == '0') {
        setCase(testCase.body)
      }
    }
    init()
  }, [])
  const columns = [
    {
      title: '编号',
      dataIndex: 'caseNo',
    },
    {
      title: '请求参数',
      children: [
        {
          title: 'serverFrom',
          dataIndex: 'serverFrom',
        },
        {
          title: 'platform',
          dataIndex: 'platform',
          render: (_) => {
            return <span>{enumMap.MarketPlatform[_]}</span>
          },
        },
        {
          title: 'extension.activityId',
          dataIndex: 'activityId',
        },
        {
          title: 'extension.activityName',
          dataIndex: 'activityName',
        },
        {
          title: 'extension.activityType',
          dataIndex: 'activityType',
          render:(_,record)=>{
            return <span>{enumMap.ActivityType[_]}</span>
          }
        },
        {
          title: 'scene',
          dataIndex: 'scene',
        },
        {
          title: 'extension.invokeId',
          dataIndex: 'invokeId',
        },
        {
          title: 'extension.pageSrc',
          dataIndex: 'pageSrc',
          render: (_) => {
            return <span>{enumMap.PageSrc[_]}</span>
          },
        },
      ],
    },
    {
      title: '返回参数',
      children: [
        {
          title: 'riskLevel',
          dataIndex: 'riskLevel',
        },
      ],
    },
    {
      title: '查看链接',
      dataIndex: '',
      render: (_, record) => {
        // const day = dayjs().format('YYYY-MM-DD')
        // const startTime = `${day} 00:00:00`
        // const endTime = `${day} 23:59:59`
        // const cp = dataSource.marketPlatform.includes('TRIP') ? 'CP0006062' : 'CP0006061'
        // const domain= env == 'pro' ? nseSite['pro'] : nseSite['fat']
        // const url = `${domain}/event-query?bypass=0&current=1&dateRange=${startTime}&dateRange=${endTime}&eventPoint=${cp}&pageSize=20&riskDomain=&sourceChannel=CHN-Trip
        // &column02=${record.scene}&column03=${record.activityId}&column05=${record.serverFrom}&column06=${record.platform}&column07=${record.invokeId}&column08=${record.pageSrc}`
        return (
          <Button
            onClick={() => {
              window.open(record.url)
            }}>
            事件详情
          </Button>
        )
      },
    },
    {
      title: '验证结果',
      dataIndex: 'status',
      render: (_, record) => {
        return (
          <Select
            style={{ width: '100px' }}
            defaultValue={_}
            disabled={dataSource.status == 'verfy' ? false : true} //验证阶段才可以改
            onChange={async (value) => {
              const param = [{ ...record, pass: value }]
              const result = await testCase([{ ...record, status: value }])
              if (result.code == '0') {
                message.success('操作成功')
              } else {
                message.warning(result.message || '操作失败')
              }
            }}
            options={enumList.TestCaseStatus}
          />
        )
      },
    },
  ]

  return (
    <div className="mt20">
      <div className="fwb fs16">风险识别自助接入-生产验证</div>
      <div className="mt20 fs16 fwb">生产验证指引</div>
      <Table
        rowKey={'id'}
        columns={[
          { title: '标题', dataIndex: 'title' },
          {
            title: '详情',
            dataIndex: 'detail',
            render: (_) => {
              return <span className="wsbs">{_}</span>
            },
          },
        ]}
        dataSource={[
          {
            id: 'zhiying001',
            title: '验证操作指引',
            detail: `1.点击查询链接，前往引擎验证\n2.回填验证结果\n3.循环前两步直至所有生产验证用例验证通过\n`,
          },
        ]}
        pagination={false}
        bordered></Table>
      <div className="mt20 fs16 fwb">生产验证用例</div>
      <Table rowKey={'id'} size="small" columns={columns} dataSource={caseParam} bordered></Table>
    </div>
  )
}
