import React, { useRef, useState } from 'react'
import { Input, Tag } from 'antd'

const TagList: React.FC<{
  value?: string[]
  onChange?: (value: string[]) => void
}> = ({ value, onChange }) => {
  const ref = useRef<Input | null>(null)
  const [newTags, setNewTags] = useState<string[]>([])
  const [inputValue, setInputValue] = useState<string>('')

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value)
  }

  const handleInputConfirm = () => {
    let tempsTags = [...(value || [])]
    if (inputValue && tempsTags.filter((tag) => tag === inputValue).length === 0) {
      tempsTags = [...tempsTags, inputValue]
    }
    onChange?.(tempsTags)
    setNewTags([])
    setInputValue('')
  }
  const handleClose = (removedTag : string) => {
    let tempsTags = [...(value || [])]
    onChange?.( tempsTags.filter((tag) => tag != removedTag ))
    setNewTags([])
    setInputValue('')
  }
  return (
    <div>
      {(value || []).concat(newTags).map((item) => (
        <>
          <div key={item} style={{ marginBottom: '10px' }}>
            <Tag closable  onClose={ () => handleClose(item)} key={item}>{item}</Tag>
          </div>
        </>
      ))}
      <Input
        ref={ref}
        type="text"
        size="small"
        style={{ width: 78 }}
        value={inputValue}
        onChange={handleInputChange}
        onBlur={handleInputConfirm}
        onPressEnter={handleInputConfirm}
      />
    </div>
  )
}

export default TagList
