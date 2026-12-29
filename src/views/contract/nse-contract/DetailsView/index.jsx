import React, { useState, useCallback, useEffect, useRef } from 'react'
import { useSelector } from 'react-redux'
import { Button, Space, Card, Modal, message, Table, Col, Input, Tree } from 'antd'
import { EditableProTable } from '@ant-design/pro-table'
import ProDescriptions from '@ant-design/pro-descriptions'
import { UploadOutlined, LeftSquareTwoTone, RightSquareTwoTone } from '@ant-design/icons'
import {
  queryFieldList,
  detail,
  getEventPoints,
  getAllScene,
  getSceneDetail,
} from '@/services/nse-contract'
import { generateUUID } from '@/util'
import { convertListToMap } from '@/util/common'
import { showLoading, hideLoading } from '@/components/SpinLoading'
import { t } from '../locale'
import './index.ctc.css'
import './index.scss'

const layout = {
  labelCol: {
    xs: { span: 8 },
    sm: { span: 2 },
  },
  wrapperCol: {
    xs: { span: 16 },
    sm: { span: 10 },
  },
}
const formItemLayout = {
  // labelCol: {
  //   xs: { span: 3 },
  //   sm: { span: 3 },
  // },
  wrapperCol: {
    xs: { span: 24 },
    sm: { span: 24 },
  },
}

const Details = (props) => {
  const { query, goto, details: sourceDetail } = props
  const { type, epNo = '' } = query
  const [epNoAll, setEpNoAll] = useState({})
  const [treeData, setTreeData] = useState(sourceDetail.treeData)
  const [isExpand, setIsExpand] = useState(true)
  const recursion = (dataSource) => {
    return dataSource?.map((item) => {
      if (item?.children?.length > 0) {
        const newchildren = recursion(item?.children)
        return {
          ...item,
          id: generateUUID(),
          required: item.required ? 'Y' : 'N',
          children: newchildren,
        }
      } else {
        return {
          id: generateUUID(),
          ...item,
          children: null,
          required: item.required ? 'Y' : 'N',
        }
      }
    })
  }
  const [details, setDetail] = useState(() => {
    const newReqField = recursion(sourceDetail.requestFieldList)
    const newResField = recursion(sourceDetail.responseFieldList)
    return {
      epNo: sourceDetail.epNo,
      desc: sourceDetail.desc,
      requestFieldList: newReqField,
      responseFieldList: newResField,
    }
  })
  const [backupEditData, setBackUpData] = useState({
    requestFieldList: details.requestFieldList,
    responseFieldList: details.responseFieldList,
  })

  useEffect(() => {
    const init = async () => {
      const res = await getEventPoints()
      // const leftContractList = await getAllScene(query.epNo)

      const map = convertListToMap('value', 'label', res.body)
      setEpNoAll({
        list: res.body,
        map,
      })
      // setTreeData(leftContractList.body)
    }
    init()
  }, [])

  const columns = [
    {
      title: <span className="item-required">{t('nseContract.column.fieldName')}</span>,
      dataIndex: 'name',
    },
    {
      title: t('nseContract.column.type'),
      dataIndex: 'type',
    },
    {
      title: t('nseContract.column.required'),
      dataIndex: 'required',
      valueEnum: {
        Y: t('nseContract.label.yes'),
        N: t('nseContract.label.no'),
      },
    },
    {
      title: t('nseContract.column.fieldDesc'),
      dataIndex: 'desc',
      width: '280px',
      render: (_, record) => {
        return <span className="wsbs wbba ">{record.desc}</span>
      },
    },
    {
      title: t('nseContract.column.enumRemark'),
      dataIndex: 'remark',
      width: '280px',
      render: (_, record) => {
        return <span className="wsbs wbba ">{record.remark}</span>
      },
    },
  ]

  const filterData = (filType, val) => {
    const { requestFieldList, responseFieldList } = details
    function recursiveFilter(data, conditionFn) {
      return data
        .map((item) => {
          // 深拷贝当前对象，避免修改原数据
          const newItem = { ...item }

          // 递归处理子节点
          if (newItem['children']?.length) {
            newItem['children'] = recursiveFilter(newItem['children'], conditionFn)
          }
          return newItem
        })
        .filter(
          (item) =>
            // 保留条件：当前节点符合条件 或 子节点有保留项
            conditionFn(item) || (item['children'] && item['children'].length > 0)
        )
    }
    if (filType == 'request') {
      const result = val
        ? recursiveFilter(requestFieldList, (item) => item.name.includes(val))
        : details.requestFieldList
      console.log(result)
      setBackUpData({
        ...backupEditData,
        requestFieldList: result,
      })
    } else {
      const result = val
        ? recursiveFilter(responseFieldList, (item) => item.name.includes(val))
        : details.responseFieldList
      console.log(result)
      setBackUpData({
        ...backupEditData,
        responseFieldList: result,
      })
    }
  }
  const onSelect=async(key, { selected, selectedNodes, node, event })=>{
    if(selected==false){
      return
    }
    const res = await getSceneDetail(key)
    if (res.code == '0') {
      const newReqField = recursion(res.body.requestFieldList)
      const newResField = recursion(res.body.responseFieldList)
      setDetail({
        ...details,
        desc:res.body.desc,
        requestFieldList: newReqField,
        responseFieldList: newResField,
      })
      setBackUpData({
        requestFieldList: newReqField,
        responseFieldList: newResField,
      })
    }
  }
  const getAll=async()=>{
    showLoading()
    const res=await queryFieldList(epNo)
    hideLoading()
    if(res.code=='0'){
      const newReqField = recursion(res.body.requestFieldList)
      const newResField = recursion(res.body.responseFieldList)
      setDetail({
        ...details,
        desc:res.body.desc,
        requestFieldList: newReqField,
        responseFieldList: newResField,
      })
      setBackUpData({
        requestFieldList: newReqField,
        responseFieldList: newResField,
      })
    }
  }

  return (
    <div className=''>
      <div className="df">
        <div
          className="w20b p10"
          style={{ border: '1px dotted #d1d1d1', width: isExpand ? '20%' : '3%' }}>
          <div className="df jcsb mb10">
            {isExpand ? (
              <>
                <a onClick={getAll}>{t('nseContract.action.viewFullContract')}</a>
                <LeftSquareTwoTone className="fs18" onClick={() => setIsExpand(!isExpand)} />
              </>
            ) : (
              <RightSquareTwoTone className="fs18" onClick={() => setIsExpand(!isExpand)} />
            )}
          </div>
          {isExpand && (
            <Tree
              autoExpandParent={true}
              defaultExpandAll={true}
              onSelect={onSelect}
              treeData={treeData}
            />
          )}
        </div>
        <div
          className="w78b ml20 p10"
          style={{ border: '1px dotted #d1d1d1', width: isExpand ? '78%' : '95%' }}>
          <Card title={t('nseContract.section.basicInfo')}>
            <ProDescriptions
              labelStyle={{
                width: '100px',
                justifyContent: 'flex-end',
              }}
              column={1}
              title=""
              dataSource={details}
              columns={[
                {
                  title: t('nseContract.field.accessPoint'),
                  dataIndex: 'epNo',
                  valueEnum: epNoAll.map,
                },
                {
                  title: t('nseContract.field.contractDesc'),
                  dataIndex: 'desc',
                },
              ]}></ProDescriptions>
          </Card>
          <Card title={t('nseContract.section.requestParams')} className='contract_fornse'>
            <Col span={24}>
              <EditableProTable
                expandable={{
                  defaultExpandAllRows: true,
                }}
                bordered
                rowKey="id"
                headerTitle=""
                maxLength={5}
                recordCreatorProps={false}
                columns={columns}
                toolbar={{
                  title: t('nseContract.label.fieldList'),
                  subTitle: '',
                  tooltip: '',

                  search: {
                    onSearch: (value) => {
                      filterData('request', value)
                    },
                  },
                }}
                options={{
                  search: false,
                  show: false,
                  density: false,
                  fullScreen: true,
                  setting: true,
                  reload: false,
                }}
                value={backupEditData.requestFieldList}
              />
            </Col>
          </Card>
          <Card title={t('nseContract.section.responseParams')} className='contract_fornse'>
            <Col span={24}>
              <EditableProTable
                expandable={{
                  defaultExpandAllRows: true,
                }}
                bordered
                rowKey="id"
                headerTitle=""
                maxLength={5}
                recordCreatorProps={false}
                columns={columns}
                toolbar={{
                  title: t('nseContract.label.fieldList'),
                  subTitle: '',
                  tooltip: '',

                  search: {
                    onSearch: (value) => {
                      filterData('respon', value)
                    },
                  },
                }}
                options={{
                  search: false,
                  show: false,
                  density: false,
                  fullScreen: true,
                  setting: true,
                  reload: false,
                }}
                value={backupEditData.responseFieldList}
              />
            </Col>
          </Card>
        </div>
      </div>

      <div className={'tar mt20'}>
        <Space size={'large'}>
          <Button
            type="primary"
            onClick={() => {
              goto('/contract/nse-contract')
            }}>
            {t('nseContract.action.backToList')}
          </Button>
        </Space>
      </div>
    </div>
  )
}

export default Details
