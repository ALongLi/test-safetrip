import { dashboardQuery } from '@/services/dashboard'
import { useAsyncEffect } from 'ahooks'
import { Row } from 'antd'
import { useState } from 'react'
import ChatItem from './ChatItem'
import './index.ctc.css'
function Index() {
  const [graphData, setGraphData] = useState([])
  useAsyncEffect(async () => {
    const { body, code } = await dashboardQuery()
    setGraphData(
      body
        .sort((a, b) => a.chartOrder - b.chartOrder)
        .filter((item) => item.riskType === '通用风险')
    )
  }, [])
  return (
    <div>
      <Row gutter={[16, 16]}>
        {graphData.length > 0 &&
          graphData.map((chartOptions) => {
            const { chartName } = chartOptions
            return <ChatItem key={chartName} chartOptions={chartOptions} />
          })}
      </Row>
    </div>
  )
}
export default Index
