import { useRef, useState, useEffect } from 'react'
import ProTable from '@ant-design/pro-table'
import { QueryFilter, ProFormSelect, ProFormFieldSet,ModalForm, ProFormGroup, ProFormText } from '@ant-design/pro-form'
import { getEnums, getDistributeListData, saveDistributeConfig, deleteDistributeConfig } from '@/services/IntelligencePerception'
import { message, Button, Modal, Form } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import './IntelligenceConfig.scss'

const statusEnum = [{ value: '1', label: '有效' }, { value: '0', label: '无效' }]
function TableList() {
  const [distributeForm] = Form.useForm()
  const formRef = useRef()
  const [allEnums, setAllEnums] = useState({
    mapEnum: {}, //map形式的枚举
    arrEnum: {} //arr形式的枚举
  })
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
  })
  const [categoryListByScene, setCategoryListByScene] = useState({}) //根据场景确认预测类别和实际类别的枚举
  const [categoryEnum, setCategoryEnum] = useState([]) //预测类别
  const [detailCategoryEnum, setDetailCategoryEnum] = useState([]) //小类枚举 
  const [dataSource, setDataSource] = useState([]) //非分页查询
  const [isModalShow, setIsModalShow] = useState(false)
  const [type, setType] = useState('add')
  const [modalDetailCategoryEnum, setModalDetailCategoryEnum] = useState([]) //新增/编辑时的小类枚举 (可多选)
  const [modalCategoryEnum, setModalCategoryEnum] = useState([]) //新增/编辑时的预测类别
  const [currentId, setCurrenId] = useState('')

  const initColumns = [
    {
      title: '情报来源(大类)',
      dataIndex: 'clueTypeGroup',
      valueType: 'select',
      fieldProps: {
        options: allEnums?.arrEnum?.informationClueTypeGroupList,
      }
    },
    {
      title: '情报来源(小类)',
      dataIndex: 'clueType',
      valueEnum: allEnums?.mapEnum?.informationClueTypeList
    },
    {
      title: '预测类别',
      dataIndex: 'predictCategory',
      valueEnum: allEnums?.mapEnum?.informationClueTypeList
    },
    {
      title: '业务场景',
      dataIndex: 'modelScene',
      valueEnum: allEnums?.mapEnum?.informationSceneList
    },
    {
      title: '处理人',
      dataIndex: 'distributeToUserName',
      valueEnum: allEnums?.mapEnum?.distributeToList
    },
    {
      title: '是否有效',
      dataIndex: 'status',
      valueType: 'select',
      fieldProps: {
        options: statusEnum,
      }
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      sorter: (a, b) => a?.priority || 0 - b?.priority || 0,
    },
    {
      title: '创建时间',
      dataIndex: 'createdTime',
    },
    {
      title: '创建人',
      dataIndex: 'createdByName',
    },
    {
      title: '更新时间',
      dataIndex: 'updatedTime',
    },
    {
      title: '更新人',
      dataIndex: 'updatedByName',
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
          key="edit"
          onClick={() => {
            distributeForm.setFieldsValue({ ...record })
            const { clueTypeGroup,id } = record
            setIsModalShow(true)
            setType('edit')
            setCurrenId(id)
            // 设置情报来源小类、预测类别
            changeClueTypeGroup('broad', clueTypeGroup || [])

          }}>
          修改
        </a>,
        <a
          key="delete"
          onClick={() => {
            Modal.confirm({
              title: '是否确认删除？',
              content: '',
              onOk: async () => {
                const { code, message: msg } = await deleteDistributeConfig(record?.id)
                if (code == '0') {
                  message.success(msg || '删除成功')
                  // 重新请求列表
                  const params = await formRef.current.validateFields()
                  const newParams = {
                    ...params,
                    ...params.source ? { clueTypeGroup: params?.source?.[0], clueType: params?.source?.[1] } : {},
                  }
                  delete newParams?.source
                  getIntelInfoListData(newParams)
                } else {
                  message.info(msg || '删除失败')
                }
              }
            })
          }}>
          删除
        </a>,
      ],
    },

  ]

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
            setCategoryEnum(newArr) //预测类别枚举
          }
          newMapEnum[item] = newMap
          newArrEnum[item] = newArr

        })
        console.log('enum--', newMapEnum)
        console.log('enum--', newArrEnum)
        setAllEnums({
          mapEnum: newMapEnum,
          arrEnum: newArrEnum,
        })
        setDetailCategoryEnum(newArrEnum?.informationClueTypeList) //小类枚举
      } else {
        message.error(msg)
      }

      //请求列表数据
      getIntelInfoListData()
    })()



  }, [])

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
    //原有小类中的值，是否在小类枚举中
    let newClueType = detailCategory
    if (detailCategory) {
      const allClueTypeKeyArr = currentCategoryEnum?.map(item => (item?.value))
      newClueType = allClueTypeKeyArr.includes(detailCategory) ? detailCategory : null
      formRef.current.setFieldsValue({ source: [broadCategory, newClueType] })
    }

    //2.改变预测类别枚举
    let newEnum = []
    if (newClueType) { //2.1小类有值 =>预测类别根据小类取
      Object.keys(categoryListByScene).includes(newClueType) ?
        newEnum.push(...categoryListByScene[newClueType]) : newEnum.push(...categoryListByScene['default'])
    } else if (broadCategory && !newClueType) { //2.2大类有值，小类无=>预测类别是所有小类对应的去重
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

    // 如果预测类别的值不为空，原有预测类别的值，是否在上述新枚举中
    const { predictCategory } = formRef?.current?.getFieldsValue()
    if (predictCategory) {
      const allCategoryKeyArr = newEnum.map(item => (item.value))
      const newPredictCategory = allCategoryKeyArr.includes(predictCategory) ? predictCategory : null
      formRef.current.setFieldsValue({ predictCategory: newPredictCategory })
    }

  }

  /**
   * 详情页：改变情报来源大类  大类-小类-情报类别 三者联动
   * 为啥不复用上述代码，上述都是单选，这里都是多选
   * type:broad 情报大类 detail情报小类
   */
  const changeClueTypeGroup = (type, value) => {
    let currentDetailClueType //根据这个值去筛选预测类别，小类有值时，为小类值；小类无值时，为大类下的所有小类
    let DetailCategoryEnum = [] //新的小类枚举
    //1.改变小类枚举
    if (type == 'broad') {
      if (value.length != 0) {
        let newDetailEnum = []
        value?.map(broadType => {
          newDetailEnum.push(...allEnums?.mapEnum?.informationClueTypeGroupList[broadType]?.subList)
        })
        // 不同大类下的小类可能会有重叠，去重;
        const enumMap = {}
        newDetailEnum.forEach(item => {
          enumMap[item.value] = item
        })
        //如果小类的值不为空，去掉不包含在上述枚举中的值
        const clueTypeArr = distributeForm?.getFieldValue('clueType')
        if (clueTypeArr && clueTypeArr.length != 0) {
          const newclueType = clueTypeArr.filter(item => Object?.keys(enumMap)?.includes(item))
          distributeForm.setFieldsValue({ clueType: newclueType })
          currentDetailClueType = newclueType.length != 0 ? newclueType : Object.keys(enumMap)
        } else { //小类值为空，currentDetailClueType为所有大类对应的小类枚举
          currentDetailClueType = Object.keys(enumMap)
        }
        DetailCategoryEnum = Object.values(enumMap)
      } else {
        DetailCategoryEnum = allEnums?.arrEnum?.informationClueTypeList
        currentDetailClueType = allEnums?.arrEnum?.informationClueTypeList
      }

      setModalDetailCategoryEnum(DetailCategoryEnum)
    } else { //改变的是小类
      currentDetailClueType = value && value.length != 0 ? value : modalDetailCategoryEnum.map(item => item?.value)
    }

    //2. 根据修正后的小类值，修改预测类别枚举
    let newDetailClueTypeEnum = []
    currentDetailClueType.map(ClueTypeItem => {
      if (Object.keys(categoryListByScene).includes(ClueTypeItem)) {
        newDetailClueTypeEnum.push(...categoryListByScene[ClueTypeItem])
      } else {
        newDetailClueTypeEnum.push(...categoryListByScene['default'])
      }
    })
    const enumMap = {} // 去重
    newDetailClueTypeEnum.forEach(item => {
      enumMap[item.value] = item
    })
    // 3.如果预测类别值不为空，去掉不包含在上述枚举中的值
    const predictCategoryArr = distributeForm?.getFieldValue('predictCategory')
    if (predictCategoryArr && predictCategoryArr.length != 0) {
      const newPredictCategory = predictCategoryArr.filter(item => Object?.keys(enumMap)?.includes(item))
      distributeForm.setFieldsValue({ predictCategory: newPredictCategory })
    }
    setModalCategoryEnum(Object.values(enumMap))

  }


  /**
   * 请求列表数据
   */
  const getIntelInfoListData = async (params) => {
    const { code, body, message: msg } = await getDistributeListData(params)
    if (code == '0') {
      setDataSource(body)
      // 页码回到第一页
      setPagination({ ...pagination, current: 1 })
    } else {
      message.error(msg)
    }
  }


  return <>
    <QueryFilter
      defaultCollapsed={false}
      formRef={formRef}
      split
      submitter={{
        render: (props, doms) => {
          return doms.reverse()
        },
      }}
      onFinish={async (params) => {
        const newParams = {
          ...params,
          ...params.source ? { clueTypeGroup: params?.source?.[0], clueType: params?.source?.[1] } : {},
        }
        delete newParams?.source
        getIntelInfoListData(newParams)
      }}
    >
      <div className='source_container'>
        <ProFormFieldSet name="source" label="情报来源" transform={(value) => ({ clueTypeGroup: value[0], clueType: value[1] })} onChange={changeCategory}>
          <ProFormSelect placeholder='大类' options={allEnums?.arrEnum?.informationClueTypeGroupList} />
          <ProFormSelect placeholder='小类' options={detailCategoryEnum} />
        </ProFormFieldSet>
      </div>
      <ProFormSelect name="predictCategory" label="预测类别" options={categoryEnum} />
      <ProFormSelect name="modelScene" label="业务场景" valueEnum={allEnums?.mapEnum?.informationSceneList} />
      <ProFormSelect showSearch name="distributeToUserId" label="分配处理人" valueEnum={allEnums?.mapEnum?.distributeToList} />
      <ProFormSelect name="status" label="是否有效" options={statusEnum} />
    </QueryFilter>

    <ProTable
      rowKey='id'
      search={false}
      columns={initColumns}
      dataSource={dataSource || []}
      toolBarRender={() => [
        <Button
          key="add"
          type="primary"
          onClick={() => {
            setType('add')
            setIsModalShow(true)
            // 设置小类枚举、预测类别枚举
            setModalDetailCategoryEnum(allEnums?.arrEnum?.informationClueTypeList) //Modal预测类别枚举
            setModalCategoryEnum(allEnums?.arrEnum?.informationCategoryListByScene) //Modal小类枚举
            distributeForm.resetFields()
          }}
          icon={<PlusOutlined />}>
          新增
        </Button>,
      ]}
      pagination={{
        ...pagination,
        onChange: (current, pageSize) => {
          setPagination({ current, pageSize })
        }
      }}
    />

    <ModalForm
      open={isModalShow}
      title={type == 'add' ? '新增' : '修改'}
      form={distributeForm}
      modalProps={{
        onCancel: () => {
          distributeForm.resetFields()
          setIsModalShow(false)
        },
      }}
      submitTimeout={2000}
      layout={'horizontal'}
      labelCol={{
        style: {
          width: 130,   // 统一标签宽度
          textAlign: 'right',
          whiteSpace: 'nowrap'
        }
      }}
      onFinish={async (values) => {
        const { code, message: msg } = await saveDistributeConfig({
          ...values,
          ...type == 'edit' ? { id: currentId } : {}
        })
        if (code == '0') {
          message.success(msg || '保存成功')
          setIsModalShow(false)
          // 重新请求列表
          const params = await formRef.current.validateFields()
          const newParams = {
            ...params,
            ...params.source ? { clueTypeGroup: params?.source?.[0], clueType: params?.source?.[1] } : {},
          }
          delete newParams?.source
          getIntelInfoListData(newParams)

        } else {
          message.info(msg || '保存失败')
        }

      }}>
      <div style={{ marginTop: '24px', marginLeft: '20px' }}>
        <ProFormGroup title='分配条件'>
          <ProFormSelect
            label='情报来源(大类)'
            name='clueTypeGroup'
            width='sm'
            mode='multiple'
            onChange={(val) => changeClueTypeGroup('broad', val)}
            options={allEnums?.arrEnum?.informationClueTypeGroupList}
          />
          <ProFormSelect
            label='情报来源(小类)'
            name='clueType'
            mode='multiple'
            width='sm'
            onChange={(val) => changeClueTypeGroup('detail', val)}
            options={modalDetailCategoryEnum}
          />
          <ProFormSelect name="predictCategory" width='sm' label="预测类别" mode='multiple' options={modalCategoryEnum} />
          <ProFormSelect name="modelScene" width='sm' label="业务场景" mode='multiple' valueEnum={allEnums?.mapEnum?.informationSceneList} />
        </ProFormGroup>
        <ProFormGroup title='分配人'>
          <ProFormSelect showSearch width='sm' mode='multiple' name="distributeToUserId" label="当前处理人" valueEnum={allEnums?.mapEnum?.distributeToList} rules={[{ required: true, message: '请选择处理人！' }]} />
        </ProFormGroup>
        <ProFormGroup title='其他配置'>
          <ProFormSelect name="status" width='sm' label="是否有效" options={[{ value: 1, label: '有效' }, { value: 0, label: '无效' }]} rules={[{ required: true }]} />
          <ProFormText name="priority" width="sm" label="优先级" tooltip="数字越小，优先级越高" rules={[{ pattern: /^\d+$/, message: "必须输入非负整数" }]}/>
        </ProFormGroup>
      </div>
    </ModalForm>

  </>

}

export default TableList