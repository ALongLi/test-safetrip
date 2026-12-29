import { translate } from '@/util/shark'
import { Divider, Typography } from 'antd'
import React, { useEffect, useState } from 'react'

export default function RskParagraphTip({ type, dataType, data = [], ...props }) {
  const [expanded, setExpanded] = useState(true)
  const [rows, setRows] = useState(2)

  const length = data?.length || 0

  // useEffect(() => {
  //   setRows(3)
  //   // setTimeout(() => {
  //   //   setExpanded(false)
  //   // }, 500)
  // }, [])

  if (length > 1) {
    return (
      <span style={{ color: 'rgba(0, 0, 0, 0.68)' }}>
        {type == 'summary' ? translate('summaryMoreInfoTip') : translate('detailMoreInfoTip')}
      </span>
    )
  }
  if (length === 0) {
    return null
  }
  if (dataType == 'contactPerson') {
    return (
      <>
        {data.map(({ name, email, iq }) => {
          if (!name && !email && !iq) return null
          if (iq) {
            return (
              <>
                {name}({email})
                <a href={iq} target="_blank" rel="noreferrer">
                  (iQ地址)
                </a>
                ;
              </>
            )
          }
          return (
            <>
              {name}({email});
            </>
          )
        })}
      </>
    )
  }
  // let str = '1stLine\n2ndLine 2ndLine 2ndLine 2ndLine 2ndLine 2ndLine\n3thLine\n4thLine\n5thLine'
  let str = data[0]
  str = str.replace(/\r\n/g, '\n')
  let strArr = str.split('\n').filter(Boolean)
  let strArrFinal = []
  for (let i = 0; i < strArr.length; i++) {
    if (i !== strArr.length) {
      strArrFinal.push(strArr[i])
      strArrFinal.push(null)
    } else {
      strArrFinal.push(strArr[i])
    }
  }

  return (
    <>
      <Typography.Paragraph
        style={{
          whiteSpace: 'pre-wrap',
        }}
        ellipsis={{
          rows,
          expandable: 'collapsible',
          expanded,
          onExpand: (_, info) => {
            setExpanded(!expanded)
          },
        }}>
        {/* {'Ant Design, a design language for background applications, is refined by Ant UED Team.'.repeat(
      20
    )} */}

        {strArrFinal.map((str, index) => {
          if (str) return <span key={str} dangerouslySetInnerHTML={{ __html: str }}></span>
          return <br key={index} />
        })}
      </Typography.Paragraph>
      {/* <Typography.Paragraph
        ellipsis={{
          rows,
          expandable: 'collapsible',
          expanded,
          onExpand: (_, info) => {
            setExpanded(!expanded)
          },
        }}>
        <span
          style={{
            whiteSpace: 'pre-wrap',
          }}
          dangerouslySetInnerHTML={{ __html: data[0].replace(/\n/g, '<br />') }}></span>
      </Typography.Paragraph> */}
    </>
  )
}
