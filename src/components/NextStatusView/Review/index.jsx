import React, { useState, useMemo, useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Card, Row, Col, Descriptions, Table, Button, Modal } from 'antd'
import { EditableProTable } from 'csr!@ant-design/pro-table'
import AuthWrapper from '@/components/AuthWrapper'
import { review } from '@/services/demand-detail'
import './index.scss'
import './index.ctc.css'
export default function Index(props) {
  const { dataSource, callback } = props
  const [editableKeys, setEditableRowKeys] = useState([])
  const { enumMap = {}, userInfo } = useSelector(({ enumList, userInfo, enumMap }) => {
    return { enumList, userInfo, enumMap }
  })
  const actionRef = useRef()
  const otherActicity = []
  if (dataSource.type != 'MARKET_RISK') {
    //非营销风险评审，组装下它的数据
    otherActicity.push({
      code: '1', //这里code没什么用，标识这条记录唯一的编号
      name: dataSource.name,
      status: dataSource.status,
      updateAt: dataSource.updateAt,
      riskMessage: dataSource.riskMessage,
    })
  }

  const reviewColumn = [
    {
      title: '子场景名称',
      dataIndex: 'activityName',
      editable: false,
    },
    {
      title: '结果',
      dataIndex: 'status',
      valueEnum: {
        review: '评审中',
        pass: '评审通过',
      },
      width: '200px',
      // render: (val, record) => {
      //   return (
      //     <span style={{ color: record.status == 'review' ? 'ff0000' : null }}>
      //       {enumMap?.Status[record.status]}
      //     </span>
      //   )
      // },
    },
    {
      title: '风控建议',
      dataIndex: 'riskMessage',
    },
    {
      title: '接入方式',
      dataIndex: 'accessWay',
      width: 200,
      valueType: 'select',
      valueEnum: enumMap.AccessWay,
    },
    {
      title: '接入时机',
      dataIndex: 'pageSrc',
      width: 200,
      valueType: 'select',
      valueEnum: enumMap.PageSrc,
      fieldProps: {
        mode: 'multiple',
      },
    },
    {
      title: '更新时间',
      dataIndex: 'updateAt',
      editable: false,
    },
    {
      title: '操作',
      valueType: 'option',
      width: 100,
      render: (text, record, _, action) => {
        let dom = []
        if (dataSource.status == 'review') {
          //审核中状态，显示编辑按钮
          dom.push(
            <AuthWrapper auth={['FP28580']}>
              <a
                key="editable"
                onClick={() => {
                  action?.startEditable?.(record.code)
                }}>
                编辑
              </a>
            </AuthWrapper>
          )
        }
        return dom
      },
    },
  ]
  const reviewColumnOther = [
    {
      title: '需求名称',
      dataIndex: 'name',
      editable: false,
    },
    {
      title: '结果',
      dataIndex: 'status',
      valueEnum: {
        review: '评审中',
        pass: '评审通过',
        online:'线上',
        discard:'作废'
      },
      width: '200px',
      editable: false,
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
    {
      title: '操作',
      valueType: 'option',
      width: 200,
      render: (text, record, _, action) => {
        let dom = []
        if (dataSource.status == 'review') {
          //审核中状态，显示编辑按钮
          dom.push(
            <AuthWrapper auth={['FP28580']}>
              <a
                key="editable"
                onClick={() => {
                  action?.startEditable?.(record.code)
                }}>
                编辑
              </a>
            </AuthWrapper>
          )
        }
        return dom
      },
    },
  ]
  return (
    <>
      <div className="w100b h1 bgce8e5e5 mt10"></div>
      <div className="fs16 fwb mt24 mb24">评审意见</div>
      <EditableProTable
        columns={dataSource.type == 'MARKET_RISK' ? reviewColumn : reviewColumnOther}
        rowKey="code"
        actionRef={actionRef}
        value={dataSource.type == 'MARKET_RISK' ? dataSource.subActivities : otherActicity}
        rowClassName={(record, index) => {
          return 'scrictTest_Row'
        }}
        toolBarRender={false}
        recordCreatorProps={false}
        editable={{
          type: 'multiple',
          editableKeys,
          onSave: async (rowKey, data, row) => {
            let param = {}
            //详审意见传参，营销风险评审和其它类型报文不一样
            if (dataSource.type == 'MARKET_RISK') {
              param = {
                activityReviewRequests: [
                  {
                    activityName: data.activityName,
                    code: data.code,
                    riskMessage: data.riskMessage,
                    status: data.status,
                    accessWay: data.accessWay,
                    pageSrc: data.pageSrc,
                  },
                ],
                jobCode: dataSource.jobCode,
              }
            } else {
              param = {
                riskMessage: data.riskMessage,
                jobCode: dataSource.jobCode,
              }
            }
            const result = await review(param)
            callback && callback()
          },
          onChange: setEditableRowKeys,
          actionRender: (row, config, defaultDoms) => {
            return [defaultDoms.save, defaultDoms.cancel]
          },
          onValuesChange: (record, recordList) => {
            // console.log(recordList, 'recordList')
            // onChange(recordList)
          },
        }}
      />
    </>
  )
}
