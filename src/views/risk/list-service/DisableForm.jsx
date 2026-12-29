import { useRef, useState } from 'react'
// import { applyEnable } from '@/services/feature-manage'
import { getBwHisList } from '@/services/bwList'
import ProForm, { ModalForm, ProFormSelect, ProFormTextArea } from '@ant-design/pro-form'
import { useAsyncEffect } from 'ahooks'
import { Table } from 'antd'
import RskFormValue from './RskFormValue'
// import { message } from 'antd'
const layout = {
  labelCol: {
    flex: '75px',
  },
  wrapperCol: {
    span: 18,
  },
}

const operateEnum = {
  1: '录黑',
  2: '再次录黑',
  3: '录黑回滚',
  4: '录白',
  5: '离线覆盖',
  6: '离线覆盖',
  7: '出黑',
  8: '人工删除',
  9: '录入',
  10: '删除',
}
export default function DisableForm(props) {
  const {
    open,
    setOpen,
    // reload,
    // selectedRowKeys,
    record,
    alllistNoEnum,
    handleDisableEvent,
  } = props
  const { listNo, corp, operType, id } = record
  const formRef = useRef()

  const [dataSources, setDataSources] = useState([])
  useAsyncEffect(async () => {
    if (open) {
      formRef?.current?.setFieldsValue({
        listNo: listNo,
        comment: '',
      })
      if (operType == 'log') {
        const { body, code } = await getBwHisList({
          listNo,
          corp,
          id,
        })
        if (code == 0) {
          setDataSources(body.history)
        }
      }
    }
  }, [open])

  const handleChange = (visible) => {
    if (visible) {
      formRef?.current?.resetFields()
    }
    setOpen(visible)
  }

  const columns = [
    {
      title: '操作人',
      dataIndex: 'opUserName',
      // width: 180,
    },
    {
      title: '操作类型',
      dataIndex: 'operate',
      render: (text) => {
        return operateEnum[text]
      },

      // width: 90,
    },
    {
      title: '操作时间',
      dataIndex: 'datachangeLasttime',
    },
    {
      title: '有效时间起',
      dataIndex: 'startValidDate',
    },
    {
      title: '有效时间止',
      dataIndex: 'endValidDate',
    },
    {
      title: '录入描述',
      dataIndex: 'opDetail',
      width: 120,
    },
  ]
  return (
    <ModalForm
      title={operType == 'disable' ? '禁用名单' : '名单日志'}
      formRef={formRef}
      width={operType == 'disable' ? '500px' : '1200px'}
      open={open}
      onFinish={async (val) => {
        const { keyType, listNo, value, id } = record
        const { desc } = val
        const { body, code } = await handleDisableEvent({
          id,
          desc,
          keyType,
          listNo,
          corp,
          value,
        })
      }}
      submitter={operType == 'disable' ? true : false}
      onOpenChange={handleChange}
      {...layout}
      layout="horizontal"
      labelAlign="left">
      <ProFormSelect name="listNo" label={'名单库'} valueEnum={alllistNoEnum} disabled />
      <ProForm.Item
        name="eventDescZh"
        label={operType == 'disable' ? '禁用内容' : '名单内容'}
        wrapperCol={{ span: 16 }}>
        <RskFormValue record={record} />
      </ProForm.Item>
      {operType == 'disable' && <ProFormTextArea label="录入描述" name="desc" />}
      {operType == 'log' && (
        <Table
          columns={columns}
          // pagination={{ position: [top, bottom] }}
          dataSource={dataSources}
        />
      )}
    </ModalForm>
  )
}
