import { translate } from '@/util/shark'
import React, { useState } from 'react'

export default function RskTextTip({ text = [], ...props }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <>
      <div
        style={{
          display: 'block',
        }}>
        {text?.map((item, index) => {
          if (expanded) {
            return (
              <p
                key={index}
                style={{ marginRight: '10px' }}
                dangerouslySetInnerHTML={{ __html: item }}></p>
            )
          } else {
            if (index === 0)
              return (
                <p
                  key={index}
                  style={{ marginRight: '10px' }}
                  dangerouslySetInnerHTML={{ __html: item }}></p>
              )
          }
        })}
        {text?.length > 1 && (
          <a
            className="ant-typography-collapse"
            aria-label="收起"
            onClick={() => setExpanded(!expanded)}>
            {expanded ? translate('collapse') : translate('expand')}
          </a>
        )}
      </div>
    </>
  )
}
