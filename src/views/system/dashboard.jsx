import { useRef, useState, useEffect } from 'react'
import { dashboardExport, dashboardQuery } from '@/services/dashboard'
import { Button, Form, message, Popconfirm, Space, Modal, Upload, Table } from 'antd'
import { PlusOutlined, UploadOutlined } from '@ant-design/icons'
import ProTable from 'csr!@ant-design/pro-table'
import { getFetchUrl } from '@/config/serviceUrl'
import { BackAppEnum } from '@/config/enum'
import { getEnv } from '@/util/env'
import './dashboard.ctc.css'

function TableList() {
  const [modalForm] = Form.useForm()
  const [dataSource, setDataSource] = useState([])
  const [isModalOpen, setModalOpen] = useState()
  const env = getEnv()
  const uploadUrl = getFetchUrl(env, 'excel/dashboard/upload', BackAppEnum.WEBPORTAL)
  // const downloadUrl = getFetchUrl(env, `files/download/${file.fileId}`, BackAppEnum.WEBPORTAL)
  const props = {
    name: 'file',
    action: uploadUrl,
    headers: {
      authorization: 'authorization-text',
    },
    withCredentials: true,
    onChange(info) {
      if (info.file.status === 'done') {
        const response = info.file.response
        if (response.code == '0') {
          message.info(`文件上传成功`)
          // formRef.setFieldsValue({ file: { ...info.file, fileId: response.body.fileId } })
        } else {
          message.error(`文件上传失败:${response.message}`)
        }
      } else if (info.file.status === 'error') {
        message.error(`文件上传失败`)
      }
    },
    maxCount: 1,
  }
  const actionRef = useRef()
  const formRef = useRef()
  const initColumns = [
    {
      title: '风险类型',
      dataIndex: 'riskType',
      hideInSearch: true,
    },
    {
      title: '图表名称',
      dataIndex: 'chartName',
      hideInSearch: true,
    },
    {
      title: '图表顺序',
      dataIndex: 'chartOrder',
      hideInSearch: true,
    },
    {
      title: '指标名称',
      dataIndex: 'seriesName',
      hideInSearch: true,
    },
    {
      title: '统计指标',
      dataIndex: 'seriesData',
      hideInSearch: true,
      render: (_, value) => {
        return _.map((item) => {
          return (
            <div className="mb5" key={item.month}>
              <span className="mr20">月份:{item.month}</span>
              <span>值:{item.value.data}</span>
            </div>
          )
        })
      },
    },
    {
      title: '统计口径',
      dataIndex: 'statisticalCaliber',
      width: 200,
      hideInSearch: true,
    },
  ]

  const getdata = async () => {
    const { body, code } = await dashboardQuery()
    if (code == '0') {
      setDataSource(body)

      let data = []
      const orderData = body.sort((a, b) => a.chartOrder - b.chartOrder)
      orderData.forEach((item, index) => {
        item.series?.forEach((serItem) => {
          data.push({
            riskType: item.riskType,
            chartName: item.chartName,
            seriesName: serItem.name,
            seriesData: item.xaxis?.data?.map((x, xindex) => {
              return {
                month: x,
                value: serItem.data[xindex],
              }
            }),
            chartOrder: item.chartOrder,
            statisticalCaliber: item.statisticalCaliber,
            chartIndex: index,
          })
        })
      })
      setDataSource(data)
    }
  }
  useEffect(() => {
    getdata()
  }, [])

  const handleCancel = () => {
    setModalOpen(false)
  }
  const exportExcel = async () => {
    const result = await dashboardExport()
  }
  return (
    <div>
      <ProTable
        columns={initColumns}
        dataSource={dataSource}
        bordered
        search={false}
        // search={{
        //   defaultCollapsed: false,
        //   labelWidth: 'auto',
        //   optionRender: (searchConfig, formProps, dom) => [
        //     ...dom.reverse(),
        //   ],
        // }}
        toolBarRender={() => [
          <Space key="add">
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => {
                setModalOpen(true)
              }}>
              导入
            </Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={exportExcel}>
              下载
            </Button>
          </Space>,
        ]}></ProTable>

      <Modal title="文件上传" open={isModalOpen} onCancel={handleCancel} footer={null}>
        <div className="pt20 pb20">
          <Upload {...props}>
            <Button icon={<UploadOutlined />}>选择大盘数据</Button>
          </Upload>
        </div>
      </Modal>
    </div>
  )
}

export default TableList
