import React, { useState } from 'react'
import { Form, message, Radio, Row, Col, Card, Tag, Checkbox, Input, Button, Tooltip, Divider } from 'antd'
import { StarFilled, StarOutlined } from '@ant-design/icons';
import { changeFieldStatus, getDetail, followIntelligence, unfollowIntelligence } from '@/services/IntelligencePerception'
import './intelligenceDealForm.scss'
import { dealTypeEnum } from '@/config/enum'

const { TextArea } = Input
const FormItem = Form.Item

const IntelligenceDealForm = ({
  no,
  setDetail,
  actionRef,
  userLayout,
  setUserLayout,
  hasAuth,
  hasOperateAuth, //操作权限独立于上方的权限
  dealForm,
  needEnums,
  clueType,
  predictCategory,
  actualCategory,
  setDealType,
  setDealModalShow,
  isFollowView,
  setIsFollowView
}) => {
  const { categoryListByScene } = needEnums
  const [predictTypeColor, setPredictTypeColor] = useState(actualCategory ? actualCategory == predictCategory ? 'green' : 'red' : '') //预测类型tag的颜色
  const [isChecked, setIsChecked] = useState(actualCategory == predictCategory)


  // 点击勾选框
  const dealPredictActual = (e) => {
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
        dealForm.setFieldsValue({ actualCategory: predictCategory })
        changeActualType(predictCategory)
      } else {
        changeActualType(null)
        dealForm.setFieldsValue({ actualCategory: null })
      }
    } else {
      message.info('实际类别中不存在' + predictCategory)
    }

  }

  const changeActualType = async (val) => {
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
      //重新请求日志
      actionRef.current.reload()
      // 重新请求数据
      const { code: detailCode, body: detailBody, message: detailMsg } = await getDetail({ no })
      detailCode == '0' ? setDetail({
        ...detailBody,
        latestInfo: {
          ...detailBody.analysisNote ? { analysisNote: detailBody.analysisNote } : {},
          ...detailBody.dispositionConclusion ? { dispositionConclusion: detailBody.dispositionConclusion } : {},
          ...detailBody.relationInfo && Object.keys(detailBody.relationInfo) != 0 ? { relationInfo: detailBody.relationInfo } : {}
        }
      }) : null

    } else {
      message.error(msg)
    }
  }

  // 切换布局
  const changeLayout = (e) => {
    localStorage.setItem('layoutMode', e.target.value)
    setUserLayout(e.target.value)
  }

  /**
  * 情报关注/取关
  */
  const changeFocus = async (currentStatus) => {
    // 重新请求列表数据
    let res = currentStatus ? await followIntelligence(no) : await unfollowIntelligence(no)
    if (res.code == '0') {
      message.success(res.message || '操作成功')
      setIsFollowView(!isFollowView)
    } else {
      message.info(res.message || '操作失败')
    }
  }


  return <div className='intelligence-deal-container'>
    <Card>
      <div className='position-container' style={{ position: 'absolute', right: '16px', top: '15px' }}>
        位置：<Radio.Group onChange={changeLayout} defaultValue={localStorage.getItem('layoutMode') || 'right'} size="small" >
          <Radio.Button value="top">顶部</Radio.Button>
          <Radio.Button value="right">右侧</Radio.Button>
        </Radio.Group>
      </div>
      <div style={userLayout == 'top' ? { display: 'flex' } : {}}>
        <Col span={userLayout == 'top' ? 12 : 24}>
          <h4>情报处理</h4>
          <Form
            style={userLayout == 'right' ? { width: '400px' } : {}}
            form={dealForm}
            layout={userLayout == 'top' ? 'horizontal' : 'vertical'}
            initialValues={{
              actualCategory,
              predictCategory
            }}
          >
            <Row>
              <Col>
                <FormItem label='预测类别：'>
                  <FormItem name='predictCategory' noStyle>
                    <Tag color={predictTypeColor}>{predictCategory}</Tag>
                  </FormItem>
                  {/*无实际类别时，默认选中；点击选中时，实际类别变成和预测类别一致；若再手动更改实际类别，tag的颜色变红 */}
                  <Tooltip title={isChecked ? '取消实际类别相同标记' : '点击将实际类别标记为与预测类别相同'}>
                    <Checkbox disabled={!hasAuth||!hasOperateAuth} onChange={dealPredictActual} checked={isChecked} />
                  </Tooltip>
                </FormItem>
                <FormItem name='actualCategory' label='实际类别：' rules={[{ required: true, message: '请选择实际类别！' }]}>
                  <Radio.Group
                    buttonStyle="solid"
                    className="my-radio-group"
                    onChange={(e) => changeActualType(e.target.value)}
                    style={{ width: '100%' }}
                    disabled={!hasAuth||!hasOperateAuth}
                  >
                    <Row gutter={[8, 8]}>
                      {categoryListByScene[clueType] ?
                        categoryListByScene[clueType]?.map((item, index) => (
                          <Col key={index}><Radio.Button value={item.key} style={{ marginRight: '8px', borderRadius: '8px' }}>{item.value}</Radio.Button></Col>
                        )) :
                        categoryListByScene['default']?.map((item, index) => (
                          <Col key={index}><Radio.Button value={item.key} style={{ marginRight: '8px', borderRadius: '8px' }}>{item.value}</Radio.Button></Col>
                        ))
                      }
                    </Row>
                  </Radio.Group>
                </FormItem>
              </Col>
            </Row>
          </Form>
        </Col>

        {userLayout == 'right' ? <Divider /> : null}

        <Col span={userLayout == 'top' ? 12 : 24}>
          <div style={{ display: 'flex', alignItems: 'center', ...userLayout == 'right' ? { justifyContent: 'space-between' } : {} }}>
            <h4>情报标记</h4>
            <div>
              {isFollowView ? <div style={{ display: 'flex', alignContent: 'center', ...userLayout == 'top' ? { marginLeft: '175px' } : {} }}><Tooltip title='取消关注'><StarFilled style={{ color: '#08c', fontSize: '20px', marginRight: '4px' }} onClick={() => { changeFocus(false) }} /></Tooltip>已关注</div>
                : <div style={{ display: 'flex', alignContent: 'center', ...userLayout == 'top' ? { marginLeft: '190px' } : {} }}>
                  <Tooltip title='标记关注'><StarOutlined style={{ color: '#aaa', fontSize: '20px', marginRight: '4px' }} onClick={() => { changeFocus(true) }} /></Tooltip>关注</div>}
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-start', flexWrap: 'wrap', width: '400px' }}>
            {dealTypeEnum.dealOptionArr.map(optItem => {
              return <Button
                key={optItem?.key}
                type='primary'
                style={{ marginRight: '40px', width: '130px', marginTop: '4px' }}
                disabled={!hasAuth||!hasOperateAuth}
                onClick={() => {
                  if ((!actualCategory || actualCategory.length == 0) && (optItem?.key == 'noNeed'||'finish')) {
                    message.info('请先标记实际类别')
                    return
                  }
                  setDealType(optItem?.key)
                  setDealModalShow(true)
                }}>{optItem.label}</Button>
            })}
          </div>
        </Col>
      </div>
    </Card>

  </div>

}

export default IntelligenceDealForm
