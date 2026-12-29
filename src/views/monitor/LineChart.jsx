import { useEffect, useRef, useState } from 'react'
import { List, message, Modal, Table, Typography } from 'antd'
import * as echarts from 'echarts'
// import { getFatEnv } from '@/utils/common'

export default function LineChart({
  graphData,
  height,
  showTable = true,
  date,
  type = 'small',
}) {
  const ctrlDownRef = useRef(false)
  // const fatEnv = getFatEnv()
  var timeColumn = Array.from(Array(24), (item, index) => ({
    title: String(index).padStart(2, '0'),
    dataIndex: index,
    key: index,
    render: (text, record) => {
      return record?.yDataChunk?.[index]?.reduce((prev, current) => prev + current)
    },
  }))

  const chartRef = useRef()
  const chartInstanceRef = useRef()
  const dataRef = useRef()

  const columns = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      width:'150px',
      fixed: 'left',
    },
    ...timeColumn,
    {
      title: '汇总',
      dataIndex: 'total',
      key: 'total',
      render: (text, record) => {
        return record.yData?.reduce((prev, current) => prev + current)
      },
    },
  ]


  // 每当props改变的时候就会实时重新渲染
  useEffect(() => {
    if (graphData?.length > 0) {
      if (dataRef.current?.length > 0 && chartInstanceRef.current) {
        let chartInstance = chartInstanceRef.current

        if (chartInstance) {
          chartInstance.setOption({
            xAxis: {
              data: graphData[0]?.xData,
            },
            series: graphData?.map((item) => ({
              name: item.name,
              type: 'line',
              showSymbol: false,
              data: item.yData,
            })),
          })
        }
      } else {
        renderChart()
      }

      dataRef.current = graphData
    }
  }, [graphData])



  useEffect(() => {
    chartInstanceRef.current?.dispose()
    chartInstanceRef.current = null
  }, [date])
  useEffect(() => {
    chartInstanceRef.current?.dispose()
    chartInstanceRef.current = null
  }, [])
  const handleKeyDown = (event) => {
    // ctrl
    if (event.keyCode == 17) {
      ctrlDownRef.current = true
    }
  }
  const handleKeyUpp = (event) => {
    // ctrl
    if (event.keyCode == 17) {
      ctrlDownRef.current = false
    }
  }
  useEffect(() => {
    window.addEventListener('resize', handleResize)
    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('keyup', handleKeyUpp)
    return () => {
      chartInstanceRef.current && chartInstanceRef.current.dispose()
      chartInstanceRef.current = null
      window.removeEventListener('resize', handleResize)
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('keyup', handleKeyUpp)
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
      },
      legend: {
        data: graphData?.map((item) => item.name),
        // bottom: 10,
        selected: graphData?.reduce((acc, cur) => {
          acc[cur.name] = true
          return acc
        }, {}),
        type: 'scroll',
        bottom: 0,
      },
      toolbox: {
        show: type == 'large' ? true : false,
        feature: {
          dataZoom: {
            yAxisIndex: 'none',
            title: {
              zoom: '区域缩放',
              back: '区域缩放还原',
            },
          },
          restore: {
            title: '还原',
          },
        },
      },
      grid: {
        left: '3%',
        top: type == 'large' ? '40' : '10',
        right: '4%',
        bottom: '40',
        containLabel: true,
      },

      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: graphData[0]?.xData,
        axisLabel: {
          show: type == 'large' ? true : false,
          interval: 59,
          formatter: (data) => data.substring(11, 16),
        },
      },
      yAxis: {
        type: 'value',
      },
      dataZoom: [
        {
          type: 'inside',
          xAxisIndex: [0],
        },
      ],

      series: graphData?.map((item) => ({
        name: item.name,
        type: 'line',
        showSymbol: true,
        data: item.yData,
      })),
    }

    options && chartInstance.setOption(options)
    chartInstance.off('legendselectchanged')
    chartInstance.on('legendselectchanged', ({ name, selected }) => {
      console.log('legendselectchanged', name, selected, ctrlDownRef.current)
      if (ctrlDownRef.current) {
        // ctrl按下 用默认行为
        return
      }
      for (const key in selected) {
        if (Object.hasOwnProperty.call(selected, key)) {
          selected[key] = false
        }
      }
      selected[name] = true
      chartInstance.setOption({
        legend: { selected },
      })
    })
    chartInstance.off('dataZoom')
    chartInstance.on('dataZoom', ({ batch }) => {
      const { start, end } = batch[0]
      if (start == 0 && end == 100) {
        chartInstance.setOption({
          xAxis: {
            axisLabel: {
              show: type == 'large' ? true : false,
              interval: 59,
              formatter: (data) => data.substring(11, 16),
            },
          },
        })
      } else {
        chartInstance.setOption({
          xAxis: {
            axisLabel: {
              show: type == 'large' ? true : false,
              interval: 'auto',
              formatter: (data) => data.substring(11, 16),
            },
          },
        })
      }
    })
   chartInstance.off('restore')
    chartInstance.on('restore', ({ batch }) => {
      chartInstance.dispatchAction({
        type: 'takeGlobalCursor',
        key: 'dataZoomSelect',
        dataZoomSelectActive: true,
      })
    })
    chartInstance.dispatchAction({
      type: 'takeGlobalCursor',
      key: 'dataZoomSelect',
      dataZoomSelectActive: true,
    })
  }
  const handleResize = () => {
    chartInstanceRef.current && chartInstanceRef.current?.resize()
  }
  return (
    <>
      <div ref={chartRef} className="chart" style={{ width: '100%', height: height }}></div>
      {showTable && (
        <Table
          dataSource={graphData}
          pagination={false}
          scroll={{ x: 1500 }}
          size="small"
          columns={columns}></Table>
      )}
    </>
  )
}
