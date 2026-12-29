import { ExclamationCircleOutlined } from '@ant-design/icons'
import { Card, Col, Popover } from 'antd'
import DashChart from './DashChart'
// import { getFatEnv } from '@/utils/common'

export default function ChatItem({ chartOptions }) {
  const { chartName, legends, statisticalCaliber, desc } = chartOptions
  chartOptions.xAxis = chartOptions.xaxis
  return (
    <Col xl={12} xxl={8} key={chartName}>
      <Card
        title={
          <>
            <span style={{ marginRight: 8 }}>{chartName}</span>

            <Popover
              placement="right"
              content={
                <>
                  <p>指标名称: {legends.data[0]}</p>
                  <p>统计口径: {statisticalCaliber}</p>
                  {desc && <p>备注: {desc}</p>}
                </>
              }
              title="说明">
              <ExclamationCircleOutlined />
            </Popover>
          </>
        }
        bordered={false}
        size="middle">
        <DashChart chartOptions={chartOptions} height={400} />
      </Card>
    </Col>
  )
}
