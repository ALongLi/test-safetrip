import React, { useEffect, useRef, useState } from 'react'
import ProTable from 'csr!@ant-design/pro-table'
import { Button, Input, message, Modal, Space, Tag, InputNumber, Upload } from 'antd'
const { confirm } = Modal
import {
  ExclamationCircleOutlined,
  PlusOutlined,
  UploadOutlined,
  ExclamationCircleFilled,
} from '@ant-design/icons'
import {
  getEventConfigList,
  deleteConfig,
  getAuthEnum,
  handleEventConfigEnable,
  handleEventConfigGray,
  handleEventConfigBack,
  effectiveReleaseRate,
  eventConfigExport,
  eventConfigImport,
  getBizLineList,
} from '@/services/eventConfig'
import { statusEnumList, tempTypeEnum, serviceEnum } from '@/config/eventConfigEnum'
import AuthWrapper from '@/components/AuthWrapper'
import AbilityStatus from '@/components/AbilityStatus'
import './index.scss'
import './index.ctc.css'

function TableList({ goto }) {
  const actionRef = useRef()
  const formRef = useRef()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [type, setType] = useState('') //modal对话框类型
  const [selectedRowKeys, setSelectedRowKeys] = useState([])
  const [currentEvent, setCurrentEvent] = useState({})
  const [checkDeleteMap, setCheckDeleteMap] = useState({}) //便于批量操作的时候校验
  const [grayPercent, setGrayPercent] = useState(0)
  const [eventEnum, setEventEnum] = useState([])
  const [bizLineEnum, setBizLineEnum] = useState({})
  const [fileList, setFileList] = useState([])
  const effectInputRef = useRef({ effectiveReleaseRate: 0, importEventName: '' })

  const props = {
    onRemove: (file) => {
      const index = fileList.indexOf(file)
      const newFileList = fileList.slice()
      newFileList.splice(index, 1)
      setFileList(newFileList)
    },
    beforeUpload: (file) => {
      setFileList([file])
      return false
    },
    fileList,
    maxCount: 1,
  }
  const initColumns = [
    {
      title: '事件名称',
      dataIndex: 'eventName',
      valueEnum: eventEnum,
      fieldProps: {
        showSearch: true,
      },
    },
    {
      title: '业务线',
      dataIndex: 'bizLine',
      valueType: 'select',
      valueEnum: bizLineEnum,
      width: 100,
      fieldProps: {
        showSearch: true,
        allowClear: true,
      },
      render: (_, { bizLine }) => bizLine || '-',
    },
    {
      title: '运行状态',
      dataIndex: 'historyStatus',
      valueEnum: statusEnumList,
      render: (_, record) => {
        return <AbilityStatus record={record} />
      },
    },
    {
      title: '接入流程',
      dataIndex: 'tempType',
      hideInSearch: true,
      valueEnum: tempTypeEnum,
    },
    {
      title: '接入服务', //本期先不加改搜索条件，下期联动
      dataIndex: 'service',
      hideInSearch: true,
      render: (_, { services }) => {
        return (
          <>
            {services ? (
              <>
                {services.map((serviceItem) => {
                  const { serviceName, serviceCode, extParams } = serviceItem
                  const serviceText = extParams
                    ? serviceEnum[serviceName].text +
                    '-' +
                    extParams?.['tenantId'] +
                    '-' +
                    serviceCode
                    : serviceEnum[serviceName].text + '-' + serviceCode
                  return (
                    <div>
                      <Tag style={{ marginBottom: '4px' }}>{serviceText}</Tag>
                    </div>
                  )
                })}
              </>
            ) : (
              <>-</>
            )}
          </>
        )
      },
    },
    {
      title: '生效比例',
      dataIndex: 'effectiveReleaseRate',
      width: 100,
      render: (_, record) => {
        return <span>{record.effectiveReleaseRate ? `${record.effectiveReleaseRate}%` : ''}</span>
      },
    },
    {
      title: '创建人',
      dataIndex: 'createUser',
      width: 100,
      render: (_, { createUserName }) => <>{createUserName}</>,
    },
    {
      title: '创建时间',
      dataIndex: 'createDate',
      width: 120,
      hideInSearch: true,
    },
    {
      title: '更新人',
      dataIndex: 'updateUser',
      width: 100,
      render: (_, { updateUserName }) => <>{updateUserName}</>,
    },
    {
      title: '更新时间',
      dataIndex: 'updateDate',
      width: 100,
      hideInSearch: true,
    },
    {
      title: '操作',
      key: 'option',
      width: 200,
      valueType: 'option',
      fixed: 'right',
      align: 'center',
      render: (_, record) => {
        const initialOption = (
          <div>
            <Space>
              <AuthWrapper auth={['FP37124']}>
                <a
                  key="look"
                  onClick={() => {
                    window.open(
                      `/riskin/eventConfig/detail?type=view&eventName=${record?.eventName}&version=${record?.version ?? 0}`
                    )
                  }}>
                  查看
                </a>
              </AuthWrapper>
              <AuthWrapper auth={['FP37124']}>
                <a
                  key="look"
                  onClick={() => {
                    window.open(
                      `/contract/accessManage/detailsView?eventName=${record.eventName}&ruleVersion=${record?.version ?? 0}&type=view`
                    )
                  }}>
                  查看接入契约
                </a>
              </AuthWrapper>
              <a key="export" onClick={() => eventConfigExport({ eventName: record.eventName })}>
                导出
              </a>
            </Space>
          </div>
        )
        const grayOption = (
          <>
            <Space>
              <AuthWrapper auth={['FP37122']}>
                <a key="look" onClick={() => showModalContent('publish', record)}>
                  发布
                </a>
              </AuthWrapper>
              <AuthWrapper auth={['FP37122']}>
                <a key="look" onClick={() => showModalContent('back', record)}>
                  回退
                </a>
              </AuthWrapper>
              <AuthWrapper auth={['FP37122']}>
                <a key="look" onClick={() => showModalContent('edit', record)}>
                  编辑灰度比例
                </a>
              </AuthWrapper>
            </Space>
          </>
        )

        return (
          <>
            {initialOption}
            {(record?.historyStatus == 'GRAY' || record?.status == 'GRAY') && grayOption}
            {record.status == 'ONLINE' && ['ONLINE', 'DRAFT'].includes(record.historyStatus) && (
              <Space>
                <AuthWrapper auth={['FP37122']}>
                  <a key="look" onClick={() => showModalContent('effect', record)}>
                    编辑生效比例
                  </a>
                </AuthWrapper>
              </Space>
            )}
            {record.displayMonitor && record.status !== 'DRAFT' && (
              <Space>
                <a
                  key="monitor"
                  className="ml10"
                  onClick={() => {
                    window.open(
                      `/riskin/eventConfig/monitor?type=view&eventName=${record?.eventName}&id=${encodeURIComponent(record?.eventName || '')}&version=${record?.version}`
                    )
                  }}>
                  查看监控
                </a>
              </Space>
            )}
          </>
        )
      },
    },
  ]

  useEffect(() => {
    // 获取事件名称枚举
    ; (async () => {
      const { code, body, message: msg } = await getAuthEnum()
      const eventNameEnum = {}
      body?.map((item) => {
        eventNameEnum[item] = { text: item }
      })
      setEventEnum(eventNameEnum)

      const { code: bizCode, body: bizBody } = await getBizLineList()
      if (bizCode == '0') {
        const next = {}
        ;(bizBody || []).forEach((name) => {
          if (name) next[name] = { text: name }
        })
        setBizLineEnum(next)
      }
    })()
  }, [])

  // 弹出对话框
  const showModalContent = (type, record) => {
    // 如果点击的是批量上线按钮，筛选是否存在非草稿状态
    if (type == 'online') {
      let selectedType = { justOnline: 0, grayAndOnline: 0 } //记录选中的是否有不同状态的 A:status=DRAFT、B：isEnable=false、C:status=DRAFT&&isEnable=true
      //A/B不能和C同时出现， AB可以同时出现=>直接上线 ，C出现=>直接上线和灰度都可
      for (const eventName of selectedRowKeys) {
        if (
          checkDeleteMap[eventName]?.historyStatus == 'GRAY' ||
          (checkDeleteMap[eventName]?.isEnable &&
            checkDeleteMap[eventName]?.historyStatus != 'DRAFT')
        ) {
          //灰度启用、和生产启用不允许点击
          message.info('所选中的事件中包含不允许上线的事件')
          return
        }
        if (
          checkDeleteMap[eventName]?.historyStatus == 'DRAFT' &&
          checkDeleteMap[eventName]?.isEnable
        ) {
          //同时有草稿启用和生产启用
          selectedType['grayAndOnline'] = 1
        } else if (
          checkDeleteMap[eventName]?.isEnable == false ||
          checkDeleteMap[eventName]?.historyStatus == 'DRAFT'
        ) {
          //生产禁用
          selectedType['justOnline'] = 1
        }
      }

      if (selectedType['justOnline'] == 1 && selectedType['grayAndOnline'] == 1) {
        message.info('存在两种情况，请分开操作')
        return
      }
      setType(selectedType['justOnline'] == 1 ? 'justOnline' : type)
    } else {
      setType(type)
    }

    setIsModalOpen(true)
    switch (type) {
      case 'publish':
        setCurrentEvent(record)
        break
      case 'back':
        setCurrentEvent(record)
        break
      case 'edit':
        setCurrentEvent(record)
        setGrayPercent(record?.releaseRate || 0)
        break
      case 'effect':
        setCurrentEvent(record)
      case 'online': //批量点击上线按钮时，默认为100
        setGrayPercent(0)
        break
    }
  }

  // 对话框确认
  const handleOk = async (sendType = type) => {
    let res
    if (sendType == 'online' && grayPercent == null) {
      message.info('灰度比例不可为空')
      return
    }
    switch (sendType) {
      case 'gray': //上线--跳过灰度,直接发布
        res = await handleEventConfigEnable({
          eventNames: selectedRowKeys,
          enable: true,
          releaseRate: 100,
        })
        break
      case 'online': //上线--确认
        res = await handleEventConfigGray({
          eventNames: selectedRowKeys,
          releaseRate: grayPercent,
        })
        break
      case 'justOnline': //仅仅上线
        res = await handleEventConfigEnable({
          eventNames: selectedRowKeys,
          enable: true,
          releaseRate: 100,
        })
        break
      case 'offline': //下线--确认
        res = await handleEventConfigEnable({
          eventNames: selectedRowKeys,
          enable: false,
          releaseRate: 0,
        })
        break
      case 'publish': //发布
        res = await handleEventConfigEnable({
          eventNames: [currentEvent?.eventName],
          enable: true,
          releaseRate: 100,
        })
        break
      case 'back': //回退
        res = await handleEventConfigBack({
          eventName: currentEvent?.eventName,
        })
        break
      case 'edit': //编辑灰度比例
        res = await handleEventConfigGray({
          eventNames: [currentEvent?.eventName],
          releaseRate: grayPercent,
        })
        break
      case 'effect':
        if (effectInputRef.current.effectiveReleaseRate == null) {
          message.error('生效比例不可为空')
          return
        }
        res = await effectiveReleaseRate({
          eventName: currentEvent?.eventName,
          effectiveReleaseRate: effectInputRef.current.effectiveReleaseRate,
        })
        break
      case 'import':
        const importEventName = effectInputRef.current.importEventName
        if (fileList.length == 0) {
          message.error('请先上传文件')
          return
        }
        if (importEventName && !/^[a-z][a-z0-9_]*$/.test(importEventName)) {
          message.error('首字母必须为英文小写，且只能包含小写字母、数字和下划线')
          return
        }
        let formData = new FormData()
        formData.append('file', fileList[0])
        res = await eventConfigImport(importEventName, formData)
        break
    }

    Modal.info({
      title: '操作提示',
      content: (
        <div>
          <span className="wsbs">{res.message.replaceAll(',', '\n\r')}</span>
        </div>
      ),
      onOk: () => {
        if (res.code == '0') {
          setSelectedRowKeys([])
          setIsModalOpen(false)
          actionRef.current.reload()
        } else if (res.code == '1') {
          setSelectedRowKeys([])
          setIsModalOpen(false)
          actionRef.current.reload()
        }
      },
    })
  }

  const renderPublishInput = () => {
    return (
      <>
        请填写需要灰度的比例：
        <InputNumber
          value={grayPercent}
          min={0}
          max={100}
          onChange={(value) => {
            setGrayPercent(value)
          }}
          formatter={(value) => `${value}%`}
        />
      </>
    )
  }

  const getModalContent = () => {
    const footer = (
      <div style={{ display: 'flex', justifyContent: 'end' }}>
        {type == 'online' && (
          <Button type="default" className="mr10" onClick={() => handleOk('gray')}>
            跳过灰度直接上线
          </Button>
        )}
        {type != 'online' && (
          <Button type="default" className="mr10" onClick={() => setIsModalOpen(false)}>
            取 消
          </Button>
        )}
        <Button type="primary" onClick={() => handleOk(type)}>
          确 认
        </Button>
      </div>
    )
    let content
    switch (type) {
      case 'online': //上线+灰度
        content = (
          <div>
            <div className="config-modal-title">是否确认发布</div>
            <div className="config-modal-content">{renderPublishInput()}</div>
          </div>
        )
        break
      case 'justOnline': //仅仅上线
        content = (
          <div>
            <div className="config-modal-title">是否确认发布</div>
            <div className="config-modal-content"></div>
          </div>
        )
        break
      case 'offline': //下线
        content = (
          <div>
            <div className="config-modal-title">是否确认下线</div>
            <div className="config-modal-content">确认后，该事件将被下线，请谨慎操作</div>
          </div>
        )
        break
      case 'publish': //发布
        content = (
          <div>
            <div className="config-modal-title">是否确认发布</div>
            <div className="config-modal-content">确认后，该版本将直接在生产生效</div>
          </div>
        )
        break
      case 'edit': //编辑
        content = (
          <div>
            <div className="config-modal-title">编辑灰度比例</div>
            <div className="config-modal-content">{renderPublishInput()}</div>
          </div>
        )
        break
      case 'effect':
        content = (
          <div>
            <div className="config-modal-title">请确认生效比例</div>
            <div className="config-modal-content df aic">
              <span>请填写生效的比例</span>：
              <InputNumber
                defaultValue={currentEvent.effectiveReleaseRate || 0}
                min={0}
                max={100}
                addonAfter={'%'}
                onChange={(val) => {
                  effectInputRef.current.effectiveReleaseRate = val
                }}
              />
            </div>
          </div>
        )
        break
      case 'back': //回退
        content = (
          <div>
            <div className="config-modal-title">是否确认取消灰度</div>
            <div className="config-modal-content">确认后，该版本将回退到草稿状态</div>
          </div>
        )
        break
      case 'import':
        content = (
          <div>
            <div className="config-modal-title">事件导入</div>
            <div className="cff0000 mb20">注:导入后将会生成同名事件草稿，若已有草稿将覆盖</div>
            <div className="mb10">
              <span>事件名称：</span>
              <Input
                style={{ width: '80%' }}
                onChange={(e) => (effectInputRef.current.importEventName = e.target.value)}
              />
            </div>
            <div>
              <span>上传文件： </span>
              <Upload {...props}>
                <Button icon={<UploadOutlined />}>请选择文件</Button>
              </Upload>
            </div>
          </div>
        )
    }
    return (
      <div>
        {content}
        {footer}
      </div>
    )
  }

  const deleteConfigByEventname = async () => {
    if (selectedRowKeys.length == 0) {
      message.info('请先选择需要删除的事件')
    } else {
      // 校验
      for (let i = 0; i < selectedRowKeys.length; i++) {
        let eventName = selectedRowKeys[i]
        if (
          checkDeleteMap[eventName]?.status != 'DRAFT' &&
          checkDeleteMap[eventName]?.historyStatus != 'DRAFT'
        ) {
          message.info('当前存在不能删除项，请检查：仅草稿状态允许删除')
          return //直接返回
        }
      }
      //删除
      const { code, message: msg } = await deleteConfig({ eventNames: selectedRowKeys })
      if (code == '0') {
        message.success(msg || '删除成功')
        setSelectedRowKeys([])
        actionRef.current.reload()
      } else {
        message.info(msg || '删除失败')
      }
    }
  }

  return (
    <>
      <ProTable
        headerTitle=""
        rowKey="eventName"
        actionRef={actionRef}
        formRef={formRef}
        columns={initColumns}
        columnsState={{
          defaultValue: {
            // 初始列状态, 隐藏
            createUser: { show: false },
            createDate: { show: false },
          },
        }}
        search={{
          defaultCollapsed: false,
          labelWidth: 120,
          optionRender: (searchConfig, formProps, dom) => [
            ...dom.reverse(),
            <AuthWrapper auth={['FP37122', 'FP37123']}>
              <Button
                key="submit"
                type="primary"
                onClick={() => {
                  goto('/riskin/eventConfig/detail?type=add')
                }}
                icon={<PlusOutlined />}>
                新建
              </Button>
            </AuthWrapper>,
          ],
        }}
        request={async (params, sorter, filter) => {
          const sorterKey = Object.keys(sorter)[0]
          const sorterVal = Object.values(sorter)[0]

          const relParams = {
            ...params,
            pageNo: params.current,
            ascendBy: sorterVal === 'ascend' ? sorterKey : '',
            descendBy: sorterVal === 'descend' ? sorterKey : '',
          }
          delete params.current
          const { body, code } = await getEventConfigList(relParams)
          const newBodyMap = {}
          body?.data.map((item) => {
            newBodyMap[item?.eventName] = {
              status: item?.status,
              historyStatus: item?.historyStatus,
              isEnable: item?.isEnable,
            }
          })
          setCheckDeleteMap(newBodyMap)

          return {
            data: body?.data || [],
            total: body?.totalCount || 0,
            success: true,
          }
        }}
        tableAlertRender={false}
        toolBarRender={() => [
          <AuthWrapper auth={['FP37122']}>
            <Button
              key="import"
              onClick={() => {
                showModalContent('import')
              }}>
              导入
            </Button>
            <Button
              key="publish"
              disabled={selectedRowKeys.length == 0 ? true : false}
              onClick={() => showModalContent('online')}>
              批量申请上线
            </Button>
            <Button
              key="offline"
              color="danger"
              variant="solid"
              disabled={selectedRowKeys.length == 0 ? true : false}
              onClick={() => showModalContent('offline')}>
              批量申请下线
            </Button>
          </AuthWrapper>,
          <AuthWrapper auth={['FP37122', 'FP37123']}>
            <Button
              key="publish"
              disabled={selectedRowKeys.length == 0 ? true : false}
              onClick={deleteConfigByEventname}>
              删除
            </Button>
          </AuthWrapper>,
        ]}
        rowSelection={{
          selectedRowKeys,
          onChange: (selectedRowKeys) => {
            setSelectedRowKeys(selectedRowKeys)
          },
        }}
        pagination={{
          pageSizeOptions: ['10', '20', '50', '100', '500', '1000'],
        }}
      />

      <Modal
        open={isModalOpen}
        closable={true}
        footer={false}
        destroyOnClose={true}
        onCancel={() => setIsModalOpen(false)}>
        {getModalContent()}
      </Modal>
    </>
  )
}

export default TableList
