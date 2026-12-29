// 日志详情

import React, { useState, useEffect } from 'react'
import LogDetail from './detailCon/index'
import { queryTraceLog } from '@/services/eventQuery'
// import  LogDetail from './detailCon/index'
import { Spin } from 'antd'; //
export default function Index({ dataSource }) {
  const [logDetailDom, setLogDetailDom] = useState() // 日志dom结构
  const [leftTreeData, setLeftTreeData] = useState([]) //左侧树 数据
  const [expandKey, setExpandKey] = useState([]);
  const [loading, setLoading] = useState(true); // 页面loading状态
  const requestReceiveTime = dataSource?.requestReceiveTime || {};// 当前事件的接收时间
  const searchParams = new URL(location.href).searchParams
  const eventId = searchParams.get('eventId') || ''
  useEffect(() => {
    const fetchEventLog = async () => {
      // setLoading(true);
      try {
        const { body: log } = await queryTraceLog({
          eventId: eventId,
          eventReceiveTime: requestReceiveTime,
          tenantId: 'finance',
        });
        setLogDetailDom(log)
        setLoading(false);
      } catch (error) {
        console.error('请求失败:', error);
        setLoading(false);
      }
    };
    fetchEventLog();
  }, [])

  return (
    <div>
      {loading ? (
        <Spin tip="Loading...">
          {'日志数据加载中，请稍等...'}
        </Spin>
      ) : (
        <LogDetail
          dataSource={dataSource}
          logDetail={logDetailDom}
        />
      )}
    </div>
  )
}
