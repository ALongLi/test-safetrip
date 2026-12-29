import { Tag } from 'antd'
import React from 'react'

export default function RskFormValue({ record }) {
  const splitSybol = record?.split || '|&|'
  const typeList = record?.type?.split('&&')
  const valueList = record?.value?.split(splitSybol)
  console.log('valueList', valueList, typeList)
  const result = typeList.map((type, index) => ({ key: type, value: valueList[index] }))
  return (
    <div style={{ marginTop: '8px' }}>
      {result?.map(({ key, value }) => {
        return (
          <>
            <Tag
              style={{
                marginBottom: '5px',
                maxWidth: '100%',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
              }}>
              <span>{key}</span>
              <span>{'    :      '}</span>
              <span style={{ color: 'blue' }} title={value}>
                {value}
              </span>
            </Tag>

            <br />
          </>
        )
      })}
    </div>
  )
}
