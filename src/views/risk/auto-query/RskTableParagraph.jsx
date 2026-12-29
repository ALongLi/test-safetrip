import { useState } from 'react'

const RskTableParagraph = ({ handleTip }) => {
  const [expanded, setExpanded] = useState(false)
  const formatHandleTip = handleTip?.filter(Boolean) || []
  return formatHandleTip.map((item, index) => {
    if (formatHandleTip.length > 1 && index === 0) {
      return (
        <>
          <div dangerouslySetInnerHTML={{ __html: item }} key={index}></div>查看更多
        </>
      )
    }
    return <div dangerouslySetInnerHTML={{ __html: item }} key={index}></div>
  })
}

export default RskTableParagraph
