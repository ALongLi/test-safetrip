import React, { useEffect, useState } from 'react'
import { Form, Tag, Checkbox, Select, Space, message, Tooltip } from 'antd'
import { changeFieldStatus } from '@/services/IntelligencePerception'
import './quickAcessForm.scss'


const QuickAcessForm = ({
  no,
  hasAuth,
  needEnums,
  clueType,
  predictCategory,
  actualCategory,
  getIntelInfoListData,
  intelligenceFocus,
  filterDetail }) => {
  const { informationStatusEnum, informationCategoryMap, categoryListByScene } = needEnums
  const { formRef, pageNo, pageSize, createdTimeRange } = filterDetail
  const FormItem = Form.Item
  const [demandForm] = Form.useForm()
  const [predictTypeColor, setPredictTypeColor] = useState('') //预测类型tag的颜色
  const [isChecked, setIsChecked] = useState(false)

  useEffect(() => {
    demandForm.setFieldsValue({ actualCategory })
    setPredictTypeColor(actualCategory ? actualCategory == predictCategory ? 'green' : 'red' : '')
    setIsChecked(actualCategory == predictCategory)
  }, [actualCategory])

  /**
   * 处理勾选框
   */
  const dealPredictActual = async (e) => {
    const actualEnum = categoryListByScene[clueType] ? categoryListByScene[clueType] : categoryListByScene['default']
    // 实际类别枚举中，是否包含预测类别
    let isIn = false
    actualEnum.map(item => {
      if (item.value == predictCategory) {
        isIn = true
      }
    })
    if (isIn) {
      setIsChecked(e.target.checked)
      if (e.target.checked == true) {
        setPredictTypeColor('green')
        // 将实际类别值变为和预测类别一致
        demandForm.setFieldsValue({ actualCategory: predictCategory })
        fixActualType(predictCategory)
      } else { //取消也要传，传null
        fixActualType(null)
      }
    } else {
      message.info('实际类别中不存在' + predictCategory)
    }

  }

  // 修改实际类别
  const fixActualType = async (val) => {
    const { code, message: msg } = await changeFieldStatus({
      no,
      field: 'actualCategory',
      value: val
    })
    if (code == '0') {
      message.success('修改实际分类成功')
      if (val != predictCategory) {
        setPredictTypeColor('red')
        setIsChecked(false)
      } else {
        setPredictTypeColor('green')
        setIsChecked(true)
      }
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
      message.error(msg)
    }
  }


  return (
    <>
      <div className="quick-access">
        <div className="quick-access-title">情报标记</div>
        <Form
          form={demandForm}>
          <Space>
            <FormItem
              name="predictCategory"
              label="预测类别"
              rules={[{ required: true, message: '请选择预测类别！' }]}>
              <Tag color={predictTypeColor}>{predictCategory}</Tag>
            </FormItem>
            <FormItem name='isChecked'>
              {/*无实际类别时，默认选中；点击选中时，实际类别变成和预测类别一致；若再手动更改实际类别，tag的颜色变红 */}
              <Tooltip title={isChecked ? '取消实际类别相同标记' : '点击将实际类别标记为与预测类别相同'}>
                <Checkbox disabled={!hasAuth} onChange={dealPredictActual} checked={isChecked} />
              </Tooltip>
            </FormItem>
          </Space>

          <FormItem
            name="actualCategory"
            label="实际类别"
            rules={[{ required: true, message: '请选择实际类别！' }]}>
            <Select
              disabled={!hasAuth}
              options={categoryListByScene[clueType] || categoryListByScene['default']}
              onChange={fixActualType}
              style={{ width: '85%' }} />
          </FormItem>

        </Form>
      </div>
    </>
  )


}

export default QuickAcessForm
