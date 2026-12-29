import { getGraphData } from '@/services/demand-detail'
import { Card, DatePicker, Input, Select, Space, Button, Segmented } from 'antd'
import { chunk } from 'lodash-es'
import dayjs from 'dayjs'
import { useEffect, useRef, useState } from 'react'
import LineChart from './LineChart'
import './graph.ctc.css'
function disabledDate(current) {
  return current && current > dayjs()
}

export default function Graph(props) {
  const [graphData, setGraphData] = useState([])
  const [date, setDate] = useState(dayjs().format('YYYY-MM-DD'))
  const graphDataRef = useRef()
  const nameRef = useRef()
  const searchParams = new URL(location.href).searchParams
  const id = searchParams.get('id') || ''
  const jobCode = searchParams.get('jobCode') || ''
  const handleGraphData = async () => {
    const { body, code } = await getGraphData({
      date,
      jobCode,
    })
    if (code == '0') {
      nameRef.current = body.name
      const fitdata= body.data?.filter((item)=>{
        return item.code!='_total'  //类型为总量的筛掉，不显示
      })|| []
      fitdata?.forEach((graphItem) => {
        const xData = graphItem.data.map((item) => dayjs(item[0]).format('YYYY-MM-DD HH:mm:ss'))
        const yData = graphItem.data.map((item) => item[1])
        graphItem.xData = xData
        graphItem.yData = yData
        graphItem.yDataChunk = chunk(yData, 60)
      })
      setGraphData(fitdata)
    }


  }

  useEffect(() => {
    let timer
    handleGraphData()
    clearInterval(timer)
    timer = setInterval(() => {
      handleGraphData()
    }, 1000 * 60*10)
    return () => {
      clearInterval(timer)
    }
  }, [date])
  return (
    <>
      <Card
        title="业务监控图表">
        <div
          style={{
            display: 'flex',
          }}>
          <Space>

            <DatePicker
              allowClear={false}
              defaultValue={dayjs()}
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
          date={date}
          graphData={graphData}
          height={400}
        />
      </Card>
    </>
  )
}
