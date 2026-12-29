import React, { useEffect, useState } from 'react'
import { Tabs, Typography, Tag } from 'antd'
import ReactJson from 'csr!react-json-view'
import RuleDetail from '../components/RuleDetail'
import LogDetails from '../components/LogDetails'
import { queryEventDetail } from '@/services/eventQuery'
const { Paragraph } = Typography

function Details({ query }) {
    const { eventId } = query;
    const [eventDetail, setEventDetail] = useState(null);
    const [eventTags, setEventTags] = useState(null)
    const [tabKey, setTabKey] = useState('1')
    const [result, setResult] = useState(null)
    const [resultsGroupByScene, setResultsGroupByScene] = useState(null)

    useEffect(() => {
        const fetchEventDetail = async () => {
            try {
                const params = { requestId: eventId };
                const response = await queryEventDetail(params);
                setEventDetail({ ...JSON.parse(response.body.event) });
                setEventTags(response.body.tags);
                setResult(
                    {
                        riskLevel: response?.body?.riskLevel || null,
                        riskMessage: response?.body?.riskMessage || null,
                        riskLabel: response?.body?.riskLabel || null,
                        riskResult: response?.body?.riskResult || null,
                        result: response?.body?.result || null,
                    }
                )
                setResultsGroupByScene(response?.body?.resultsGroupByScene || null)
            } catch (error) {
                console.error('Failed to fetch event detail:', error);
            }
        };
        fetchEventDetail();
    }, [eventId]);

    // 创建过滤后的数据副本（排除 detailMap 和 nodeResults）
    const filteredEventDetail = eventDetail
        ? Object.fromEntries(
            Object.entries(eventDetail).filter(
                ([key]) => !['detailMap', 'nodeResults', 'riskResult', 'riskLevel', 'riskLabel', 'resultsGroupByScene', 'riskMessage'].includes(key)
            )
        )
        : null;

    const items = [
        {
            label: '接入请求',
            key: '1',
            children: (
                <>
                    <div className="df mt10">
                        <Paragraph
                            className="mr10 fs14 fwb"
                            style={{ color: '#0909e1', fontSize: '14px', fontWeight: 'bold' }}
                            copyable={{ text: JSON.stringify(eventDetail) }}
                        >
                            复制报文
                        </Paragraph>
                    </div>
                    {filteredEventDetail && (
                        <ReactJson
                            src={filteredEventDetail}
                            style={{ wordBreak: 'break-all' }}
                        />
                    )}
                </>
            ),
        },
        {
            label: '决策结果',
            key: '2',
            children: <RuleDetail dataSource={eventDetail} riskResult={result} resultsGroupByScene={resultsGroupByScene} />,
        },
        {
            label: '日志详情',
            key: '3',
            children: tabKey === '3' && <LogDetails dataSource={eventDetail} />,
        },
    ];

    return (
        <>
            <div style={{ fontWeight: "800", fontSize: "16px", marginBottom: "20px" }}>
                事件查询详情
                <span style={{ marginLeft: '5px' }}>
                    {eventTags?.map((item, i) => {
                        if (item.desc == undefined) {
                            return null
                        }
                        return (
                            <Tag key={i} color={item.colorCode}>
                                {item.desc}
                            </Tag>
                        )
                    })}
                </span>


            </div>
            <div>
                <Tabs
                    activeKey={tabKey}
                    onChange={setTabKey}
                    items={items}
                />
            </div>
        </>
    );
}

export default Details;
