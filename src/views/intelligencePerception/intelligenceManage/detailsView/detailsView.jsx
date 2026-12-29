import React, { useRef, useState, useEffect } from 'react'
import { Button, Card, Tag, Tooltip, Divider, Form, message } from 'antd'
import ProDescriptions from '@ant-design/pro-descriptions'
import ProTable from 'csr!@ant-design/pro-table'
import './detailsView.ctc.css'
import { CaretLeftFilled, CaretRightFilled, CaretDownOutlined, CaretUpOutlined } from '@ant-design/icons'
import IntelligenceDealForm from '../intelligenceDealForm/intelligenceDealForm'
import InfoModal from '../infoModal/infoModal'
import UpdateDealInfoModal from '../UpdateDealInfoModal/UpdateDealInfoModal'
import IntelligenceDataTable from '../intelligenceDataTable/intelligenceDataTable'
import IntelligenceDealModal from '../intelligenceDealModal/IntelligenceDealModal'
import { getEnums, queryLog, batchInfoProcess } from '@/services/IntelligencePerception'
import { useSelector } from 'react-redux'
import AuthWrapper from '@/components/AuthWrapper'
import { isCanOption } from '@/components/AuthWrapper'

const relateInfoEnum = {
  orderId: '订单号',
  uid: '用户',
  iqId: 'IQ反馈ID'
}

export default function DetailsView({ details, goto, query }) {
  const { no, type } = query
  const actionRef = useRef()
  const [dealForm] = Form.useForm()
  const [intelligenceDealForm] = Form.useForm()
  const [allEnums, setAllEnums] = useState({
    mapEnum: {}, //map形式的枚举
    arrEnum: {} //arr形式的枚举
  })
  const [detail, setDetail] = useState(
    {
      ...details,
      latestInfo: {
        ...details.analysisNote ? { analysisNote: details.analysisNote } : {},
        ...details.dispositionConclusion ? { dispositionConclusion: details.dispositionConclusion } : {},
        ...details.relationInfo && Object.keys(details.relationInfo) != 0 ? { relationInfo: details.relationInfo } : {}
      }
    }) //以前更新完状态立马就跳转其他页，现在修改为更新部分状态仍停留当前页面，因此需要setDetail刷新
  const [categoryListByScene, setCategoryListByScene] = useState({}) //根据场景确认预测类别和实际类别的枚举
  const [isInfoModalView, setIsInfoModalView] = useState(false) //TP通知modal
  const [isDataTableExpand, setIsDataTableExpand] = useState(true)
  const [isLogTableExpand, setIsLogTableExpand] = useState(true)
  const [linkUrl, setLinkUrl] = useState({}) //从枚举接口中获取跳链地址
  const [userLayout, setUserLayout] = useState(localStorage.getItem('layoutMode') || 'right') //用户习惯的布局--top/right
  const [isUpdateInfoModalShow, setIsUpdateInfoModalShow] = useState(false) //更新处理信息
  const [dealType, setDealType] = useState('noNeed') //决定情报处理modal内容 --无需处理/处理完毕/内部分配/外部协查
  const [dealModalShow, setDealModalShow] = useState(false) //情报处理moda
  //从redux中上一条和下一条的编号
  const { userInfo, intelligenceNoList } = useSelector(({ userInfo, intelligenceNoList }) => {
    return { userInfo, intelligenceNoList }
  })
  const isGlobal = userInfo?.permissions?.some(item => item?.code == 'FP35937') //全局权限
  const [isFollowView, setIsFollowView] = useState(detail?.follower && detail?.follower.includes(userInfo?.account)) //是否关注

  const getPreviousAndNextItems = (intelligenceNoList, curNo) => {
    const index = intelligenceNoList.indexOf(curNo)

    let prevNo = index > 0 ? intelligenceNoList[index - 1] : undefined
    let nextNo = index < intelligenceNoList.length - 1 ? intelligenceNoList[index + 1] : undefined;

    return {
      prevNo,
      nextNo,
    }
  }

  const { prevNo, nextNo } = getPreviousAndNextItems(intelligenceNoList, no)

  const logColumns = [ //情报日志记录
    {
      dataIndex: 'operateTime',
      title: '操作时间',
    },
    {
      dataIndex: 'actionType',
      title: '操作类型',
      valueEnum: allEnums?.mapEnum?.logActionTypeList,
    },
    {
      dataIndex: 'operatorName',
      title: '操作人',
    },
    {
      dataIndex: 'actionDetail',
      title: '操作内容',
      render: (_, { actionDetail }) => {
        delete actionDetail?.operateMark  //表格另起一列单独显示处理备注
        return actionDetail ? <div>
          {Object.keys(actionDetail).map((item, index) => {
            if (allEnums?.mapEnum?.logDetailKeyList?.[item]) { //枚举里有这个item对应的中文标识
              if (item == 'relationInfo' && actionDetail?.[item]) {
                return <div key={index} style={{ display: 'flex' }}>关联信息：
                  <div>
                    {Object?.keys(actionDetail?.[item]).map((relationInItem, innerIndex) => {
                      return <div key={innerIndex}>
                        {relateInfoEnum[relationInItem] ? <div>
                          {relateInfoEnum[relationInItem]} ( {typeof actionDetail[item][relationInItem] == 'string' ?
                            actionDetail[item][relationInItem].replace(/\n/g, "、") : actionDetail[item][relationInItem].join('、')} )
                        </div> : <></>}
                      </div>
                    })}
                  </div>
                </div>
              } else {
                return <div key={index}>
                  {allEnums?.mapEnum?.logDetailKeyList?.[item]}
                  ：
                  {/* 若枚举里找不到对应值，就直接显示actionDetail?.[item] */}
                  {item == 'distributeToUserName' || item == 'distributeToUserId' ? <>{actionDetail?.['distributeToUserName']}</> : <> {actionDetail?.[item]}</>}

                </div>
              }
            }
          })}
        </div> : <>-</>
      }
    },
    {
      dataIndex: 'operateMark',
      title: '处理备注',
      width: 200,
      render: (_, { operateMark }) => {
        return operateMark ? <div>
          {operateMark?.split('\n').map((line, index) => {
            return <div key={index}>{line}</div>
          })}
        </div> : <>-</>
      }
    },

  ]

  const dealInfoColumn = [
    {
      title: '情报状态',
      dataIndex: 'assessStatus',
      valueEnum: allEnums?.mapEnum?.informationStatusList,
      render: (val, _) => {
        return val ? <Tag color='blue'>{val}</Tag> : <></>
      }
    },
    {
      title: '预测类别',
      dataIndex: 'predictCategory',
      render: (val, _) => {
        return val ? <Tag color='default'>{val}</Tag> : <></>
      }
    },
    {
      title: '实际类别',
      dataIndex: 'actualCategory',
      valueEnum: allEnums?.mapEnum?.informationCategoryListByScene,
      render: (val, _) => {
        return val ? <Tag color='blue'>{val}</Tag> : <>-</>
      }
    },
    {
      title: '处理备注',
      dataIndex: 'operateMark',
      render: (_, { operateMark }) => {
        return operateMark ? <div>
          {operateMark?.split('\n').map((line, index) => {
            return <div key={index}>{line}</div>
          })}
        </div> : <>-</>
      }
    },
    {
      title: '关联信息',
      dataIndex: 'relationInfo"',
      render: (_, { relationInfo }) => {
        return relationInfo ? <div>
          {Object?.keys(relationInfo).map((keyItem, index) => {
            const newInfo = relationInfo[keyItem].replace(/\n/g, " 、")
            return <div key={index}>{relateInfoEnum[keyItem]}（ {newInfo} ）</div>
          })}
        </div> : <>-</>
      }
    },
    {
      title: '处理人',
      dataIndex: 'operateUserName',
    },
    {
      title: '处理时间',
      dataIndex: 'lastOperateTime',
    },
  ]

  // 若content有换行符
  const fixedLines = detail?.content.split('\n').map((line, index) => (
    <div key={index}>
      {line}<br />
    </div>
  ))

  useEffect(() => {
    ; (async () => {
      // 获取所有枚举信息
      const { body, code, message: msg } = await getEnums()
      if (code == '0') {
        const newMapEnum = {}
        const newArrEnum = {}
        const newLinkUrl = {}
        Object.keys(body)?.map(item => {
          const newMap = {} //{1:'待评估'}
          const newArr = []
          if (item != 'informationCategoryListByScene' && typeof body[item] == 'object') {
            body[item]?.map(inItem => {
              newMap[inItem?.key] = inItem?.value
              newArr.push({ label: inItem?.value, value: inItem?.key })
            })
          } else if (item == 'informationCategoryListByScene') {
            setCategoryListByScene(body[item])
            // 获取所有的枚举，并去重，赋值给informationCategoryList
            Object.keys(body[item]).map(inKey => {
              const inValueArr = body[item][inKey]
              inValueArr.map(inItem => {
                if (!Object.keys(newMap).includes(inItem?.key)) { //数组去重
                  newArr.push({ label: inItem?.value, value: inItem?.key })
                }
                newMap[inItem?.key] = inItem?.value
              })
            })
          } else { //跳链地址
            newLinkUrl[item] = body[item]
          }
          newMapEnum[item] = newMap
          newArrEnum[item] = newArr
        })
        setAllEnums({
          mapEnum: newMapEnum,
          arrEnum: newArrEnum,
        })
        setLinkUrl(newLinkUrl)
      } else {
        message.error(msg)
      }

    })()
  }, [])



  // 切换布局
  const changeLayout = (e) => {
    localStorage.setItem('layoutMode', e.target.value)
    setUserLayout(e.target.value)
  }


  // 录入/更新最新处理信息 
  const updateDealInfo = () => {
    setIsUpdateInfoModalShow(true)
  }


  return (
    <div className="p20 bgcffffff">
      {/* 顶部 */}
      <Card>
        <div className="df jcsb">
          <div>情报编号：{detail?.no}</div>
          <div className="df">
            <div>当前处理人：{detail?.distributeToUserName}</div>
            <div className="ml16 df jcb">创建时间：{detail?.createdTime}</div>
          </div>
        </div>

        <div className="df jcsb">
          {/* tag标签 */}
          <div className="df mt15">
            {detail?.predictCategory ? <Tooltip title={'预测类别：' + detail?.predictCategory}>
              <Tag style={{ display: 'flex', alignItems: 'center' }}>{detail?.predictCategory}</Tag>
            </Tooltip> : <></>}
            {detail?.modelScene ? <Tooltip title={'业务场景：' + allEnums?.mapEnum?.informationSceneList?.[detail?.modelScene] || detail?.modelScene}>
              <Tag style={{ display: 'flex', alignItems: 'center' }}>{allEnums?.mapEnum?.informationSceneList?.[detail?.modelScene] || detail?.modelScene}</Tag>
            </Tooltip> : <></>}
            {detail?.assessStatus || detail?.assessStatus == 0 ? <Tooltip title={'情报状态：' + allEnums?.mapEnum?.informationStatusList?.[detail?.assessStatus]}>
              <Tag color='blue' style={{ display: 'flex', alignItems: 'center' }}>{allEnums?.mapEnum?.informationStatusList?.[detail?.assessStatus]}</Tag>
            </Tooltip> : <></>}
            {detail?.actualCategory ? <Tooltip title={'实际类别：' + allEnums?.mapEnum?.informationCategoryListByScene?.[detail?.actualCategory]}>
              <Tag color='blue' style={{ display: 'flex', alignItems: 'center' }}>{allEnums?.mapEnum?.informationCategoryListByScene?.[detail?.actualCategory]}</Tag>
            </Tooltip> : <></>}
            {detail?.validStatus ? <Tag color='green'>有效情报</Tag> : <></>}
          </div>
          {/* 前后页按钮 */}
          <div className='df'>
            <Button type='primary' disabled={prevNo == undefined ? true : false} className="mr14 mt8 pl8 pr8" onClick={() => {
              const params = new URLSearchParams(window.location.search)
              params.set('no', prevNo)
              goto('/intelligencePerception/detail?' + params.toString())
            }}><CaretLeftFilled style={{ fontSize: '18px', color: '#fff' }} /></Button>
            <Button type='primary' disabled={nextNo == undefined ? true : false} className="mr14 mt8 pl8 pr8" onClick={() => {
              const params = new URLSearchParams(window.location.search)
              params.set('no', nextNo)
              goto('/intelligencePerception/detail?' + params.toString())
            }}><CaretRightFilled style={{ fontSize: '18px', color: '#fff' }} /></Button>
            <Button type='primary' className="mt8" onClick={() => {
              const params = new URLSearchParams(window.location.search)
              params.delete('type')
              if (params.get('isNoSearch') != 'true') { //搜索条件中没有情报编号的，就不需要再带过去了
                params.delete('no')
              } else {
                params.delete('isNoSearch')
              }
              const linkUrl = params.size == 0 ?
                '/intelligencePerception/intelligenceManage?isMenuIn=false' :
                '/intelligencePerception/intelligenceManage?isMenuIn=false' + '&' + params.toString()
              goto(linkUrl)
            }}>返回列表</Button>
          </div>

        </div>

      </Card>
      {/* 下方详情信息 */}
      <div style={userLayout == 'right' ? { display: "flex" } : { display: "block" }}>
        {userLayout == 'top' && <div className='mt8 mb8'>
          <IntelligenceDealForm
            no={no}
            setDetail={setDetail}
            actionRef={actionRef}
            userLayout={userLayout}
            setUserLayout={setUserLayout}
            hasAuth={userInfo.account == detail?.distributeToUserId || isGlobal}
            hasOperateAuth={isCanOption(userInfo?.permissions, 'FP31225')}
            predictCategory={detail?.predictCategory}
            actualCategory={detail?.actualCategory}
            relationInfo={detail?.relationInfo}
            clueType={detail?.clueType}
            needEnums={{
              informationStatusEnum: allEnums?.arrEnum?.informationStatusList,
              informationCategoryMap: allEnums?.mapEnum?.informationCategoryListByScene,
              informationCategoryEnum: allEnums?.arrEnum?.informationCategoryListByScene,
              categoryListByScene
            }}
            dealForm={dealForm}
            setDealType={setDealType}
            setDealModalShow={setDealModalShow}
            isFollowView={isFollowView}
            setIsFollowView={setIsFollowView}
          />

        </div>}

        <div style={{ marginTop: '8px', flex: '1', overflowX: 'auto', ...userLayout == 'right' ? { marginRight: '8px' } : {} }}>
          {/* 最新处理信息 */}
          <Card>
            <div className='df aic'>
              <h4>最新处理信息</h4>
              {!detail?.analysisNote && !detail?.dispositionConclusion && !detail?.relationInfo && <span className='ml8 c808080'>(空)</span>}
              <AuthWrapper auth={['FP31225']}>
                <Button
                  type='primary'
                  disabled={!(userInfo.account == detail?.distributeToUserId || isGlobal)}
                  className='ml30 fs14 pl8 pr8'
                  onClick={updateDealInfo}
                >
                  {Object.keys(detail?.latestInfo) != 0 ? '更新' : '录入'}
                </Button>
              </AuthWrapper>
            </div>
            <div>
              {Object.keys(detail?.latestInfo).map((infoItem, index) => {
                return <div key={infoItem} className='df aic ml14'>
                  <div className='m8 w100'>
                    <Tag color='cyan' style={{ backgroundColor: 'white', color: '#08bdc3', borderColor: '#08bdc3' }}>{allEnums.mapEnum?.logDetailKeyList?.[infoItem]}</Tag>
                  </div>
                  <div style={{ width: '100%' }}>
                    {infoItem != 'relationInfo' ? <div className='mb20 mt20'>{detail?.latestInfo?.[infoItem]}</div>
                      : <ul className='mb20 mt20' style={{ paddingInlineStart: '20px' }}>
                        {Object?.keys(detail?.latestInfo?.[infoItem]).map((relationInItem, innerIndex) => {
                          let relationContent = detail?.latestInfo?.[infoItem]?.[relationInItem]
                          return <li key={innerIndex}>
                            {relateInfoEnum[relationInItem] ? <div>
                              <>{relateInfoEnum[relationInItem]}:</>
                              <> {relationInItem == 'iqId' ?
                                <>{relationContent.map((item, index) => {
                                  return <>
                                    <a onClick={() => { window.open(`http://iquality.ctripcorp.com/details?taskId=${item}`) }}>{item}</a>
                                    {index != relationContent.length - 1 && <>、</>}
                                  </>
                                })}</>
                                : <>{relationContent.join("、")}
                                </>}
                              </>
                            </div> : <></>}
                          </li>
                        })}
                      </ul>}
                    {index != Object.keys(detail?.latestInfo).length - 1 && <div className='h1 w100b bgcEDEAEA' ></div>}
                  </div>
                </div>
              })}

            </div>
          </Card>

          {/* 情报详情 */}
          {detail?.sourceAddress?.startsWith('http') ? <a className="ml8" onClick={() => { window.open(detail?.sourceAddress) }}><h3>{detail?.title ? detail?.title : '无标题'}</h3></a> : <h3 className="ml8">{detail?.title ? detail?.title : '无标题'}</h3>}
          <div className="df fs14" style={{ color: 'gray' }}>
            <div className="df fs14">
              <div className="mr10">{detail?.eventTime}</div>
              <div className="df">
                <div className="mr8">{detail?.userName}</div>
                发布在
                {detail?.sourceAddress?.startsWith('http') ?
                  <a className="ml8" onClick={() => { window.open(detail?.sourceAddress) }}>{allEnums.mapEnum.informationClueTypeList?.[detail?.clueType] ? allEnums.mapEnum.informationClueTypeList[detail?.clueType] : detail?.clueType}</a>
                  :
                  <div className="ml8">{allEnums.mapEnum.informationClueTypeList?.[detail?.clueType] ? allEnums.mapEnum.informationClueTypeList[detail?.clueType] : detail?.clueType}</div>}
                {/* 如像QQ这种的，需要显示群号 */}
                {detail?.sourceAddress && detail?.sourceAddress?.startsWith('http') == false ?
                  <> ({detail?.sourceAddress})</>
                  : null}
              </div>
            </div>
          </div>
          <div className="mt14">
            <div>{fixedLines}</div>
          </div>
          <Divider />
          {/* 情报数据表格 --海外/国内异常感知、礼品卡类的，使用这个模块 */}
          {(detail?.clueType == 'f_out' || detail?.clueType == 'n_out' || detail?.clueType == 'p_card' || (detail?.clueType == 'IM' && detail?.modelScene == '礼品卡')) && detail?.ext && <div>
            <div>
              <div className='df aic jcsb'>
                <h3>情报数据</h3>
                <div onClick={() => { setIsDataTableExpand(!isDataTableExpand) }}>
                  {isDataTableExpand ? <CaretUpOutlined /> : <CaretDownOutlined />}
                </div>
              </div>
              {isDataTableExpand &&<IntelligenceDataTable
                actionRef={actionRef}
                no={no}
                type={type}
                isIM={detail?.clueType != 'f_out' && detail?.clueType != 'n_out'}
                hasAuth={detail?.distributeToUserId == userInfo.account || isGlobal}
                linkUrl={linkUrl}
                ext={detail?.ext}
                setDealModalShow={setDealModalShow}
                setDealType={setDealType}
                setIsInfoModalView={setIsInfoModalView}
                enumMap={{
                  orderTypeMap: allEnums?.mapEnum?.['orderTypeList'],
                  caseLibTypeMap: allEnums?.mapEnum?.['caseLibTypeList'],
                  orderTypeList: allEnums?.arrEnum?.['orderTypeList'],
                }}
              />}
            </div>
            <Divider />
          </div>}
          {/* 情报日志表格 */}
          <div>
            <div className='df aic jcsb'>
              <h3>情报日志记录</h3>
              <div onClick={() => { setIsLogTableExpand(!isLogTableExpand) }}>
                {isLogTableExpand ? <CaretUpOutlined /> : <CaretDownOutlined />}
              </div>
            </div>
            {isLogTableExpand && <ProTable
              rowKey="id"
              actionRef={actionRef}
              columns={logColumns}
              request={async (params) => {
                const relParams = {
                  ...params,
                  no,
                  page: params.current - 1, //后端的页码从0开始
                  size: params.pageSize
                }
                delete relParams.current
                const { body } = await queryLog(relParams)
                body.content.map(item => {
                  item['operateMark'] = item?.actionDetail?.operateMark || null
                })
                return {
                  data: body?.content || [],
                  total: body?.totalElements,
                  success: true,
                }
              }}
              search={false}
              options={false}
            />}
          </div>
        </div>

        {/* 用户布局是右侧时 */}
        {userLayout == 'right' && <div className='mt8 mb8'>
          <IntelligenceDealForm
            no={no}
            setDetail={setDetail}
            actionRef={actionRef}
            userLayout={userLayout}
            setUserLayout={setUserLayout}
            hasAuth={userInfo.account == detail?.distributeToUserId || isGlobal}
            hasOperateAuth={isCanOption(userInfo?.permissions, 'FP31225')}
            predictCategory={detail?.predictCategory}
            actualCategory={detail?.actualCategory}
            clueType={detail?.clueType}
            needEnums={{
              informationStatusEnum: allEnums?.arrEnum?.informationStatusList,
              informationCategoryMap: allEnums?.mapEnum?.informationCategoryListByScene,
              informationCategoryEnum: allEnums?.arrEnum?.informationCategoryListByScene,
              categoryListByScene
            }}
            dealForm={dealForm}
            setDealType={setDealType}
            setDealModalShow={setDealModalShow}
            isFollowView={isFollowView}
            setIsFollowView={setIsFollowView}
          />
        </div>}
      </div>

      <InfoModal actionRef={actionRef} no={no} isModalShow={isInfoModalView} setIsModalShow={setIsInfoModalView} />
      <UpdateDealInfoModal
        no={no}
        initialValue={{ ...detail?.latestInfo, 'validStatus': detail?.validStatus, }}
        actionRef={actionRef}
        setDetail={setDetail}
        isModalShow={isUpdateInfoModalShow}
        setIsModalShow={setIsUpdateInfoModalShow} />
      <IntelligenceDealModal
        reloadType='datail'
        dealNos={[no]}
        allEnums={allEnums}
        categoryListByScene={categoryListByScene}
        intelligenceDealForm={intelligenceDealForm}
        dealModalShow={dealModalShow}
        type={dealType}
        setIsInfoModalView={setIsInfoModalView}
        setDealModalShow={setDealModalShow}
        allSetOption={{
          setDetail,
          actionRef
        }
        } />
    </div>
  )
}
