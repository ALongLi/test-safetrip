import React, { useState, useMemo, useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { CaretUpOutlined, ExclamationCircleOutlined } from '@ant-design/icons'
import { Card, Row, Col, Descriptions, Table, Button, Modal, Input, Dropdown, Tag } from 'antd'
const { confirm } = Modal
const { TextArea } = Input
import ProDescriptions from 'csr!@ant-design/pro-descriptions'
import { EditableProTable } from 'csr!@ant-design/pro-table'
import { Progress } from '@/components/Demand'
import {
  logQuery,
  discard,
  online,
  revert,
  getDetail,
  statusChange,
  submit,
} from '@/services/demand-detail'
import { getFetchUrl, nseSite } from '@/config/serviceUrl'
import { BackAppEnum } from '@/config/enum'
import { getEnv } from '@/util/env'
import AuthWrapper from '@/components/AuthWrapper'
import { Review, DevView, TestView, VerfyView } from '@/components/NextStatusView'
import { showLoading, hideLoading } from '@/components/SpinLoading'
import { trim } from 'lodash-es'
import './index.scss'
import './index.ctc.css'
export default function Index(props) {
  const { goto, query, detail = {} } = props
  const { enumMap, userInfo, reviewUser } = useSelector(
    ({ enumList, userInfo, enumMap, reviewUser }) => {
      return { enumList, userInfo, enumMap, reviewUser }
    }
  )
  const [dataSource, setDataSource] = useState(detail || {})
  const [logSource, setLogSource] = useState([])
  const [progressStatus, setProgress] = useState('')
  const progRef = useRef()
  let disableFlag = false,
    isManual = false
  let isManualAccess = false
  dataSource.subActivities?.forEach((item) => {
    if (item.status == 'review') {
      //场景只要有一条评审中，下一步按钮就不可点
      disableFlag = true
    }
    if (['1', '2'].includes(item.accessWay)) {
      //只要有一条是接入风控的，包括手动和自动，则状态改为true
      isManual = true
    }
    if (item.accessWay == '2') {
      //只有有一条是手动接入风控的，标识改为true
      isManualAccess = true
    }
  })
  const [nextFlag, setNextFlag] = useState(disableFlag)
  const [editableKeys, setEditableRowKeys] = useState([])
  const env = getEnv()
  const actionRef = useRef()
  const rejectTxtRef = useRef()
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

  useEffect(() => {
    const getLog = async () => {
      const query = await logQuery(dataSource.jobCode)
      if (query.code == '0') {
        setLogSource(query.body)
      }
    }
    getLog()
  }, [])

  const jobStatusNext = () => {
    confirm({
      title: '流程状态变更',
      icon: <ExclamationCircleOutlined />,
      content: '确认流转到下一个状态吗',
      onOk: async () => {
        let nextType = ''
        const status = dataSource.status
        switch (status) {
          case 'review':
            nextType = 'pass' //当前状态是评审中，下一个状态是评审通过
            break
          case 'pass':
            nextType = 'autoJoin' //当前状态是评审通过，调autoJoin后有两种可能，1：接入开发，2：直接完成
            break
          case 'dev':
            nextType = 'completeDev' //当前状态是接入开发，调接口completeDev， 此时状态变成test(接入测试)
            break
          case 'test':
            nextType = 'completeTest' //当前状态是接入测试，调接口completeTest，此时状态变成生产验证
            break
          case 'verfy':
            nextType = 'online' //当前状态是生产验证，下一个状态是上线
            break
        }

        const result = await statusChange(dataSource.jobCode, nextType)
        if (result.code == '0') {
          const newDetail = await getDetail(dataSource.jobCode)
          setDataSource(newDetail.body)
          const log = await logQuery(dataSource.jobCode)
          setLogSource(log.body)
          setProgress('')
          progRef.current.setStatus()
        }
        Modal.info({
          title: '操作结果',
          content: <div>{result.message}</div>,
        })
      },
      onCancel() {
        console.log('Cancel')
      },
    })
  }
  const onDiscard = () => {
    confirm({
      title: '作废确认',
      icon: <ExclamationCircleOutlined />,
      content: '确认作废此需求吗？',
      onOk: async () => {
        const result = await discard(dataSource.jobCode)
        if (result.code == '0') {
          const newDetail = await getDetail(dataSource.jobCode)
          setDataSource(newDetail.body)
          setProgress('')
          progRef.current.setStatus()
        }
        Modal.info({
          title: '操作结果',
          content: <div>{result.message}</div>,
        })
      },
      onCancel() {
        console.log('Cancel')
      },
    })
  }
  const onRevert = (opt) => {
    confirm({
      title: `确认回退到${enumMap.Status[opt.key]}吗？`,
      icon: <ExclamationCircleOutlined />,
      content: (
        <div>
          <div>
            回退原因:
            <TextArea
              ref={rejectTxtRef}
              placeholder=""
              autoSize={{
                minRows: 2,
                maxRows: 6,
              }}
            />
          </div>
        </div>
      ),
      onOk: async () => {
        const result = await revert({
          jobCode: dataSource.jobCode,
          status: opt.key,
          reason: trim(rejectTxtRef.current?.resizableTextArea?.textArea.value),
        })
        if (result.code == '0') {
          const newDetail = await getDetail(dataSource.jobCode)
          const log = await logQuery(dataSource.jobCode)
          setDataSource(newDetail.body)
          setLogSource(log.body)
          setProgress('')
          progRef.current.setStatus()
        }

        Modal.info({
          title: '操作结果',
          content: <div>{result.message}</div>,
        })
      },
      onCancel() {
        console.log('Cancel')
      },
    })
  }
  const onSubmit = async () => {
    showLoading()
    const result = await submit({ ...dataSource, fileId: dataSource.file?.fileId })
    hideLoading()
    if (result.code == '0') {
      Modal.info({
        title: '保存结果',
        content: <div>{result.message}</div>,
        onOk() {
          goto('/my')
        },
      })
    } else {
      Modal.error({
        title: '保存结果',
        content: <div>{result.message}</div>,
      })
    }
  }
  const reviewCallback = async () => {
    const newDetail = await getDetail(dataSource.jobCode)
    const query = await logQuery(dataSource.jobCode)
    let disableFlag = false
    if (query.code == '0') {
      setLogSource(query.body)
    }
    if (newDetail.code == '0') {
      newDetail.body.subActivities?.forEach((item) => {
        if (item.status != 'pass') {
          //场景只要有一条评审未通过，下一步按钮就不可点
          disableFlag = true
        }
      })
      setDataSource(newDetail.body)
    }
    setNextFlag(disableFlag)
  }
  const rejectItems = () => {
    let item = []
    switch (dataSource.status) {
      case 'review':
        item = [
          {
            key: 'draft',
            label: <span>回退至草稿</span>,
          },
        ]
        break
      case 'pass':
        item = [
          {
            key: 'draft',
            label: <span>回退至草稿</span>,
          },
          {
            key: 'review',
            label: <span>回退至评审中</span>,
          },
        ]
        break
      case 'dev':
        item = [
          {
            key: 'draft',
            label: <span>回退至草稿</span>,
          },
          {
            key: 'review',
            label: <span>回退至评审中</span>,
          },
          {
            key: 'pass',
            label: <span>回退至评审通过</span>,
          },
        ]
        break
      case 'test':
        item = [
          {
            key: 'draft',
            label: <span>回退至草稿</span>,
          },
          {
            key: 'review',
            label: <span>回退至评审中</span>,
          },
          {
            key: 'pass',
            label: <span>回退至评审通过</span>,
          },
          {
            key: 'dev',
            label: <span>回退至开发阶段</span>,
          },
        ]
        break
      case 'verfy':
        item = [
          {
            key: 'draft',
            label: <span>回退至草稿</span>,
          },
          {
            key: 'review',
            label: <span>回退至评审中</span>,
          },
          {
            key: 'pass',
            label: <span>回退至评审通过</span>,
          },
          {
            key: 'dev',
            label: <span>回退至开发阶段</span>,
          },
          {
            key: 'test',
            label: <span>回退至测试阶段</span>,
          },
        ]
        break
    }
    return item
  }
  const renderView = () => {
    if (progressStatus) {
      //进度条切换了
      return (
        <>
          {['review', 'pass', 'online'].includes(progressStatus) && (
            <Review dataSource={dataSource} callback={reviewCallback} />
          )}
          {['dev'].includes(progressStatus) && <DevView dataSource={dataSource} />}
          {['test'].includes(progressStatus) && <TestView dataSource={dataSource} />}
          {['verfy'].includes(progressStatus) && <VerfyView dataSource={dataSource} />}
        </>
      )
    }
    return (
      <>
        {['review', 'pass', 'online'].includes(dataSource.status) && (
          <Review dataSource={dataSource} callback={reviewCallback} />
        )}
        {['dev'].includes(dataSource.status) && <DevView dataSource={dataSource} />}
        {['test'].includes(dataSource.status) && <TestView dataSource={dataSource} />}
        {['verfy'].includes(dataSource.status) && <VerfyView dataSource={dataSource} />}
      </>
    )
  }
  return (
    <div>
      <Progress
        detail={dataSource}
        callback={(value) => {
          setProgress(value)
        }}
        progRef={progRef}
      />
      <Card className="mb16 br8">
        <div className="fs16 fwb mb32">基本需求信息</div>
        <ProDescriptions
          dataSource={dataSource}
          column={3}
          columns={[
            {
              title: '提交人',
              dataIndex: 'submitter',
            },
            {
              title: '所属部门',
              dataIndex: 'department',
            },
            {
              title: '需求类型',
              dataIndex: 'type',
              valueEnum: enumMap.CampaignType,
            },
            {
              title: '上线时间',
              dataIndex: 'launchDate',
            },
            {
              title: '需求名称',
              dataIndex: 'name',
              render: (_, record) => {
                if (['online', 'discard'].includes(record.status)) {
                  //已结束的仅展示需求名称即可
                  return <div className="w200 dib">{_}</div>
                }
                return (
                  <>
                    <div>{record.name}</div>
                    <div className="ml5">
                      <Tag color="#f50">停留{record.daysInCurrentStatus}天</Tag>
                      {record.daysToLaunchDate >= 0 ? (
                        <Tag color="#2db7f5">离上线时间{record.daysToLaunchDate}天</Tag>
                      ) : (
                        <Tag color="#2db7f5">上线时间已过{-record.daysToLaunchDate}天</Tag>
                      )}
                    </div>
                  </>
                )
              },
            },
            {
              title: '评审人',
              dataIndex: 'reviewUser',
              render: (val) => {
                return (
                  val &&
                  val.map((item) => {
                    return <span className="mr5">{reviewUser.map[item]}</span>
                  })
                )
              },
            },
            {
              title: '抄送人',
              dataIndex: 'ccRecipients',
            },
            {
              title: '附件',
              dataIndex: 'fileId',
              render: (val, record) => {
                const downloadUrl = getFetchUrl(
                  env,
                  `files/download/${record.file?.fileId}`,
                  BackAppEnum.WEBPORTAL
                )
                return <a href={downloadUrl}>{record.file?.fileName}</a>
              },
            },
            {
              title: '需求编号',
              dataIndex: 'jobCode',
              render: (val) => {
                return (
                  <a href={`/detailsView?id=${val}`} target="_blank">
                    {val}
                  </a>
                )
              },
            },
          ]}></ProDescriptions>
        <Col span={24}>
          <div className="df">
            <div className="c00000073 w70">需求描述:</div>
            <div className="wsbs">{detail.desc}</div>
          </div>
        </Col>
        {renderView()}
        <div className="fs16 fwb mt24 mb24">日志记录</div>
        <Table
          rowKey={'id'}
          size="small"
          bordered
          columns={[
            {
              title: '操作人',
              dataIndex: 'operator',
            },
            {
              title: '操作明细',
              dataIndex: 'detail',
            },
            {
              title: '备注',
              dataIndex: 'remark',
            },
            {
              title: '状态',
              dataIndex: 'status',
            },
            {
              title: '更新时间',
              dataIndex: 'operateAt',
            },
          ]}
          dataSource={logSource}></Table>
        <div className="tar">
          {
            //草稿、评审中、评审通过，还可以编辑
            ['draft', 'review', 'pass'].includes(dataSource.status) && (
              <Button
                className="mr10"
                type="primary"
                onClick={() => window.open(`/detail?id=${dataSource.jobCode}&type=edit`)}>
                编辑
              </Button>
            )
          }
          {
            //新建或草稿状态, 才可以操作提交、暂存按钮
            dataSource.status == 'draft' && (
              <Button type="primary" className="mr10" onClick={onSubmit}>
                提交
              </Button>
            )
          }
          {
            //需求评审、评审通过状态下，依然可以回退草稿
            ['review', 'pass', 'dev', 'test', 'verfy'].includes(dataSource.status) && (
              <Dropdown
                menu={{ items: rejectItems(), onClick: onRevert }}
                placement="top"
                className="mr10">
                <Button type="primary">回退</Button>
              </Dropdown>
            )
          }
          {
            //这几个状态可以操作下一步
            ['review','dev', 'test'].includes(dataSource.status) && (
              <>
                <Button disabled={nextFlag} className="mr10" type="primary" onClick={jobStatusNext}>
                  下一步
                </Button>
              </>
            )
          }
          {
            //评审通过后有两个状态，如果有手动接入，则是下一步，如果无则直接上线
            ['pass'].includes(dataSource.status) && (
              <>
                <Button disabled={nextFlag} className="mr10" type="primary" onClick={jobStatusNext}>
                  {isManualAccess == true ? '下一步' : '上线'}
                </Button>
              </>
            )
          }
          {
            //评审通过才可以操作 上线按钮
            dataSource.status == 'verfy' && (
              <Button className="mr10" type="primary" onClick={jobStatusNext}>
                上线
              </Button>
            )
          }
          {
            //上线状态才可操作查看监控
            dataSource.status == 'online' && isManual && (
              <Button
                className="mr10"
                type="primary"
                onClick={() => {
                  window.open(`/monitor/graph?jobCode=${dataSource.jobCode}`)
                }}>
                查看监控
              </Button>
            )
          }
          {
            //上线，终止，这两个状态之外，可操作终止按钮
            !['online', 'discard'].includes(dataSource.status) && (
              <>
                <Button className="mr10" type="primary" danger onClick={onDiscard}>
                  作废
                </Button>
              </>
            )
          }
          <Button className="mr10" onClick={() => goto('/my')}>
            返回列表页
          </Button>
        </div>
      </Card>
    </div>
  )
}
