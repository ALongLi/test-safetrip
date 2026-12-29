import { Space } from 'antd'
import './activitylist.ctc.css'
export const activitylistTab=(userInfo)=>{
  const columns=[{
      title: '工单号',
      dataIndex: 'workId',
      key: 'workId',
      render: text =><div className="w50">{text}</div> ,
    },
    {
      title: '活动ID',
      dataIndex: 'activityId',
      key: 'activityId',
      render:text=><div className="w150">{text}</div>
    },
    {
      title: '活动名称',
      dataIndex: 'activityName',
      key: 'activityName',
      render:text=><div className="w150">{text}</div>
    },
    {
      title: '审核状态',
      dataIndex: 'workStatusDesc',
      key: 'workStatusDesc',
    },
    {
      title: '产品类型',
      dataIndex: 'productTypeDesc',
      key: 'productTypeDesc',
    },
    {
      title: '产品线',
      dataIndex: 'productLineDesc',
      key: 'productLineDesc',
    },
    {
      title: '提交人',
      dataIndex: 'submitOperName',
      key: 'submitOperName',
    },
    {
      title: '提交时间',
      dataIndex: 'submitTime',
      key: 'submitTime',
    },
    {
      title: '提交部门',
      dataIndex: 'submitDepartment',
      key: 'submitDepartment',
    }
  ];

  if(userInfo.isBizStrategyRole){
    columns.push({title: '参与活动人数',dataIndex: 'participantNumber',key: 'participantNumber '})
    columns.push({title: '风控拦截人数',dataIndex: 'riskInterceptorNumber',key: 'riskInterceptorNumber'})
    columns.push({title: '风险是否可控',dataIndex: 'isControllable',key: 'isControllable', render:text=>{
          return  <div>{text=='true'?'是':text=='false'?'否':''}</div>
    }})
  }
  columns.push({
    title: '操作',
    key: 'action',
    render: (text, record) => (
      <div className="w80">
      <Space size="middle">
        {userInfo.account==record.submitOperEid && record.authStatus=='WAIT_SUBMIT'?<a>删除</a>:null}
        <a href={`/approve/detail?type=edit&workid=${record.workId}`} target='_blank'>查看</a>
      </Space>
      </div>
    )
  })

  return columns
}