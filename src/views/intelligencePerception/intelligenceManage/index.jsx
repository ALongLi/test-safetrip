import { useRef, useEffect, useState } from 'react'
import ProList from 'csr!@ant-design/pro-list'
import { Button, Empty, Dropdown, Tag, Checkbox, Tooltip, Form, Pagination, message, Input, Space } from 'antd';
import { ProFormFieldSet, ProFormText, QueryFilter, ProFormSelect, ProFormDateTimeRangePicker, ProFormRadio } from '@ant-design/pro-form'
import { DownOutlined, StarFilled, StarOutlined } from '@ant-design/icons';
import ExpandContent from './expandContent/expandContent'
import QuickAcessForm from './quickAcessForm/quickAcessForm'
import { getListData, getEnums, followIntelligence, unfollowIntelligence } from '@/services/IntelligencePerception'
import { connect, useDispatch, useSelector } from 'react-redux'
import { setIntelligenceNoListAction } from '../../../redux/actions/index'
import AuthWrapper from '@/components/AuthWrapper'
import IntelligenceDealModal from './intelligenceDealModal/IntelligenceDealModal'
import InfoModal from './infoModal/infoModal';
import { dealTypeEnum } from '@/config/enum'
import { isCanOption } from '@/components/AuthWrapper'
import './index.scss'
import './index.ctc.css'

const { TextArea } = Input
const FormItem = Form.Item

function Index({ goto, query }) {
  const { isMenuIn,
    no,
    clueType,
    predictCategory,
    actualCategory,
    modelScene,
    key,
    assessStatus,
    distributeToUserId,
    createTime,
    validStatus,
    clueTypeGroup,
    allocateToMe
  } = query
  const dispatch = useDispatch()
  const [intelligenceDealForm] = Form.useForm()
  const formRef = useRef({})
  const { userInfo } = useSelector(({ userInfo }) => {
    return { userInfo }
  })
  const isGlobal = userInfo?.permissions?.some(item => item?.code == 'FP35937') //全局权限
  const [initPage, setInitPage] = useState(true)
  const [dataSource, setDataSource] = useState([])
  const [selectedRowKeys, setSelectedRowKeys] = useState([])
  const [isChecked, setIsChecked] = useState(false) //全选
  const [pageNo, setPageNo] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [totalElements, setTotalElements] = useState()
  const [allEnums, setAllEnums] = useState({
    mapEnum: {}, //map形式的枚举
    arrEnum: {} //arr形式的枚举
  })
  const [intelligenceNoList, setIntelligenceNoList] = useState([]) //存进redux
  const [checkDistributeMap, setCheckDistributeMap] = useState({})  //便于批量处理的时候校验每一条的处理权限是否是当前用户
  const [categoryListByScene, setCategoryListByScene] = useState({}) //根据场景确认预测类别和实际类别的枚举
  const [categoryEnum, setCategoryEnum] = useState([]) //预测类别、实际类别
  const [detailCategoryEnum, setDetailCategoryEnum] = useState([]) //小类枚举 
  const [batchFormClueType, setBatchFormClueType] = useState('') //批量处理-情报标记 的实际类别枚举 根据情报来源确定
  const [createdTimeRange, setCreatedTimeRange] = useState({
    createdTimeStart: createTime ? createTime?.[0] : '',
    createdTimeEnd: createTime ? createTime?.[1] : ''
  })
  const [intelligenceFocus, setIntelligenceFocus] = useState(
    allocateToMe == '1' ? 'distributeToUserId' : (localStorage.getItem('intelligenceFocus') || 'all')
  ) //用户习惯的情报重点--默认全部情报
  const [dealType, setDealType] = useState('noNeed') //决定情报处理modal内容
  const [dealModalShow, setDealModalShow] = useState(false)
  const [dealNos, setDealNos] = useState([]) //情报处理用到
  const [isInfoModalView, setIsInfoModalView] = useState(false) //外部协查-TP通知

  useEffect(() => {
    ; (async () => {
      // 获取所有枚举信息
      const { body, code, message: msg } = await getEnums()
      if (code == '0') {
        const newMapEnum = {}
        const newArrEnum = {}
        Object.keys(body)?.map(item => {
          const newMap = {} //{1:'待评估'}
          const newArr = []
          if (item != 'informationCategoryListByScene' && typeof body[item] == 'object') {
            body[item]?.map(inItem => { //inItem是{key:,value:,subList:[{key,value}]}
              if (item == 'informationClueTypeGroupList' && inItem?.subList) {//情报大类下存在情报小类
                inItem.subList = inItem?.subList?.map(subItem => {
                  return {
                    label: subItem?.value,
                    value: subItem?.key,
                  }
                })
              }
              newMap[inItem?.key] = item == 'informationClueTypeGroupList' ? {
                label: inItem?.value,
                subList: inItem.subList
              } : inItem?.value

              newArr.push({
                label: inItem?.value,
                value: inItem?.key,
                ...inItem.subList ? { subList: inItem?.subList } : {}
              })
            })
          } else if (item == 'informationCategoryListByScene') {
            // 用于搜索条件联动
            setCategoryListByScene(body[item])
            // 获取所有的枚举，并去重，赋值给informationCategoryListByScene
            Object.keys(body[item]).map(inKey => {
              const inValueArr = body[item][inKey]
              inValueArr.map(inItem => {
                if (!Object.keys(newMap).includes(inItem?.key)) { //数组去重
                  newArr.push({ label: inItem?.value, value: inItem?.key })
                }
                newMap[inItem?.key] = inItem?.value
              })
            })
            setCategoryEnum(newArr)
          }
          newMapEnum[item] = newMap
          newArrEnum[item] = newArr
        })
        setAllEnums({
          mapEnum: newMapEnum,
          arrEnum: newArrEnum,
        })
        setDetailCategoryEnum(newArrEnum?.informationClueTypeList)
      } else {
        message.error(msg)
      }
    })()

      // 菜单进入页面默认不展示数据，返回列表进入页面展示数据;TP跳链进来展示数据
      ; (async () => {
        if (isMenuIn == 'false' || allocateToMe == '1') {
          if (allocateToMe == '1') localStorage.setItem('intelligenceFocus', 'distributeToUserId')
          // 获取列表信息
          const { code, body, message: msg } = await getListData({
            page: pageNo - 1,
            size: pageSize,
            no,
            clueType: clueType ? typeof clueType == 'string' ? [clueType] : clueType : [],
            predictCategory: predictCategory ? typeof predictCategory == 'string' ? [predictCategory] : predictCategory : [],
            actualCategory: actualCategory ? typeof actualCategory == 'string' ? [actualCategory] : actualCategory : [],
            modelScene: modelScene ? typeof modelScene == 'string' ? [modelScene] : modelScene : [],
            key,
            assessStatus: assessStatus ? typeof assessStatus == 'string' ? [assessStatus] : assessStatus : [],
            distributeToUserId: distributeToUserId || (intelligenceFocus == 'distributeToUserId' ? userInfo?.account : null),
            createdTimeStart: createTime ? createTime?.[0] : '',
            createdTimeEnd: createTime ? createTime?.[1] : '',
            ...intelligenceFocus == 'myFollower' || intelligenceFocus == 'myParticipant' ? { [intelligenceFocus]: true } : {}
          })
          if (code == '0') {
            setDataSource(body?.content)
            const newCheckDistributeMap = {}
            const newIntelligenceNoList = body?.content.map(item => {
              newCheckDistributeMap[item?.no] = {
                distributeToUserId: item?.distributeToUserId || '',
                clueType: item?.clueType,
                actualCategory: item?.actualCategory || ''
              }
              return item?.no
            })
            setTotalElements(body?.totalElements)
            setIntelligenceNoList(newIntelligenceNoList)
            setCheckDistributeMap(newCheckDistributeMap)
            await dispatch(setIntelligenceNoListAction(newIntelligenceNoList))
          } else {
            message.error(msg)
          }
        }
      })()

  }, [])

  const rowSelection = {
    selectedRowKeys,
    onChange: (selectedRowKeys) => {
      if (selectedRowKeys.length == 0) {
        setIsChecked(false)
      }
      setSelectedRowKeys([...selectedRowKeys]);
    },
  }

  const chooseAllItem = (e) => {
    if (e.target.checked == true) { //全选
      setIsChecked(true)
      const allSelectedKeys = dataSource.map(item => item.no)
      setSelectedRowKeys(allSelectedKeys)
    } else {
      setIsChecked(false)
      setSelectedRowKeys([])
    }
  }

  /**
   * 请求列表数据
   */
  const getIntelInfoListData = async (params) => {
    setInitPage(false)
    if (params['no']) {
      params.no = params.no.trim()
    }
    const { code, body, message: msg } = await getListData(params)
    if (code == '0') {
      setDataSource(body?.content)
      const newCheckDistributeMap = {}
      const newIntelligenceNoList = body?.content.map(item => {
        newCheckDistributeMap[item?.no] = {
          distributeToUserId: item?.distributeToUserId || '',
          clueType: item?.clueType,
          actualCategory: item?.actualCategory || ''
        }
        return item?.no
      })
      setTotalElements(body?.totalElements)
      setIntelligenceNoList(newIntelligenceNoList)
      setCheckDistributeMap(newCheckDistributeMap)
      await dispatch(setIntelligenceNoListAction(newIntelligenceNoList))
    } else {
      message.error(msg)
    }
  }

  /**
   * 分配
   */
  const allocateDeal = () => {
    if (selectedRowKeys.length == 0) {
      message.info('请先选择要处理的情报')
      return
    }
    setDealType('allocate')
    setDealModalShow(true)
    setDealNos(selectedRowKeys)
  }

  /**
   * 改变页码,携带搜索条件请求列表数据
   */
  const changePage = async (pageNumber, pageSize) => {
    // 如果此时有勾选，需要取消
    setSelectedRowKeys([])
    setIsChecked(false)
    setPageNo(pageNumber)
    setPageSize(pageSize)
    const params = await formRef.current.validateFields()
    const newParams = {
      ...params,
      ...createdTimeRange,
      page: pageNumber - 1,
      size: pageSize,
      ...params.source ? { clueTypeGroup: params?.source?.[0], clueType: params?.source?.[1] } : {},
      ...intelligenceFocus == 'myFollower' || intelligenceFocus == 'myParticipant' ? { [intelligenceFocus]: true } : {}
    }
    delete newParams?.source
    getIntelInfoListData(newParams)
  }

  /**
   * 跳转页面
   */
  const goToWithSearchCondition = (type, no) => {
    // 携带当前url上查询条件参数，一起跳转
    const params = new URLSearchParams(window.location.search)
    params.delete('isMenuIn')
    params.delete('allocateToMe')
    if (params.get('no') && params.get('no').trim().length) { //防止输入的情报编号字符串全部为空格
      params.set('isNoSearch', true)
    }
    params.set('no', no)
    const linkUrl = params.size == 0 ?
      `/intelligencePerception/detail?type=${type}` + params.toString() :
      '/intelligencePerception/detail?' + params.toString() + `&type=${type}`
    goto(linkUrl)
  }

  /**
   * 判断地址是否以http开头，决定是否跳转
   */
  function startsWithHttpOrHttps(str) {
    return str.startsWith('http')
  }

  /**
   * 批量处理-根据不同操作，进行不同校验，展示不同 Modal
   */
  const handleBatchDeal = (e) => {
    if (selectedRowKeys.length == 0) {
      message.info('请先选择要处理的情报')
    } else {
      // 校验1:选中的情报中是否有自己无权限的; 
      // 校验2:如果是批量处理--无需处理，校验实际类别是否标记 actualCategory
      const selectedClueTypeMap = {} //保存选中的所有情报来源，方便判断批量处理(情报标记)时判断同一来源 clueType
      for (let i = 0; i < selectedRowKeys.length; i++) {
        const item = selectedRowKeys[i]
        if (isGlobal == false && checkDistributeMap[item].distributeToUserId != userInfo.account) { //有全局权限时，特殊处理
          message.info('存在未分配给您的情报，不可处理')
          return
        }

        const itemClueType = checkDistributeMap[item]?.clueType
        selectedClueTypeMap[categoryListByScene.hasOwnProperty(itemClueType) ? itemClueType : 'default'] = item
      }
      // 校验3:如果是批量处理--情报标记，需要校验是否同一情报来源
      if (Object.keys(selectedClueTypeMap).length > 1) {
        message.info('所选情报来源包含不同范围的风险类别，请重新选择！')
        return
      }

      // 设置批量处理中的情报来源，根据情报来源显示实际类别的枚举
      setBatchFormClueType(Object.keys(selectedClueTypeMap)[0])
      setDealType(e.key)
      setDealNos(selectedRowKeys)
      setDealModalShow(true)
    }

  }


  /**
   * 情报关注  no:情报编号  currentStatus：当前是否关注
   */
  const changeFocus = async (no, currentStatus) => {
    // 调接口
    let res = currentStatus ? await followIntelligence(no) : await unfollowIntelligence(no)
    if (res.code == '0') {
      message.success(res.message || '操作成功')
      // 重新请求列表数据
      const params = await formRef.current.validateFields()
      const newParams = {
        ...params,
        ...createdTimeRange,
        page: pageNo - 1,
        size: pageSize,
        ...params.source ? { clueTypeGroup: params?.source?.[0], clueType: params?.source?.[1] } : {},
        ...intelligenceFocus == 'myFollower' || intelligenceFocus == 'myParticipant' ? { [intelligenceFocus]: true } : {}
      }
      delete newParams?.createTime
      delete newParams?.source
      getIntelInfoListData(newParams)
    } else {
      message.info(res.message || '操作失败')
    }
  }

  /**
   * 改变情报来源 大类-小类-情报类别三者联动
   */
  const changeCategory = (e) => {
    const broadCategory = e[0]
    const detailCategory = e[1]

    // 1.改变小类枚举
    let currentCategoryEnum = broadCategory ?
      allEnums?.mapEnum?.informationClueTypeGroupList[broadCategory]?.subList
      : allEnums?.arrEnum?.informationClueTypeList
    setDetailCategoryEnum(currentCategoryEnum)
    //小类中的值，去掉不存在在小类枚举中的值source
    const allClueTypeKeyArr = currentCategoryEnum?.map(item => (item?.value))
    const newClueType = detailCategory?.filter(item => allClueTypeKeyArr.includes(item))
    formRef.current.setFieldsValue({ source: [broadCategory, newClueType] })


    //2.改变预测类别枚举
    let newEnum = []
    if (newClueType && newClueType.length != 0) { //2.1小类有值
      newClueType.map(item => {
        if (Object.keys(categoryListByScene).includes(item)) {
          newEnum.push(...categoryListByScene[item])
        } else {
          newEnum.push(...categoryListByScene['default'])
        }
      })
    } else if (broadCategory && (!newClueType || newClueType.length == 0)) { //2.2大类有值，小类无=>预测类别是所有小类对应的去重
      const currentDetailEnum = allEnums?.mapEnum?.informationClueTypeGroupList[broadCategory]?.subList
      currentDetailEnum.map(item => {
        if (Object.keys(categoryListByScene).includes(item.value)) {
          newEnum.push(...categoryListByScene[item.value])
        } else {
          newEnum.push(...categoryListByScene['default'])
        }
      })
    } else {//2.3 大类无，小类无 => 所有枚举值
      newEnum = allEnums?.arrEnum?.informationCategoryListByScene
    }
    // 对newEnum去重
    const enumMap = {}
    newEnum.forEach(item => {
      enumMap[item.value] = item
    })
    newEnum = Object.values(enumMap)
    setCategoryEnum(newEnum)

    // 若表单中预测类别/实际类别的值不为空，去掉不包含在上述枚举中的值
    const { predictCategory, actualCategory } = formRef?.current?.getFieldsValue()
    const allCategoryKeyArr = newEnum.map(item => (item.key))
    if (predictCategory) {
      const newPredictCategory = predictCategory.filter(item => allCategoryKeyArr.includes(item))
      formRef.current.setFieldsValue({ predictCategory: newPredictCategory })
    }
    if (actualCategory) {
      const newActualCategory = actualCategory.filter(item => allCategoryKeyArr.includes(item))
      formRef.current.setFieldsValue({ actualCategory: newActualCategory })
    }

  }

  const resetSearchForm = async () => {
    // 清空url中参数
    formRef.current.setFieldsValue({
      no: null,
      source: [],
      clueType: [],
      predictCategory: [],
      actualCategory: [],
      modelScene: [],
      key: null,
      assessStatus: [],
      distributeToUserId: null,
      createTime: [],
      validStatus: null
    })
    // 重置url
    const newUrl = window.location.pathname + '?isMenuIn=false'
    window.history.replaceState({}, document.title, newUrl)
    // 重置小类、预测类别
    setCategoryEnum(allEnums?.arrEnum?.informationCategoryListByScene)
    setDetailCategoryEnum(allEnums?.arrEnum?.informationClueTypeList)
    setPageNo(1)
    setPageSize(10)
    setCreatedTimeRange({
      createdTimeStart: '',
      createdTimeEnd: '',
    })
    setSelectedRowKeys([])
    setIsChecked(false)
  }

  const handleReset = () => {
    resetSearchForm()
    if (intelligenceFocus == 'distributeToUserId') formRef.current.setFieldsValue({ distributeToUserId: userInfo?.account })
    const newParams = {
      page: 0,
      size: 10,
      ...intelligenceFocus == 'distributeToUserId' ? { distributeToUserId: userInfo?.account } : {},
      ...(intelligenceFocus == 'myFollower' || intelligenceFocus == 'myParticipant') ? { [intelligenceFocus]: true } : {}
    }
    getIntelInfoListData(newParams)
  }


  return (
    <div className="intelligence-container">
      {/* 不参与下方查询表单，点击后携带查询条件直接搜索 */}
      <div className='ml25'>
        <ProFormRadio.Group
          name="radio-group"
          radioType="button"
          label=""
          fieldProps={{
            value: intelligenceFocus,
            onChange: async (e) => {
              resetSearchForm()
              localStorage.setItem('intelligenceFocus', e.target.value)
              setIntelligenceFocus(e.target.value)
              if (e.target.value == 'distributeToUserId') formRef.current.setFieldsValue({ distributeToUserId: userInfo?.account })
              // 重新请求数据
              const newParams = {
                page: 0,
                size: 10,
                ...e.target.value == 'distributeToUserId' ? { distributeToUserId: userInfo?.account } : {},
                ...(e.target.value == 'myFollower' || e.target.value == 'myParticipant') ? { [e.target.value]: true } : {}
              }
              getIntelInfoListData(newParams)
            }
          }}
          options={[{ label: '全部情报', value: 'all' }, { label: '分配我的', value: 'distributeToUserId' }, { label: '我关注的', value: 'myFollower' }, { label: '我参与的', value: 'myParticipant' }]}
        />
      </div>

      <QueryFilter
        style={{ backgroundColor: '#fff', marginTop: '-24px' }}
        defaultCollapsed={false}
        syncToUrl
        split
        formRef={formRef}
        submitter={{
          resetButtonProps: {
            onClick: handleReset
          },
          render: (props, doms) => {
            return doms.reverse()
          },
        }}
        initialValues={{
          no,
          predictCategory: predictCategory ? typeof predictCategory == 'string' ? [predictCategory] : predictCategory : [],
          actualCategory: actualCategory ? typeof actualCategory == 'string' ? [actualCategory] : actualCategory : [],
          modelScene: modelScene ? typeof modelScene == 'string' ? [modelScene] : modelScene : [],
          key,
          assessStatus: assessStatus ? typeof assessStatus == 'string' ? [assessStatus] : assessStatus : [],
          distributeToUserId: distributeToUserId || (intelligenceFocus == 'distributeToUserId' ? userInfo?.account : null),
          createdTimeStart: createTime ? createTime?.[0] : '',
          createdTimeEnd: createTime ? createTime?.[1] : '',
          validStatus: validStatus ? parseInt(validStatus) : null,
          source: [clueTypeGroup || null, clueType ? typeof clueType == 'string' ? [clueType] : clueType : []]
        }}
        onFinish={async (params) => {
          // 点击搜素条件的查询按钮，重置页码
          setPageNo(1)
          setPageSize(10)

          if (params?.createTime) {
            setCreatedTimeRange({
              createdTimeStart: params?.createTime?.[0] || '',
              createdTimeEnd: params?.createTime?.[1] || '',
            })
          } else {
            // 清空时间
            setCreatedTimeRange({
              createdTimeStart: '',
              createdTimeEnd: ''
            })
          }
          const newParams = {
            ...params,
            createdTimeStart: params?.createTime?.[0] || '',
            createdTimeEnd: params?.createTime?.[1] || '',
            page: 0,
            size: pageSize,
            ...params.source ? { clueTypeGroup: params?.source?.[0], clueType: params?.source?.[1] } : {},
            ...intelligenceFocus == 'myFollower' || intelligenceFocus == 'myParticipant' ? { [intelligenceFocus]: true } : {}
          }
          delete newParams?.createTime
          delete newParams?.source
          getIntelInfoListData(newParams)

        }}
      >
        <ProFormText name="no" label="情报编号" />
        <div className='source_container'>
          <ProFormFieldSet name="source" label="情报来源" transform={(value) => ({ clueTypeGroup: value[0], clueType: value[1] })} onChange={changeCategory}>
            <ProFormSelect
              placeholder='大类'
              options={allEnums?.arrEnum?.informationClueTypeGroupList}
            />
            <ProFormSelect
              placeholder='小类'
              mode='multiple'
              options={detailCategoryEnum}
            />

          </ProFormFieldSet>
        </div>
        <ProFormSelect name="predictCategory" label="预测类别" mode='multiple' options={categoryEnum} />
        <ProFormSelect name="actualCategory" label="实际类别" mode='multiple' options={categoryEnum} />
        <ProFormSelect name="modelScene" label="业务场景" mode='multiple' valueEnum={allEnums?.mapEnum?.informationSceneList} />
        <ProFormText name="key" label="关键字" />
        <ProFormSelect name="assessStatus" label="情报状态" mode='multiple' valueEnum={allEnums?.mapEnum?.informationStatusList} />
        <ProFormSelect showSearch name="distributeToUserId" disabled={intelligenceFocus == 'distributeToUserId'} label="当前处理人" valueEnum={allEnums?.mapEnum?.distributeToList} />
        <ProFormDateTimeRangePicker name="createTime" label="创建时间" />
        <ProFormSelect name="validStatus" label="有效情报" options={[{ value: 1, label: '有效' }, { value: 0, label: '无效' }]} />
      </QueryFilter>

      <div style={{ marginTop: '24px', padding: '24px', backgroundColor: '#fff' }}>
        {/* 初始页面,从菜单进入 */}
        {initPage && isMenuIn == null && !allocateToMe && (
          <div style={{ background: 'rgba(0, 0, 0, 0.02)', padding: '24px' }}>
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                <p
                  style={{
                    fontSize: 16,
                    color: 'rgba(0, 0, 0, 0.88)',
                    fontWeight: 500,
                  }}>
                  暂无数据
                </p>
              }
            />
          </div>
        )}
        {/* 有数据时 */}
        {(!initPage || isMenuIn == 'false' || allocateToMe) && <div>
          <ProList
            rowKey="no"
            itemLayout="vertical"
            toolBarRender={() => {
              return [
                <Checkbox key='allSelect' onChange={chooseAllItem} checked={isChecked}>全选</Checkbox>,
                <AuthWrapper auth={['FP31225']} key="batchDealWrapper">
                  <Dropdown menu={{
                    items: [{ label: '无需处理', key: 'noNeedBatch' }, { label: '处理完毕', key: 'finishBatch' }],
                    onClick: handleBatchDeal
                  }} >
                    <Button key="batchDeal" type="primary">
                      <Space>批量处理<DownOutlined /></Space>
                    </Button>
                  </Dropdown>
                </AuthWrapper>,
                <AuthWrapper auth={['FP31226']} key="distributeWrapper">
                  <Button key="distribute" type="primary" onClick={allocateDeal}>
                    分配
                  </Button>
                </AuthWrapper>
              ]
            }}
            dataSource={dataSource}
            rowSelection={rowSelection}
            tableAlertRender={({ selectedRowKeys }) => {
              return (
                <>
                  <Space size={24}>
                    <span>已选 {selectedRowKeys.length} 项</span>
                  </Space>
                </>
              )
            }}
            metas={{
              content: {
                search: false,
                render: (_, record) => {
                  const { no, content, sourceAddress, eventTime, userName, clueType, title, follower, validStatus } = record //focus表示关注，todo
                  const { predictCategory, modelScene, assessStatus, actualCategory, distributeToUserName, distributeToUserId, createdTime } = record
                  return (
                    <div className="df ">
                      {/* 列表项左侧内容 */}
                      <div style={{ flex: '1', borderRight: '0.5px solid #d9d9d9' }}>
                        <div>
                          <div className="fs14" >情报编号：{no}</div>
                          <div className='mt8 fs20 fwb title-container'><a onClick={() => { goToWithSearchCondition('edit', no) }}>{title ? title : '无标题'}</a></div>
                        </div>

                        <div className="mt8">
                          <Tooltip title={'预测类别：' + predictCategory}><Tag>{predictCategory}</Tag></Tooltip>
                          {modelScene ? <Tooltip title={'业务场景：' + allEnums?.mapEnum?.informationSceneList?.[modelScene] || modelScene}><Tag>{allEnums?.mapEnum?.informationSceneList?.[modelScene] || modelScene}</Tag></Tooltip> : <></>}
                          {assessStatus || assessStatus == 0 ? <Tooltip title={'情报状态：' + allEnums?.mapEnum?.informationStatusList?.[assessStatus]}><Tag color='blue'>{allEnums?.mapEnum?.informationStatusList?.[assessStatus]}</Tag></Tooltip> : <></>}
                          {actualCategory ? <Tooltip title={'实际类别：' + allEnums?.mapEnum?.informationCategoryListByScene?.[actualCategory]}><Tag color='blue'>{allEnums?.mapEnum?.informationCategoryListByScene?.[actualCategory]}</Tag></Tooltip> : <></>}
                          {validStatus ? <Tag color='green'>有效情报</Tag> : null}
                        </div>

                        <div className="mt8">
                          {content ? <ExpandContent content={content} /> : <></>}
                          <div className="mt18 df fs14" style={{ color: 'gray' }}>
                            <div className="mr10">{eventTime}</div>
                            <div className="df">
                              <div className="mr8">{userName}</div>
                              发布在
                              {record?.sourceAddress && startsWithHttpOrHttps(record?.sourceAddress) ?
                                <a className="ml8" onClick={() => { window.open(sourceAddress) }}>{allEnums?.mapEnum?.informationClueTypeList?.[clueType] ? allEnums.mapEnum.informationClueTypeList[clueType] : clueType}</a>
                                :
                                <div className="ml8">{allEnums?.mapEnum?.informationClueTypeList?.[clueType] ? allEnums.mapEnum.informationClueTypeList[clueType] : clueType}</div>}
                              {/* 如像QQ这种的，需要显示群号 */}
                              {record?.sourceAddress && startsWithHttpOrHttps(record?.sourceAddress) == false ?
                                <> ({sourceAddress}) </>
                                : null}
                            </div>
                          </div>
                        </div>
                      </div>
                      {/* 列表项右侧内容 */}
                      <div style={{ width: '400px' }}>
                        <div className="pl20">
                          <div className='df jcsb'>
                            <div>处理人：{distributeToUserName}</div>
                            <div>创建时间：{createdTime?.slice(0, 10)}</div>
                          </div>
                          {/* 快捷评估 */}
                          <AuthWrapper auth={['FP31225']}>
                            {/* 如果用户和事件的处理人不一致，则不显示 */}
                            <QuickAcessForm
                              no={no}
                              hasAuth={userInfo.account == distributeToUserId || isGlobal}
                              clueType={clueType}
                              needEnums={{
                                informationStatusEnum: allEnums?.arrEnum?.informationStatusList,
                                informationCategoryMap: allEnums?.mapEnum?.informationCategoryListByScene,
                                categoryListByScene
                              }}
                              predictCategory={predictCategory}
                              actualCategory={actualCategory}
                              getIntelInfoListData={getIntelInfoListData}
                              intelligenceFocus={intelligenceFocus}
                              filterDetail={{ formRef, createdTimeRange, pageNo, pageSize }}
                            />
                          </AuthWrapper>
                          {/* 情报处理 */}
                          <div className="mt8 ctc-br8 ctc-pl15-pr15-pt5-pb5 bss ctc-bw1 bcd9d9d9">
                            <div className='df aic jcsb'>
                              <div className="caaaaaa">情报处理</div>
                              <div className='df'>
                                {(follower && follower.includes(userInfo?.account)) ? <><Tooltip title='取消关注'><StarFilled className='c08c mr4 fs16' onClick={() => { changeFocus(no, false) }} /></Tooltip>已关注</>
                                  : <><Tooltip title='添加关注'><StarOutlined className='caaa mr4 fs16' onClick={() => { changeFocus(no, true) }} /></Tooltip>关注</>}
                              </div>
                            </div>

                            <div className='pl30 pr30 df jcc' style={{ flexWrap: 'wrap' }}>
                              {dealTypeEnum.dealOptionArr.map(optItem => {
                                return <Button
                                  key={optItem?.key}
                                  type='primary'
                                  className='m4 w130'
                                  disabled={(userInfo.account != distributeToUserId && !isGlobal) || (!isCanOption(userInfo?.permissions, 'FP31225'))}
                                  onClick={() => {
                                    if ((optItem?.key == 'noNeed' || optItem?.key == 'finish') && checkDistributeMap[no].actualCategory.length == 0) { //需校验实际类别是否标记
                                      message.info('请标记情报实际类别')
                                      return
                                    }
                                    setDealType(optItem?.key)
                                    setDealModalShow(true)
                                    setDealNos([no])
                                  }}>{optItem.label}</Button>
                              })}
                            </div>

                          </div>
                        </div>

                      </div>
                    </div>
                  )
                }
              }
            }} />

          <div className="bgcffffff p8">
            <Pagination
              className="timeline-pagination"
              total={totalElements}
              showTotal={(total, range) => `第${range[0]}-${range[1]}条/总共 ${total}条`}
              defaultPageSize={10}
              onChange={changePage}
              showSizeChanger={true}
              pageSize={pageSize}
              current={pageNo}
            />
          </div>
        </div>
        }

      </div>

      <IntelligenceDealModal
        allEnums={allEnums}
        dealNos={dealNos}
        categoryListByScene={categoryListByScene}
        intelligenceDealForm={intelligenceDealForm}
        batchFormClueType={batchFormClueType}
        dealModalShow={dealModalShow}
        type={dealType}
        filterDetail={{ formRef, createdTimeRange, pageNo, pageSize, intelligenceFocus }}
        setIsInfoModalView={setIsInfoModalView}
        setDealModalShow={setDealModalShow}
        allSetOption={{
          setSelectedRowKeys,
          getIntelInfoListData,
        }}
      />
      <InfoModal no={dealNos[0]} isModalShow={isInfoModalView} setIsModalShow={setIsInfoModalView} />
    </div >
  )

}
function mapStateToProps(state) {
  const { intelligenceNoList } = state
  return { intelligenceNoList }
}
export default connect(mapStateToProps)(Index)
