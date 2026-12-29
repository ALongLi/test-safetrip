import React, { useState, useMemo, useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Table, Select, Input, Button, message } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
const { TextArea } = Input
import { EditableProTable } from 'csr!@ant-design/pro-table'
import AuthWrapper from '@/components/AuthWrapper'
import { getDevNotes, requestParam, contractInfo, batchSave } from '@/services/demand-detail'
import { trim } from 'lodash-es'
import './index.scss'
import './index.ctc.css'
import { cloneDeep } from 'lodash-es'

export default function Index(props) {
  const { dataSource } = props
  const [guide, setGuide] = useState([]) //开发指引
  const [param, setParam] = useState([])
  const [contract, setContract] = useState({ param: [], requestDemo: '', responseDemo: '' }) //用到的数据格式
  const [editableKeys, setEditableRowKeys] = useState([])
  const [showContract, setShow] = useState(false)
  const { enumMap = {} } = useSelector(({ enumList, userInfo, enumMap }) => {
    return { enumList, enumMap }
  })
  const actionRef = useRef()
  const editableFormRef = useRef()
  let serveFromMap = {},
    platformMap = {},
    activityNameMap = {},
    subActiMap = {}
  dataSource.marketChannel.forEach((item) => {
    serveFromMap[item] = enumMap.MarketChannel[item]
  })
  dataSource.marketPlatform.forEach((item) => {
    platformMap[item] = enumMap.MarketPlatformEn[item]
  })
  dataSource.subActivities.forEach((item) => {
    activityNameMap[item.code] = item.activityName
    subActiMap[item.code] = item
  })
  useEffect(() => {
    const init = async () => {
      const result = await getDevNotes(dataSource.jobCode)
      const paramRes = await requestParam(dataSource.jobCode)
      let data = []
      if (result.code == '0') {
        data = [
          { title: '开发操作流程', detail: result.body.devNotes },
          { title: '风险识别CP点契约', detail: result.body.confUrl },
        ]
        setGuide(data)
      }
      if (paramRes.code == '0') {
        setParam(paramRes.body)
      }
    }
    init()
  }, [])

  const columns = [
    {
      title: '子场景名称',
      dataIndex: 'actCode',
      width: 200,
      valueEnum: activityNameMap,
      editable:(val,record)=>{
        if(!record.type){
          return false
        }
        return true
      }
      // valueEnum: {
      //   1:"场景1",
      //   2:"场景2",
      //   3:"场景3"
      // },
      // fieldProps: (_, { rowIndex }) => {
      //   return {
      //     onSelect: () => {
      //       // 每次选中重置参数
      //       editableFormRef.current?.setRowData?.(rowIndex, { "activityId": 111 });
      //       // const newpara=cloneDeep(param)
      //       // newpara[rowIndex]['activityId']="abcabc"
      //       // setParam(newpara)
      //     },
      //   };
      // },
      // fieldProps: (_, config) => {
      //   return {
      //     onChange: () => {
      //       console.log(_)
      //       console.log(config)
      //       // 每次选中重置参数
      //       // const files=_.getFieldsValue()
      //       // files[config.entity["id"]].activityId="abcabc"
      //       // _.setFieldsValue(files)
      //       const newpara=cloneDeep(param)
      //       newpara[config.rowIndex]['activityId']="abcabc"
      //       setParam(newpara)
      //      // editableFormRef.current?.setRowData?.(config.rowIndex, { activityId: 1111 });
      //     //  _.setFieldValue({"activityId":"aaaaaa"})
      //     },
      //   };
      // },
    },
    {
      title: 'extension.activityId',
      dataIndex: 'activityId',
      editable: false,
    },
    {
      title: 'extension.activityName',
      dataIndex: 'activityName',
      editable: false,
    },
    {
      title: 'extension.activityType',
      dataIndex: 'activityType',
      editable: false,
      valueEnum:enumMap.ActivityType
    },
    {
      title: 'scene',
      dataIndex: 'scene',
      editable: false,
    },
    {
      title: 'serverFrom',
      dataIndex: 'serverFrom',
      valueEnum: serveFromMap,
      fieldProps: {
        allowClear: true,
        mode: 'multiple',
      },
    },
    {
      title: 'platform',
      dataIndex: 'platform',
      valueEnum: platformMap,
      fieldProps: {
        allowClear: true,
        mode: 'multiple',
      },
    },
    {
      title: 'extension.invokeId',
      dataIndex: 'invokeId',
    },
    {
      title: 'extension.pageSrc',
      dataIndex: 'pageSrc',
      valueEnum: enumMap.PageSrc,
    },
    {
      title: '操作',
      valueType: 'option',
      width: 100,
      render: (text, record, _, action) => {
        let dom = []
        // if (dataSource.status == 'online') {
        //开发中状态，显示编辑按钮
        // if(record.type!='add'){
        //   //开发阶段自动生成的参数，不修改子场景名称
        //   return dom
        // }
        dom.push(
          <AuthWrapper auth={['FP28580']}>
            <a
              key="editable"
              onClick={() => {
                action?.startEditable?.(record.id)
              }}>
              编辑
            </a>
          </AuthWrapper>
        )
        //}

        return dataSource.status == 'dev' ? dom : []
      },
    },
  ]
  const contractColumn = [
    {
      title: '字段名称',
      dataIndex: 'name',
    },
    {
      title: '子字段名称',
      dataIndex: 'subParamName',
    },
    {
      title: '字段描述',
      dataIndex: 'desc',
    },
    {
      title: '字段类型',
      dataIndex: 'type',
    },
    {
      title: '是否必传',
      dataIndex: 'required',
      render:(_)=>{
        return <span>{_.toString()}</span>
      }
    },
    {
      title: '枚举值/备注',
      dataIndex: 'comment',
    },
  ]

  const invokeIdChange = async (value) => {
    const result = await contractInfo(value)
    if (result.code == '0') {
      setContract({
        param: result.body.contractInfo,
        requestDemo: result.body.requestDemo,
        responseDemo: result.body.responseDemo,
      })
    }
    setShow(true)
  }
  return (
    <div className="mt20">
      <div className="fwb fs16">风险识别自助接入-开发阶段</div>
      <div className="fs16">
        重要说明:开发阶段完成后，请点击"下一步"，按指引完成测试。若不完成测试直接上线，无法保证风控效果。
      </div>
      <div className="mt20 fs16 fwb">开发指引</div>
      <Table
        size="small"
        columns={[
          { title: '标题', dataIndex: 'title', width: '200px' },
          {
            title: '详情',
            dataIndex: 'detail',
            render: (val) => {
              if (val.indexOf('http') > -1) {
                return (
                  <a href={val} target="_blank">
                    查看契约
                  </a>
                )
              } else{
                return <span className='wsbs'>{val}</span>
              }
            },
          },
        ]}
        dataSource={guide}
        pagination={false}
        bordered></Table>
      <div className="mt20 fs16 fwb">请求参数分配</div>
      {dataSource.status == 'dev' && (
        <div className="mt10 mb10 tar">
          <Button
            type="primary"
            className="mr10"
            onClick={async () => {
              const newparam = cloneDeep(param)
              newparam.forEach((item) => {
                if (item.type == 'add') {
                  //新增的行记录，传给后端时去掉id
                  item.id = ''
                }
                item.invokeId=trim(item.invokeId)
              })
              const result = await batchSave(newparam)
              if (result.code == '0') {
                message.success(result.message)
                const paramRes = await requestParam(dataSource.jobCode)
                setParam(paramRes.body)
                editableKeys.forEach((id)=>{
                  actionRef.current?.cancelEditable(id)
                })
               
              } else {
                message.error(result.message)
              }
             
              console.log(actionRef)
            }}>
            保存
          </Button>
        </div>
      )}

      <EditableProTable
        rowKey="id"
        scroll={{
          x: true,
        }}
        controlled
        bordered
        actionRef={actionRef}
        editableFormRef={editableFormRef}
        maxLength={10}
        columns={columns}
        value={param}
        recordCreatorProps={
          dataSource.status == 'dev'
            ? {
                newRecordType: 'dataSource',
                record: () => ({
                  id: (Math.random() * 1000000).toFixed(0),
                  type: 'add',
                }),
              }
            : false
        }
        editable={{
          type: 'multiple',
          editableKeys,
          onChange: (editableKeyss, editableRows) => {
            setEditableRowKeys(editableKeyss)
          },
          actionRender: (row, config, defaultDoms) => {
            return []
          },
          actionRender: (row, config, defaultDoms) => {
            return [defaultDoms.delete, defaultDoms.cancel]
          },
          onValuesChange: (record, recordList, row) => {
            const newdata = cloneDeep(recordList)
            newdata.forEach((item) => {
              item.name = activityNameMap[item.actCode]
              item.activityId = item.actCode && subActiMap[item.actCode].activityId
              item.jobCode = dataSource.jobCode
              item.activityName= item.actCode && subActiMap[item.actCode].activityName
              item.activityType= item.actCode && subActiMap[item.actCode].activityType
              item.scene	= item.actCode && subActiMap[item.actCode].scene	
            })
            setParam(newdata)
          },
        }}
      />
      <div className="fwb mt20 fs16">契约字段说明</div>
      <div className="fwb mb20">
        extension.invokeid:
        <Select
          options={param.map((item) => {
            return { label: item.invokeId, value: item.invokeId }
          })}
          style={{ width: '250px', marginLeft: '10px' }}
          onChange={(value) => invokeIdChange(value)}
        />
      </div>
      {showContract && (
        <>
          <Table bordered columns={contractColumn} dataSource={contract.param} />
          <div className="fwb mt20 fs16">请求报文样例</div>
          <TextArea rows={6} value={contract.requestDemo} />
          <div className="fwb mt20 fs16">返回报文样例</div>
          <TextArea rows={6} value={contract.responseDemo} />
        </>
      )}
    </div>
  )
}
