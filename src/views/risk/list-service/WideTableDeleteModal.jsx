import { deleteWideTable } from '@/services/bwList'
import { Button, message, Modal, Tag } from 'antd'
import { ExclamationCircleFilled } from '@ant-design/icons'
import { useState } from 'react'

const LABEL_WIDTH = 80
const rowStyle = { marginBottom: 12 }
const labelStyle = { display: 'inline-block', width: LABEL_WIDTH, color: 'rgba(0,0,0,0.65)' }

/**
 * 实时宽表删除弹窗
 * @param {boolean} open - 是否显示
 * @param {() => void} onClose - 关闭回调
 * @param {() => void} onSuccess - 删除成功回调（如刷新列表）
 * @param {Object} record - 当前行数据，需含 inputs、fields
 * @param {string} tagLibName - 标签库表名
 * @param {string} tagLibLabel - 标签库展示名（名称+描述）
 * @param {string} platform - 站点值
 * @param {string} corpLabel - 站点展示名
 * @param {Array} inputParams - 入参配置 [{ key, label }]
 * @param {Array} outputParams - 出参配置 [{ key, label }]
 */
export default function WideTableDeleteModal({
  open,
  onClose,
  onSuccess,
  record = {},
  tagLibName,
  tagLibLabel,
  platform,
  corpLabel,
  inputParams = [],
  outputParams = [],
}) {
  const [loading, setLoading] = useState(false)

  const inputs = record?.inputs || {}
  const fields = record?.fields || {}

  const handleConfirm = () => {
    Modal.confirm({
      title: '是否确认删除该条数据？',
      icon: <ExclamationCircleFilled />,
      okText: '是',
      cancelText: '否',
      onOk: async () => {
        setLoading(true)
        try {
          const res = await deleteWideTable({
            name: tagLibName,
            platform,
            inputs: [inputs],
          })
          const code = res?.code
          if (code === '0' || code === 'success') {
            message.success('删除成功')
            onSuccess?.()
            onClose?.()
          } else {
            message.error(res?.message || '删除失败')
          }
        } catch (err) {
          message.error('删除失败')
        } finally {
          setLoading(false)
        }
      },
    })
  }

  const handleClose = () => {
    if (!loading) onClose?.()
  }

  const renderContent = () => {
    const items = []
    inputParams.forEach(({ key, label }) => {
      const val = inputs[key]
      if (val !== undefined && val !== null && val !== '') {
        items.push({ label, key, value: String(val) })
      }
    })
    outputParams.forEach(({ key, label }) => {
      const val = fields[key]
      if (val !== undefined && val !== null && val !== '') {
        items.push({ label, key, value: String(val) })
      }
    })
    if (items.length === 0) return <span style={{ color: '#999' }}>—</span>
    return (
      <div style={{ display: 'inline-block' }}>
        {items.map(({ label, key, value }) => (
          <div key={key} style={{ marginBottom: 6 }}>
            <Tag>{label}：<span style={{ color: '#1890ff' }}>{value}</span></Tag>
          </div>
        ))}
      </div>
    )
  }

  return (
    <Modal
      title="删除标签库数据"
      open={open}
      onCancel={handleClose}
      destroyOnHidden
      width={560}
      footer={[
        <Button key="cancel" onClick={handleClose}>
          取消
        </Button>,
        <Button key="submit" type="primary" danger loading={loading} onClick={handleConfirm}>
          确认
        </Button>,
      ]}
    >
      <div style={{ marginTop: 8 }}>
        <div style={rowStyle}>
          <span style={labelStyle}>标签库：</span>
          <span>{tagLibLabel != null ? tagLibLabel : tagLibName}</span>
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>站点：</span>
          <span>{corpLabel != null ? corpLabel : platform}</span>
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>删除内容：</span>
          <span style={{ display: 'inline-block', verticalAlign: 'top' }}>{renderContent()}</span>
        </div>
      </div>
    </Modal>
  )
}
