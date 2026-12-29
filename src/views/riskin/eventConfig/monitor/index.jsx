import './index.ctc.css'
import './index.scss'

// function Details({ goto, query }) {
//   const { type, eventName, version, isHistory } = query

//   return <div>dfv</div>
// }
// export default Details

import { getDefInfo, getGraphData } from '@/services/monitor'
import { Card, DatePicker, Input, Select, Space } from 'antd'
import dayjs from 'dayjs'
import { chunk } from 'lodash-es'
import { useEffect, useRef, useState } from 'react'
import LineChart from './LineChart'
function disabledDate(current) {
  return current && current > dayjs().endOf('day')
}

export default function Graph({ roles, query }) {
  const [graphData, setGraphData] = useState([])
  const [date, setDate] = useState(dayjs(Date.now()).format('YYYY-MM-DD'))
  const [type, setType] = useState('basic')
  const [bypass, setByPass] = useState(query?.bypass || 'formal')
  const graphDataRef = useRef()
  const nameRef = useRef()

  const searchParams = new URL(location.href).searchParams
  const id = searchParams.get('id') || query?.id || ''
  const handleGraphData = async (bypass) => {
    const { body: basicInfo } = await getDefInfo({ id })

    const label = searchParams.get('label') || basicInfo?.name || ''
    nameRef.current = label
    const { body } = await getGraphData({
      id,
      date,
      // flowType: bypass,
    })
    const list = Array.isArray(body) ? body : []
    list.forEach((graphItem) => {
      const xData = (graphItem.data || []).map((item) => dayjs(item[0]).format('YYYY-MM-DD HH:mm:ss'))
      const yData = (graphItem.data || []).map((item) => item[1])
      graphItem?.sample?.forEach((item) => {
        item[0] = dayjs(item[0]).format('YYYY-MM-DD HH:mm:ss')
      })
      graphItem.samplObj = Object.fromEntries(graphItem?.sample || [])
      graphItem.xData = xData
      graphItem.yData = yData
      graphItem.yDataChunk = chunk(yData, 60)
    })
    graphDataRef.current = list
    setGraphData(list.filter((item) => item.dataType == 'basic' || item.dataType == type))
  }

  useEffect(() => {
    let timer
    handleGraphData(bypass)
    clearInterval(timer)
    timer = setInterval(() => {
      handleGraphData(bypass)
    }, 1000 * 60)
    return () => {
      clearInterval(timer)
    }
  }, [date, bypass])
  return (
    <>
      <Card title="监控图表">
        <div
          style={{
            display: 'flex',
          }}>
          <Space>
            <Input.Group compact>
              <Input style={{ width: '70px' }} readOnly disabled defaultValue="预测线" />
              <Select
                defaultValue="basic"
                options={[
                  {
                    label: '不显示',
                    value: 'basic',
                  },
                  { label: '十日平均', value: 'avg10' },
                  { label: '移动平均', value: 'ma' },
                ]}
                onChange={(val) => {
                  const filterData = graphDataRef.current?.filter(
                    (item) => item.dataType == 'basic' || item.dataType == val
                  )
                  console.log('clickfilterData----', filterData)
                  console.log('graphDataRef----', graphDataRef.current)
                  setGraphData(filterData)
                  setType(val)
                }}></Select>
            </Input.Group>

            <DatePicker
              allowClear={false}
              defaultValue={dayjs(Date.now())}
              disabledDate={disabledDate}
              onChange={(date, dateString) => {
                setDate(dateString)
              }}
            />
          </Space>
          <div
            style={{
              marginLeft: 'calc(50% - 400px)',
              fontSize: '20px',
            }}>
            {nameRef.current}
          </div>
        </div>

        <LineChart
          type="large"
          bypass={bypass}
          date={date}
          dataType={type}
          graphData={graphData}
          height={400}
        />
      </Card>
    </>
  )
}
