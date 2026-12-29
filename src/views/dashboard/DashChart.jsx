import { useEffect, useRef } from 'react'

import * as echarts from 'echarts'
// import { getFatEnv } from '@/utils/common'

export default function DashChart({ chartOptions, height, type = 'small' }) {
  const { unit = '%' } = chartOptions
  const chartRef = useRef()
  const chartInstanceRef = useRef()
  const dataRef = useRef()

  useEffect(() => {
    if (chartOptions) {
      renderChart()
      dataRef.current = chartOptions
    }
  }, [chartOptions])

  useEffect(() => {
    window.addEventListener('resize', handleResize)

    return () => {
      chartInstanceRef.current && chartInstanceRef.current.dispose()
      chartInstanceRef.current = null
      window.removeEventListener('resize', handleResize)
    }
  }, [])
  const renderChart = () => {
    //echart初始化容器
    let chartInstance = chartInstanceRef.current
    if (!chartInstance) {
      chartInstance = chartInstanceRef.current = echarts.init(chartRef.current)
    }
    // chartInstance.clear()
    //配置项(数据都来自于props)
    let options = {
      tooltip: {
        trigger: 'axis',
        formatter: function (params) {
          // params 是一个数组，数组中包含每个系列的数据信息
          let result = ''
          params.forEach(function (item) {
            // item 是每一个系列的数据
            const name = item.name // 系列名称
            const dataIndex = item.dataIndex // 系列索引
            const seriesName = item.seriesName // 系列名称
            const value = item.value // 数据值
            const marker = item.marker // 标志图形
            result += `${name}<br/>`
            result += `${marker}${seriesName}: ${value}<br/>`

            const desc = chartOptions.series[0].data[dataIndex].desc
            if (desc) {
              result += `${marker}备注: ${desc}<br/>`
            }
          })
          return result
        },
      },

      //   toolbox: {
      //     show: type == 'large' ? true : false,
      //     feature: {
      //       dataZoom: {
      //         yAxisIndex: 'none',
      //         title: {
      //           zoom: '区域缩放',
      //           back: '区域缩放还原',
      //         },
      //       },
      //       restore: {
      //         title: '还原',
      //       },
      //     },
      //   },
      grid: {
        left: '3%',
        top: '35',
        // right: '4%',
        bottom: '40',
        containLabel: true,
      },

      ...chartOptions,
      legend: {
        // itemHeight: '10',
      },
      xAxis: {
        ...chartOptions.xAxis,
        type: 'category',
        // boundaryGap: chartOptions.series[0].type == 'bar' ? true : false,
        axisTick: {
          show: false,
        },
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          formatter: function (value) {
            if (unit == '%') return value + '%'
            if (unit == '万') return value / 10000 + '万'
            return value
          },
        },
      },
      series: [
        {
          ...chartOptions.series[0],
          data: chartOptions.series[0].data.map((item) => item.data),
          markLine: {
            symbol: ['none', 'none'],
            data: [
              {
                name: '参考线',
                yAxis: chartOptions.series[1].data[0].data,
              },
            ],
          },
        },
      ],
    }

    options && chartInstance.setOption(options)
  }
  const handleResize = () => {
    chartInstanceRef.current && chartInstanceRef.current?.resize()
  }
  return (
    <>
      <div ref={chartRef} className="chart" style={{ width: '100%', height: height }}></div>
    </>
  )
}
