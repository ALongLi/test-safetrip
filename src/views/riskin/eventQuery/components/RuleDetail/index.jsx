import React, { useState, useEffect, useRef } from 'react'
import ProDescriptions from '@ant-design/pro-descriptions'
import { Card, Space, Table, Tag } from 'antd'
import './index.scss'
import FlowChart from '@/components/FlowChart'
import { FLOW_TYPE } from '@/components/FlowChart/config/flows'
import { NODE_TYPE } from '@/components/FlowChart/config/nodes'
import FlowDescView from '@/views/riskin/eventConfig/flowDescView'
import { getDetail } from '@/services/eventConfig'
import { tempTypeToFlowType } from '@/config/eventConfigEnum'

export default function Ruledetail(props) {
  const { dataSource, riskResult,resultsGroupByScene } = props
  const [baseData, setBaseData] = useState({ columns: [], data: {} })
  const flowChartRef = useRef(null)

  useEffect(() => {
    const fetchDetail = async () => {
      const baseColumns = [
        { title: '事件名称', dataIndex: 'sceneCode' },
        { title: 'requestId', dataIndex: 'requestId' },
        { title: '接入方式', dataIndex: 'intent' },
        {
          title: '时间戳',
          dataIndex: 'timeList',
          render: (val) => (
            <div>
              <span>request：{val[0]}</span>，<span>receive：{val[1]}</span>，
              <span>response：{val[2]}</span>
            </div>
          ),
        },
      ]

      const data = {
        sceneCode: dataSource?.sceneCode || '-',
        requestId: dataSource?.eventId || '-',
        intent: `${dataSource?.ext?.region || '-'}/${dataSource?.reqAppId || '-'}/${dataSource?.ext?.channel || '-'
          }`,
        timeList: [
          dataSource?.requestTime || '-',
          dataSource?.requestReceiveTime || '-',
          dataSource?.responseTime || '-',
        ],
      }
      setBaseData({ columns: baseColumns, data })
      if (dataSource?.configVersion) {

        const {
          code: detailCode,
          body: detailBody,
          message: detailMsg,
        } = await getDetail({ eventName: dataSource?.sceneCode, version: dataSource?.configVersion })
        // 在fetchDetail函数内添加基于edges的映射表构建逻辑
        const graphJson = detailBody?.flowConfig?.graphJson;
        const graphData = graphJson ? JSON.parse(graphJson) : {};

        // 从flowConfig的edges构建节点名称到ID的映射
        const nodeNameToIdMap = {};
        const edgeMap = {};

        // 第一步：收集所有edges中的节点关系
        if (detailBody?.flowConfig?.edges) {
          detailBody.flowConfig.edges.forEach(edge => {
            // 记录源节点映射
            if (!nodeNameToIdMap[edge.source]) {
              nodeNameToIdMap[edge.source] = [];
            }
            nodeNameToIdMap[edge.source].push(edge.id);

            // 记录目标节点映射
            if (!nodeNameToIdMap[edge.target]) {
              nodeNameToIdMap[edge.target] = [];
            }
            nodeNameToIdMap[edge.target].push(edge.id);

            // 存储边信息用于后续查找
            edgeMap[edge.id] = edge;
          });
        }

        // 第二步：在graphData中查找节点ID
        const finalNodeMap = {};
        if (graphData.edges) {
          graphData.edges.forEach(graphEdge => {
            const edgeId = graphEdge.id;
            const edgeInfo = edgeMap[edgeId];

            if (edgeInfo) {
              // 源节点映射
              if (edgeInfo.source && graphEdge.source?.cell) {
                finalNodeMap[edgeInfo.source] = graphEdge.source.cell;
              }

              // 目标节点映射
              if (edgeInfo.target && graphEdge.target?.cell) {
                finalNodeMap[edgeInfo.target] = graphEdge.target.cell;
              }
            }
          });
        }

        // 特殊处理开始节点
        if (graphData.nodes) {
          graphData.nodes.forEach(node => {
            if (node.data?.nodeData?.type === "START") {
              finalNodeMap["start"] = node.id;
            }
          });
        }

        console.log("节点映射表:", finalNodeMap);
        const flow = new FlowChart({
          containerId: 'flow-strategy',
          type: tempTypeToFlowType[detailBody?.tempType] || FLOW_TYPE.SERVICE_PARALLEL,
          graphData:
            (detailBody?.flowConfig?.graphJson && JSON.parse(detailBody?.flowConfig?.graphJson)) || {}, //mockData

          maxServiceNodesNum: detailBody?.services?.length || 1,
          onNodeClick: (nodeId, data, event) => {
          },
          onNodeDbClick: (nodeId, data, event) => {
          },
          onNodeEdit: (nodeId, data) => {
          },
          disableClickEvents: true,
          renderNodeContent: (nodeId, data) => {
            let content
            if (NODE_TYPE.SERVICE == data.nodeData.type) {
              content = data.busiData.desc || '服务';
            } else if (NODE_TYPE.ROUTE == data.nodeData.type) {
              content = data.busiData.desc || '路由';
            } else if (NODE_TYPE.ROUTE_DEFAULT == data.nodeData.type) {
              content = data.busiData.desc || 'default';
            }
            // 添加 asyncResult 标签逻辑
            return (
              <div >
                {content}
                {data?.busiData?.asyncResult === 'false' && (
                  <Tag
                    color="blue"
                    style={{
                      marginLeft: 8,

                      fontSize: 12,
                      verticalAlign: 'middle'
                    }}>
                    异步
                  </Tag>
                )}
              </div>
            );
          },
        })
        flowChartRef.current = flow;

        // 高亮执行路径的节点
        if (dataSource?.nodeResults) {
          // 收集需要高亮的节点ID
          // 使用finalNodeMap收集需要高亮的节点ID
          const highlightNodeIds = [];
          Object.keys(dataSource.nodeResults).forEach(key => {
            const nodeId = finalNodeMap[key];
            if (nodeId) {
              highlightNodeIds.push(nodeId);
            } else {
              console.warn(`未找到对应节点: ${key}`, finalNodeMap);
            }
          });

          // 收集需要高亮的边ID
          const highlightEdgeIds = [];
          Object.keys(dataSource.nodeResults).forEach(key => {
            const nodeId = finalNodeMap[key];
            if (nodeId && nodeNameToIdMap[key]) {
              nodeNameToIdMap[key].forEach(edgeId => {
                highlightEdgeIds.push(edgeId);
              });
            }
          });

          setTimeout(() => {
            if (flowChartRef.current) {
              // 高亮节点
              if (highlightNodeIds.length) {
                flowChartRef.current.highlightNodesAndEdges(highlightNodeIds, {
                  borderColor: '#ffa940'
                });
              }
            }
          }, 300);
        }
      }
    }

    fetchDetail()
  }, [dataSource])

  const detailMapForTable = dataSource?.detailMap
    ? Object.entries(dataSource.detailMap).reduce((acc, [key, value]) => {
      // 同时保留content和async字段
      acc[key] = {
        content: value?.content !== undefined ? JSON.stringify(value.content, null, 2) : JSON.stringify(value, null, 2),
        async: value?.async // 直接保留原始async值
      };
      return acc;
    }, {})
    : {};

  // 构建表格数据
  const downstreamTableData = Object.entries(detailMapForTable).map(([risk, value]) => ({
    risk,
    riskContent: value.content,  // 字符串化的content
    async: value.async          // 原始async值
  }));

  return (
    <>
      {/* 现有的卡片组件保持不变 */}
      <Card title="请求信息" style={{ border: 'none' }}>
        <ProDescriptions
          column={1}
          dataSource={baseData.data}
          columns={baseData.columns}
          labelStyle={{ justifyContent: 'flex-end', width: 200 }}
        />
      </Card>

      <Card title="决策信息" style={{ border: 'none', marginTop: '20px' }}>
        <ProDescriptions
          column={1}
          labelStyle={{ width: '120px', justifyContent: 'flex-end' }}
          dataSource={{ risklevel: dataSource?.riskLevel }}
          columns={[
            {
              title: '决策分',
              dataIndex: 'risklevel',
              ellipsis: true,
            },
          ]}
        />
      </Card>

      <Card title="决策结果明细" style={{ border: 'none', marginTop: '20px' }}>
        <ProDescriptions
          column={1}
          labelStyle={{ width: '180px', fontWeight: '600', justifyContent: 'flex-end', marginTop: '10px' }}
          dataSource={{
            // 组合四个字段为新对象
            riskResult: JSON.stringify(riskResult, null, 2),
            resultsGroupByScene:JSON.stringify(resultsGroupByScene, null, 2)
          }}
          columns={[
            {
              title: '执行结果',
              dataIndex: 'riskResult',
              valueType: 'jsonCode',
            },
            {
              title: '执行结果(场景)',
              dataIndex: 'resultsGroupByScene',
              valueType: 'jsonCode',
            },
            {
              title: '执行结果（下游服务）',
              render: () => (
                <Table
                  showHeader={false}
                  columns={[
                    {
                      title: '风险域',
                      dataIndex: 'risk',
                      width: '30%',
                      render: (text, record) => {


                        return (
                          <span style={{ fontWeight: 600 }}>
                            {text}
                            {record.async && <Tag
                              color="blue"
                              style={{
                                marginLeft: 8,
                                fontSize: 12,
                                verticalAlign: 'middle'
                              }}
                            >
                              异步
                            </Tag>}
                          </span>
                        )
                      },
                    },
                    {
                      title: '执行结果',
                      dataIndex: 'riskContent',
                      render: (text) => (
                        <ProDescriptions column={1} bordered={false} className="showWithoutLabel">
                          <ProDescriptions.Item valueType="jsonCode">{text}</ProDescriptions.Item>
                        </ProDescriptions>
                      ),
                    },
                  ]}
                  dataSource={downstreamTableData}
                  pagination={false}
                  rowKey="risk"
                />
              ),
            },
          ]}
        />
      </Card>

      {!!dataSource?.configVersion && <Card title="稽核路径" extra={<FlowDescView />}>
        <div
          style={{
            width: '100%',
            height: '500px',
            flex: 1,
            display: 'flex',
            border: '1px solid #eaeaea',
          }}
        >
          <div id="flow-strategy" style={{ flex: 1 }}></div>
        </div>
      </Card>
      }
    </>
  )
}