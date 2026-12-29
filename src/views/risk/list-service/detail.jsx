import { getBWListCorp, getDimensions, getLibs, getScenes, inputBwList } from '@/services/bwList'
import { translate } from '@/util/shark'
import ProForm, {
  ProFormDatePicker,
  ProFormList,
  ProFormSelect,
  ProFormText,
  ProFormTextArea,
} from '@ant-design/pro-form'
import { useAsyncEffect, useSetState } from 'ahooks'
import { Button, Card, Col, Form, message, Modal, notification, Row, Space, Tag } from 'antd'
import { useRef, useState } from 'react'
import dayjs from 'dayjs'
import RskMultiText from './RskMultiText'
import { ExclamationCircleFilled } from '@ant-design/icons'
import { omit, omitBy } from 'lodash-es'

const layout = {
  labelCol: {
    // span: 2,
    flex: '150px',
  },
  wrapperCol: {
    span: 18,
  },
}

// 名单库下拉、录入信息卡片都撑满所在列的剩余宽度，保证两者右侧对齐
const fullWidthLayout = {
  labelCol: {
    flex: '150px',
  },
  wrapperCol: {
    flex: 'auto',
  },
}

// 卡片内字段：label 固定宽度，输入框撑满所在列，右边缘与卡片对齐
const cardItemLayout = {
  labelCol: {
    flex: '110px',
  },
  wrapperCol: {
    flex: 'auto',
  },
}

const colors = ['green', 'blue', 'purple', 'orange', 'red', 'volcano', 'geekblue', 'lime']
export default function Detail({ goto, query }) {
  const { type, listNo } = query
  // 列表页名单库为多选，带过来的 listNo 可能是逗号分隔的多个编号
  const initialListNos = String(listNo ?? '')
    .split(',')
    .filter(Boolean)
  const formRef = useRef()
  const bwListCorpRef = useRef()
  const [form] = Form.useForm()

  const [listNoQuery, setListNoQuery] = useState([])

  /**
   * 返回列表页地址：录入页 query 由列表页带入筛选条件，回列表页时按原条件还原
   * type 只用于区分单个/批量录入，不属于列表页筛选条件
   */
  const getBackToListUrl = () => {
    const params = omitBy(omit(query || {}, ['type']), (v) => v == null || v === '')
    const search = new URLSearchParams(params).toString()
    return '/risk/list-service' + (search ? `?${search}` : '')
  }

  const [enumState, setEnumState] = useSetState({
    scenesEnum: {},
    allListNo: [],
    listNos: [],
    alllistNoEnum: {},
    epNoList: [],
    categoryList: [],
    mappingTypeList: [],
    bwListCorp: [],
  })

  /**
   * 保存
   * @param {Object} values
   */
  const submit = async (values) => {
    console.log(values)
    values.inputs.forEach((item) => {
      item.valueMap = item.valueMap || {}
      const { multi } = item
      item.corp = item?.corp.join(',')
      if (!multi) {
        item.valueMap = omitBy(item.valueMap, (value) => value?.trim() === '')
      }

      const { valueMap, params } = item

      if (type != 'batch' && multi) {
        // 单个录入，多维度并且关系
        item.valueMap[params[0].keyType] = valueMap?.[params?.[0]?.keyType]?.join('&&') || ''
      }
    })
    if (values.startValidDate == dayjs().format('YYYY-MM-DD')) {
      values.startValidDate = dayjs().format('YYYY-MM-DD HH:mm:ss')
    }
    const {
      body,
      code,
      message: msg,
    } = await inputBwList({
      ...values,
      batch: type == 'batch',
    })
    if (code === '0') {
      message.success(translate('common-operate-success'))
      // 提交成功按原筛选条件返回列表页，列表页会重新查询
      goto(getBackToListUrl())
    } else {
      notification['error']({
        message: translate('common-operate-fail') + '!!!',
        description: msg,
        duration: 5,
        key: 'error',
      })
    }
  }
  useAsyncEffect(async () => {
    const { body, code } = await getScenes()
    if (code == '0') {
      const scenesEnum = body.reduce((obj, item) => {
        // 假设每个item都是一个包含键和值的数组或对象
        // 如果item是对象，则直接使用它
        // 如果item是数组，则假设第一个元素是键，第二个元素是值
        const { scenesNo, scenesName } = item
        obj[scenesNo] = {
          text: scenesNo + '-' + scenesName,
          ...item,
        }
        return obj
      }, {})
      setEnumState({
        scenesEnum,
      })
    }
    // setTimeout(async () => {
    //   if (listNo) {
    //     await handleListNoChange([listNo])
    //   }
    // }, 1000)
  }, [])

  useAsyncEffect(async () => {
    const { body, code } = await getBWListCorp()
    if (code == '0') {
      bwListCorpRef.current = body
      setEnumState({
        bwListCorp: body,
      })
    }
  }, [])

  useAsyncEffect(async () => {
    const { body, code } = await getLibs()
    if (code == '0') {
      const alllistNoEnum = body.reduce((obj, item) => {
        // 假设每个item都是一个包含键和值的数组或对象
        // 如果item是对象，则直接使用它
        // 如果item是数组，则假设第一个元素是键，第二个元素是值
        const { listNo, listDesc, corpDesc } = item
        // item.label = listNo + `(${listDesc})` + `[${corpDesc}]`
        item.label = listNo + `(${listDesc})`
        item.value = listNo
        obj[listNo] = {
          // text: listNo + `(${listDesc})` + `[${corpDesc}]`,
          text: listNo + `(${listDesc})`,
          ...item,
        }
        return obj
      }, {})
      // 录入/批量录入只允许操作有写入权限的名单库
      const writableListNos = body.filter((item) => item.canWrite === true)
      setEnumState({
        alllistNoEnum,
        allListNo: writableListNos,
        listNos: writableListNos,
      })

      if (initialListNos.length) {
        // 名单库下拉只保留可写且能查到配置的编号，避免无权限/已下线的编号导致报错
        const validListNos = initialListNos.filter((no) => alllistNoEnum[no]?.canWrite === true)
        if (validListNos.length !== initialListNos.length) {
          formRef?.current?.setFieldsValue({ listNo: validListNos })
        }
        if (validListNos.length) {
          await handleListNoChange(
            validListNos,
            validListNos.map((no) => alllistNoEnum[no])
          )
        }
      }
    }
  }, [])

  const handleListNoChange = async (value, checkistNoEnum = undefined) => {
    if (value) {
      // const listNoEnum = alllistNoEnum || enumState.alllistNoEnum
      const { body, code } = await getDimensions(value)
      const { inputs: inputsValue } = formRef.current.getFieldsValue()
      const inputs = value.map((item, index) => {
        const filterInputs = inputsValue?.filter((old) => old.listNo == item)
        if (filterInputs.length > 0) {
          // 校验是否在当前列表中
          return filterInputs[0]
        }
        const { listNo, listDesc, corp, corpDesc, multi, extTips } = checkistNoEnum[index]
        let params = []
        if (multi) {
          params = body[item].true
        } else {
          params = body[item].false
        }
        return {
          listNo,
          listDesc,
          corp: corp.split(','),
          corpList: bwListCorpRef.current[item],
          corpDesc,
          multi,
          params,
          extTips,
        }
      })

      formRef?.current?.setFieldsValue({
        inputs: inputs,
      })
      if (code == '-1') {
        setListNoQuery([])
      } else {
        setListNoQuery(body)
      }
    } else {
      // setEnumState({
      //   listNos: enumState.allListNo,
      // })
    }
  }

  return (
    <>
      <Card className="mb16 br8" title={translate('configDetail')}>
        <ProForm
          form={form}
          formRef={formRef}
          {...layout}
          layout="horizontal"
          labelAlign="right"
          onFinish={submit}
          initialValues={{
            listNo: initialListNos,
            startValidDate: dayjs(),
          }}
          formKey="base-form-use-demo"
          submitter={false}
          autoFocusFirstInput>
          <Row>
            <Col span={8}>
              <ProFormSelect
                name="epNo"
                label={'名单场景'}
                valueEnum={enumState.scenesEnum}
                showSearch
                fieldProps={{
                  // fieldNames: { label: isEnUS ? 'nameEn' : 'nameZh', value: 'code' },
                  onChange: async (value) => {
                    if (value) {
                      const { listNos } = enumState.scenesEnum[value]
                      // const formatListNos = listNos.map((item) => ({
                      //   label: item.listNo + `(${item.listDesc})` + `[${item.corpDesc}]`,
                      //   value: item.listNo ,
                      // }))
                      // setEnumState({
                      //   listNos: formatListNos,
                      // })
                      // const res = await formRef?.current?.getFieldsValue()
                      // const checkListNo = res.listNo || ''
                      // if (formatListNos.filter((item) => checkListNo == item.value).length === 0) {
                      //   formRef?.current?.setFieldsValue({
                      //     listNo: undefined,
                      //   })
                      //   setListNoQuery([])
                      // }
                      setEnumState({
                        listNos: listNos
                          .filter((item) => item.canWrite === true)
                          .map((item) => ({
                            ...item,
                            label: item.listNo + `(${item.listDesc})`,
                            value: item.listNo,
                          })),
                      })

                      formRef?.current?.setFieldsValue({
                        listNo: undefined,
                        inputs: [],
                      })
                    } else {
                      setEnumState({
                        listNos: enumState.allListNo,
                      })
                    }
                  },
                }}
                placeholder={translate('common-pleaseChoose')}
              />
            </Col>
            <Col span={16}>
              <ProFormSelect
                {...fullWidthLayout}
                name="listNo"
                label={'名单库'}
                rules={[{ required: true, message: translate('cantNotEmpty') }]}
                options={enumState.listNos}
                fieldProps={{
                  // fieldNames: { label: isEnUS ? 'nameEn' : 'nameZh', value: 'code' },
                  mode: 'multiple',
                  style: { width: '100%' },
                  // onChange: async (value) => {
                  //   if (value) {
                  //     const { body, code } = await getDimensions(value)
                  //     const inputs = value.map((item) => {
                  //       const { listNo, listDesc, corp, corpDesc, multi } =
                  //         enumState.alllistNoEnum[item]
                  //       let params = []
                  //       if (multi) {
                  //         params = body[item].true
                  //       } else {
                  //         params = body[item].false
                  //       }
                  //       return {
                  //         listNo,
                  //         listDesc,
                  //         corp,
                  //         corpDesc,
                  //         multi,
                  //         params,
                  //       }
                  //     })

                  //     formRef?.current?.setFieldsValue({
                  //       inputs: inputs,
                  //     })
                  //     if (code == '-1') {
                  //       setListNoQuery([])
                  //     } else {
                  //       setListNoQuery(body)
                  //     }
                  //   } else {
                  //     // setEnumState({
                  //     //   listNos: enumState.allListNo,
                  //     // })
                  //   }
                  // },
                  onChange: handleListNoChange,
                }}
                placeholder={translate('common-pleaseChoose')}
              />
            </Col>
            <Col span={24}>
              <ProFormList
                {...fullWidthLayout}
                name="inputs"
                label="录入信息"
                initialValue={[]}
                creatorButtonProps={false}
                itemRender={({ listDom, action }, { record }) => {
                  const { listNo, listDesc, corp, corpDesc, multi, params, extTips, corpList } =
                    record

                  return (
                    <Card
                      bordered
                      // extra={action}
                      key={listNo}
                      title={
                        <>
                          <div style={{ display: 'flex', alignItems: 'center' }}>
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center' }}>
                                <p
                                  style={{
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                    maxWidth: 400,
                                  }}
                                  title={`${listNo}(${listDesc})[${corpDesc}]`}>
                                  <span>{`${listNo}(${listDesc})`}</span>
                                </p>

                                {corpList &&
                                  corpList.length > 0 &&
                                  corpList.map((item, i) => {
                                    return (
                                      <Tag key={item.value} color={colors[item.value]}>
                                        {item.label}
                                      </Tag>
                                    )
                                  })}
                              </div>
                              {extTips && (
                                <span style={{ fontSize: 13, color: '#999', fontWeight: 400 }}>
                                  名单说明： {extTips}
                                </span>
                              )}
                            </div>
                            <span style={{ marginLeft: 'auto', fontSize: 14, color: '#777' }}>
                              添加条件：{multi ? '并且' : '或者'}
                            </span>
                          </div>
                        </>
                      }
                      style={{
                        marginBlockEnd: 8,
                      }}>
                      {listDom}
                    </Card>
                  )
                }}>
                {(f, index, action) => {
                  const rowData = action?.getCurrentRowData()
                  const { multi, params, corpList } = rowData
                  console.log(f, index, action)
                  if (multi && type == 'batch') {
                    // 并且关系，批量编辑
                    return (
                      <>
                        <Col span={24}>
                          <ProFormSelect
                            {...cardItemLayout}
                            name="corp"
                            label={'站点'}
                            rules={[{ required: true, message: translate('cantNotEmpty') }]}
                            options={corpList}
                            fieldProps={{
                              // fieldNames: { label: isEnUS ? 'nameEn' : 'nameZh', value: 'code' },
                              mode: 'multiple',
                              style: { width: '100%' },

                              // onChange: handleListNoChange,
                            }}
                            placeholder={translate('common-pleaseChoose')}
                          />
                        </Col>
                        <Col span={24}>
                          <ProFormTextArea
                            {...cardItemLayout}
                            name={['valueMap', params[0].keyType]}
                            label={params[0].desc}
                            placeholder={'多个请换行输入，并使用&&按顺序拼接'}
                            rules={[
                              // { required: true, message: translate('cantNotEmpty') },

                              () => ({
                                validator(_, value) {
                                  const typeList = params[0]?.keyType?.split('&&')
                                  const valueList = value?.split('\n').filter(Boolean) || []
                                  for (let i = 0; i < valueList.length; i++) {
                                    const valueItem = valueList[i].split('&&')

                                    const filled = valueItem.filter(
                                      (item) => item && item?.trim() != ''
                                    )
                                    if (filled.length != typeList.length) {
                                      return Promise.reject(new Error('输入格式不正确!'))
                                    }
                                    // if (valueItem[i].trim() == '') {
                                    //   return Promise.reject(new Error('输入格式不正确!'))
                                    // }
                                  }
                                  return Promise.resolve()
                                  // if (typeList.length == value?.filter(Boolean).length) {
                                  //   return Promise.resolve()
                                  // }
                                  // return Promise.reject(new Error('所有条件都需要输入!'))
                                },
                              }),
                            ]}></ProFormTextArea>
                        </Col>
                        {/* <ProFormText name="name" label="姓名" />
                        <ProFormText name="nickName" label="昵称" /> */}
                      </>
                    )
                  }
                  if (multi) {
                    // 并且关系
                    return (
                      <>
                        <Col span={12}>
                          <ProFormSelect
                            {...cardItemLayout}
                            name="corp"
                            label={'站点'}
                            rules={[{ required: true, message: translate('cantNotEmpty') }]}
                            options={corpList}
                            fieldProps={{
                              // fieldNames: { label: isEnUS ? 'nameEn' : 'nameZh', value: 'code' },
                              mode: 'multiple',
                              style: { width: '100%' },

                              // onChange: handleListNoChange,
                            }}
                            placeholder={translate('common-pleaseChoose')}
                          />
                        </Col>

                        <Col span={24}>
                          <ProForm.Item
                            {...cardItemLayout}
                            // name={params[0].keyType}
                            name={['valueMap', params[0].keyType]}
                            // label={'禁用内容'}
                            rules={[
                              () => ({
                                validator(_, value) {
                                  if (value?.filter(Boolean)?.length > 0) {
                                    const typeList = params[0]?.keyType?.split('&&')
                                    if (
                                      typeList.length ==
                                      value?.filter((item) => item && item?.trim() != '').length
                                    ) {
                                      return Promise.resolve()
                                    }
                                    return Promise.reject(new Error('所有条件都需要输入!'))
                                  }
                                  return Promise.resolve()
                                },
                              }),
                            ]}>
                            <RskMultiText record={params[0]} />
                          </ProForm.Item>
                        </Col>
                        {/* <ProFormText name="name" label="姓名" />
                        <ProFormText name="nickName" label="昵称" /> */}
                      </>
                    )
                  }

                  if (type == 'batch') {
                    // 或关系，批量编辑
                    return (
                      <>
                        <Col span={24}>
                          <ProFormSelect
                            {...cardItemLayout}
                            name="corp"
                            label={'站点'}
                            rules={[{ required: true, message: translate('cantNotEmpty') }]}
                            options={corpList}
                            fieldProps={{
                              // fieldNames: { label: isEnUS ? 'nameEn' : 'nameZh', value: 'code' },
                              mode: 'multiple',
                              style: { width: '100%' },

                              // onChange: handleListNoChange,
                            }}
                            placeholder={translate('common-pleaseChoose')}
                          />
                        </Col>
                        <Col span={24}>
                          <Row gutter={16}>
                            {params?.map(({ keyType, desc }) => {
                              return (
                                <Col span={12} key={keyType}>
                                  <ProFormTextArea
                                    {...cardItemLayout}
                                    name={['valueMap', keyType]}
                                    placeholder={'多个请换行输入'}
                                    label={desc}
                                  />
                                </Col>
                              )
                            })}
                          </Row>
                        </Col>
                      </>
                    )
                  }
                  return (
                    <>
                      <Col span={12}>
                        <ProFormSelect
                          {...cardItemLayout}
                          name="corp"
                          label={'站点'}
                          rules={[{ required: true, message: translate('cantNotEmpty') }]}
                          options={corpList}
                          fieldProps={{
                            // fieldNames: { label: isEnUS ? 'nameEn' : 'nameZh', value: 'code' },
                            mode: 'multiple',
                            style: { width: '100%' },

                            // onChange: handleListNoChange,
                          }}
                          placeholder={translate('common-pleaseChoose')}
                        />
                      </Col>

                      <Col span={24}>
                        <Row gutter={16}>
                          {params?.map(({ keyType, desc }) => {
                            return (
                              <Col span={12} key={keyType}>
                                <ProFormText
                                  {...cardItemLayout}
                                  name={['valueMap', keyType]}
                                  label={desc}
                                  placeholder={'请输入'}
                                />
                              </Col>
                            )
                          })}
                        </Row>
                      </Col>
                    </>
                  )
                }}
              </ProFormList>
            </Col>
            <Col span={8}>
              <ProFormDatePicker
                name="startValidDate"
                label={'有效开始时间'}
                fieldProps={{
                  disabledDate: (currentDate) => {
                    // 小于今天
                    return currentDate && currentDate < dayjs().startOf('day')
                  },
                }}
                placeholder={translate('common-pleaseChoose')}
              />
            </Col>
            <Col span={8}>
              <ProFormDatePicker
                name="endValidDate"
                label={'有效结束时间'}
                fieldProps={{
                  renderExtraFooter: () => [
                    <Tag
                      key="date"
                      color="blue"
                      onClick={() => {
                        formRef?.current?.setFieldsValue({
                          endValidDate: dayjs().add(1, 'days'),
                        })
                      }}>
                      一天
                    </Tag>,
                    <Tag
                      key="month"
                      color="blue"
                      onClick={() => {
                        formRef?.current?.setFieldsValue({
                          endValidDate: dayjs().add(1, 'months'),
                        })
                      }}>
                      一月
                    </Tag>,
                    <Tag
                      key="quarters"
                      color="blue"
                      onClick={() => {
                        formRef?.current?.setFieldsValue({
                          endValidDate: dayjs().add(1, 'quarters'),
                        })
                      }}>
                      一季
                    </Tag>,
                    <Tag
                      key="year"
                      color="blue"
                      onClick={() => {
                        formRef?.current?.setFieldsValue({
                          endValidDate: dayjs().add(1, 'years'),
                        })
                      }}>
                      一年
                    </Tag>,
                  ],
                }}
                placeholder={translate('common-pleaseChoose')}
              />
            </Col>
            <Col span={9}>
              <ProFormText
                name="orderId"
                label={'关联订单号'}
                placeholder={translate('common-pleaseChoose')}
              />
            </Col>
            <Col span={24}>
              <ProFormTextArea
                name="remarks"
                label={'录入描述'}
                wrapperCol={{ span: 16 }}></ProFormTextArea>
            </Col>
          </Row>
          <div className={'fmDetails_footer'}>
            <div className={'fmDetails_footer_left'}></div>
            <Space>
              {type !== 'view' && (
                <Button
                  type="primary"
                  // htmlType="submit"
                  onClick={async () => {
                    await formRef?.current?.validateFields?.()
                    Modal.confirm({
                      title: '是否确认提交?',
                      icon: <ExclamationCircleFilled />,
                      // content: 'Some descriptions',
                      onOk() {
                        formRef?.current?.submit()
                        console.log('OK')
                      },
                      onCancel() {
                        console.log('Cancel')
                      },
                    })
                  }}>
                  {translate('common-submit')}
                </Button>
              )}
              {/* <Button type="primary">暂存</Button> */}
              <Button
                onClick={() => {
                  goto(getBackToListUrl())
                }}>
                {translate('common-backToList')}
              </Button>
            </Space>
          </div>
        </ProForm>
      </Card>
    </>
  )
}