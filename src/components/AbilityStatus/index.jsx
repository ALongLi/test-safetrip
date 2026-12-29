import React from 'react'
import { Tag } from 'antd'
import './index.scss'

const historyEnum = {
  DRAFT: {
    text: '草稿(启用)',
    status: 'Success',
  },
  GRAY: {
    text: '灰度(启用)',
    status: 'Success',
  },
}
const onlineEnabledEnum = {
  true: {
    text: '生产(启用)',
    status: 'Success',
  },
  false: {
    text: '生产(禁用)',
    status: 'Error',
  },
}
export default function Index(props) {
  const { record } = props
  const { historyStatus, isEnable } = record

  const renderContent = () => {
    return (
      <div className="status-tag">
        {['DRAFT','GRAY'].includes(record?.historyStatus) && (
          <Tag color={record.historyStatus ? 'green' : 'volcano'}>
            {historyEnum[record.historyStatus]?.text}
          </Tag>
        )}
        {record?.isEnable !== null && (
          <Tag color={record.isEnable ? 'green' : 'volcano'}>
            {onlineEnabledEnum[record.isEnable]?.text}
          </Tag>
        )}
      </div>
    )
  }

  return <div>{renderContent()}</div>
}
