import React, { useEffect, useRef, useState } from 'react'
import { Input, Tag, Typography } from 'antd'

const RskParagraph = ({ children, rows = 2 }) => {
  const [expanded, setExpanded] = useState(false)

  return (
    <Typography.Paragraph
      ellipsis={{
        rows: 3,
        expandable: 'collapsible',
        expanded,
        onExpand: (_, info) => {
          setExpanded(!expanded)
        },
      }}>
      {/* {'Ant Design, a design language for background applications, is refined by Ant UED Team.'.repeat(
      20
    )} */}
      {children}
    </Typography.Paragraph>
  )
}

export default RskParagraph
