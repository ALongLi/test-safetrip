import { downloadWideTableTmpl, getWideTableImportDetail, importWideTableUpload } from '@/services/bwList'
import { Button, Form, message, Modal, Select, Upload } from 'antd'
import { CheckCircleOutlined, DownloadOutlined, ExclamationCircleOutlined, UploadOutlined } from '@ant-design/icons'
import { useState } from 'react'

// 界面展示 CN、SG，实际上传值为 CTRIP、TRIP
const SITE_OPTIONS = [
  { label: 'CN-中国', value: 'CTRIP' },
  { label: 'SG-海外', value: 'TRIP' },
]

const layout = {
  labelCol: { flex: '120px' },
  wrapperCol: { span: 18 },
}

export default function BatchImportModal({ open, onClose, tagLibOptions = [], onSuccess }) {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [resultModalOpen, setResultModalOpen] = useState(false)
  const [resultModalData, setResultModalData] = useState(null)

  const tagLib = Form.useWatch('tagLib', form)
  const platform = Form.useWatch('platform', form)
  const batchFileList = Form.useWatch('batchFile', form) || []
  const canSubmit = !!tagLib && !!platform && batchFileList.length > 0

  const uploadProps = {
    onRemove: () => form.setFieldValue('batchFile', []),
    beforeUpload: (file) => {
      form.setFieldValue('batchFile', [file])
      return false
    },
    fileList: batchFileList,
    maxCount: 1,
    accept: '.xlsx,.xls,.csv',
  }

  const handleDownloadTmpl = () => {
    const name = form.getFieldValue('tagLib')
    if (!name) {
      message.warning('请先选择标签库')
      return
    }
    downloadWideTableTmpl(name)
  }

  const handleConfirm = async () => {
    try {
      await form.validateFields(['tagLib', 'platform', 'batchFile'])
    } catch {
      return
    }

    const name = form.getFieldValue('tagLib')
    const platformVal = form.getFieldValue('platform')
    const files = form.getFieldValue('batchFile') || []
    const file = files[0]?.originFileObj ?? files[0]
    if (!file || !(file instanceof File)) {
      message.warning('请重新选择文件')
      return
    }
    const formData = new FormData()
    formData.append('batchFile', file)

    setLoading(true)
    try {
      const res = await importWideTableUpload(name, platformVal, formData)
      const code = res?.code
      const body = res?.body || {}
      const totalCnt = body.totalCnt ?? 0
      const successCnt = body.successCnt ?? 0
      const failCnt = body.failCnt ?? 0
      const resultFileId = body.resultFileId

      if (code === '0' || code === 'success') {
        setResultModalData({
          title: failCnt === 0 ? '导入成功' : '导入结果',
          totalCnt,
          successCnt,
          failCnt,
          resultFileId,
        })
        setResultModalOpen(true)
      } else {
        setResultModalData({
          title: '导入失败',
          message: res?.message || '批量导入失败',
        })
        setResultModalOpen(true)
      }
    } catch (err) {
      setResultModalData({
        title: '导入失败',
        message: '批量导入失败',
      })
      setResultModalOpen(true)
    } finally {
      setLoading(false)
    }
  }

  const handleResultModalClose = () => {
    const wasSuccess = resultModalData?.title === '导入成功' || resultModalData?.title === '导入结果'
    setResultModalOpen(false)
    setResultModalData(null)
    handleClose()
    if (wasSuccess) onSuccess?.()
  }

  const handleDownloadFailDetail = () => {
    const fileId = resultModalData?.resultFileId
    if (!fileId) return
    getWideTableImportDetail(fileId)
  }

  const handleClose = () => {
    form.resetFields()
    onClose?.()
  }

  return (
    <>
    <Modal
      title="批量导入"
      open={open}
      onCancel={handleClose}
      destroyOnClose
      width={520}
      footer={[
        <Button key="cancel" onClick={handleClose}>
          取消
        </Button>,
        <Button key="submit" type="primary" loading={loading} disabled={!canSubmit} onClick={handleConfirm}>
          确认导入
        </Button>,
      ]}
    >
      <Form form={form} {...layout} style={{ marginTop: 16 }}>
        <Form.Item
          name="tagLib"
          label="标签库"
          rules={[{ required: true, message: '请选择标签库' }]}
        >
          <Select
            placeholder="请选择标签库"
            options={tagLibOptions}
            allowClear
            showSearch
            filterOption={(input, opt) =>
              (opt?.label ?? '').toLowerCase().includes((input || '').toLowerCase())
            }
          />
        </Form.Item>

        <Form.Item
          name="platform"
          label="站点"
          rules={[{ required: true, message: '请选择站点' }]}
        >
          <Select placeholder="请选择站点" options={SITE_OPTIONS} allowClear />
        </Form.Item>

        <Form.Item label="导入数据模板:" {...layout}>
          <Button type="link" onClick={handleDownloadTmpl} style={{ padding: 0 }}>
            下载
          </Button>
        </Form.Item>

        <Form.Item
          name="batchFile"
          label="文件上传"
          rules={[{ required: true, message: '请上传文件' }]}
          valuePropName="fileList"
          getValueFromEvent={(e) => (e?.fileList ? e.fileList : e)}
          {...layout}
        >
          <Upload {...uploadProps}>
            <Button icon={<UploadOutlined />}>选择文件</Button>
          </Upload>
        </Form.Item>
      </Form>
    </Modal>
    <Modal
      title={
        resultModalData?.title === '导入成功' ? (
          <span><CheckCircleOutlined style={{ color: '#52c41a', marginRight: 8 }} />{resultModalData.title}</span>
        ) : resultModalData?.title === '导入结果' ? (
          <span><ExclamationCircleOutlined style={{ color: '#faad14', marginRight: 8 }} />{resultModalData.title}</span>
        ) : (
          resultModalData?.title
        )
      }
      open={resultModalOpen}
      onCancel={handleResultModalClose}
      footer={[<Button key="ok" type="primary" onClick={handleResultModalClose}>确定</Button>]}
      width={400}
      zIndex={1100}
    >
      {resultModalData?.title === '导入失败' ? (
        <div>{resultModalData?.message}</div>
      ) : resultModalData ? (
        <div>
          <p>共处理{resultModalData.totalCnt}条；成功{resultModalData.successCnt}条，失败{resultModalData.failCnt}条。</p>
          {resultModalData.failCnt > 0 && resultModalData.resultFileId && (
            <p style={{ marginTop: 12 }}>
              <Button type="link" icon={<DownloadOutlined />} onClick={handleDownloadFailDetail} style={{ padding: 0 }}>
                下载失败明细
              </Button>
            </p>
          )}
        </div>
      ) : null}
    </Modal>
  </>
  )
}
