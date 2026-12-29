import React, { useState, useMemo, useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Table, Select, Input } from 'antd'
const { TextArea } = Input
import { getTestNotes, testCaseJobcode } from '@/services/demand-detail'
import './index.scss'
import './index.ctc.css'
export default function Index(props) {
  const { dataSource } = props
  const [guide, setGuide] = useState([]) //开发指引
  const [caseParam, setCase] = useState([])
  const actionRef = useRef()
  const { enumList, enumMap } = useSelector(({ enumList, userInfo, enumMap }) => {
    return { enumList, userInfo, enumMap }
  })
  useEffect(() => {
    const init = async () => {
      const result = await getTestNotes()
      const testCase = await testCaseJobcode(dataSource.jobCode)
      let data = []
      if (result.code == '0') {
        //ID是随便取的，table必须要一个key，不唯一即可
        data = [
          { id: 'cheshi001', title: '测试操作指引', detail: result.body.testNotes },
          { id: 'cheshi002', title: '风险识别自助测试操作手册', detail: result.body.operateUrl },
          { id: 'cheshi003', title: '风控测试用例配置地址', detail: result.body.caseUrl },
        ]
        setGuide(data)
      }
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
  ]

  return (
    <div className="mt20">
      <div className="fwb fs18">风险识别自助接入-测试阶段</div>
      <div className="mt20 fs16 fwb">测试指引</div>
      <Table
        rowKey={'id'}
        columns={[
          { title: '标题', dataIndex: 'title' },
          {
            title: '详情',
            dataIndex: 'detail',
            render: (val) => {
              if (val.indexOf('http') > -1) {
                return (
                  <a href={val} target="_blank">
                    参考链接
                  </a>
                )
              } else {
                return <span className="wsbs">{val}</span>
              }
            },
          },
        ]}
        dataSource={guide}
        pagination={false}
        bordered></Table>
      <div className="mt20 fs16 fwb">测试用例</div>
      <Table rowKey={'id'} size="small" columns={columns} dataSource={caseParam} bordered></Table>
    </div>
  )
}
