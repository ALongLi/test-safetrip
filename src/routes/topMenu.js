import {
  HomeOutlined,
  UnorderedListOutlined,
  FieldTimeOutlined,
  TeamOutlined,
  SearchOutlined,
  SnippetsOutlined,
  FileTextOutlined,
  InteractionOutlined,
  SettingOutlined,
  LineChartOutlined,
  DotChartOutlined,
  UploadOutlined,
  InfoCircleOutlined,
  DeploymentUnitOutlined,
  ApartmentOutlined,
  KeyOutlined,
} from '@ant-design/icons'
import { getEnv } from '@/util/env'

// 8848 风控平台：测试环境跳 fat，生产环境跳生产
const url8848 = getEnv() === 'pro'
  ? 'https://8848.risk.ctripcorp.com/'
  : 'https://8848.risk.fat78.qa.nt.ctripcorp.com/'

const items = [
  {
    label: '风险数据大盘	',
    sharkKey: 'menu-DataPanel',
    key: 'dashboard',
    children: [
      {
        label: '通用风险',
        sharkKey: 'menu-generalRisk',
        key: 'dash-common',
        path: '/dashboard/common',
        icon: <LineChartOutlined />,
      },
      {
        label: '业务风险',
        sharkKey: 'menu-businessRisk',
        key: 'dash-business',
        path: '/dashboard/business',
        icon: <DotChartOutlined />,
      },
    ],
  },
  {
    label: '风险挽损排查',
    key: 'damageSurvey',
    sharkKey: 'lossInvestigation',
    children: [
      {
        path: '/risk/auto-query',
        sharkKey: 'selfQuery',
        key: 'auto-query',
        icon: <SearchOutlined />,
      },
      {
        path: '/risk/config',
        sharkKey: 'assistanceOperation',
        key: 'risk-config',
        icon: <UnorderedListOutlined />,
      },
      {
        path: '/risk/ua-config',
        sharkKey: 'menu-unifiedAccessInterveneConfig',
        key: 'risk-ua-config',
        icon: <InteractionOutlined />,
      },
      {
        path: '/risk/list-service',
        label: '名单服务',
        sharkKey: 'menu-listService',
        key: 'list-service',
        // sharkKey: 'selfQuery',
        icon: <SnippetsOutlined />,
      },
      {
        path: '/risk/graph-analysis',
        label: '图分析服务',
        sharkKey: 'menu-graphAnalysis',
        key: 'graph-analysis',
        icon: <ApartmentOutlined />,
      },
    ],
  },
  {
    label: '风险评估接入',
    sharkKey: 'menu-assessAccess',
    key: 'access',
    children: [
      {
        label: '需求列表',
        sharkKey: 'menu-requireList',
        path: '/my',
        key: 'my',
        icon: <UnorderedListOutlined />,
      },
      {
        label: '营销活动感知',
        sharkKey: 'menu-riskCampaign',
        path: '/awareness',
        key: 'awareness',
        icon: <InfoCircleOutlined />,
      },
      {
        label: '统一风控接入',
        sharkKey: 'menu-unifControlAccess',
        key: 'riskin',
        icon: <InteractionOutlined />,
        children: [
          {
            label: '统一风控接入介绍',
            path: '/intro',
            key: 'intro',
          },
          {
            label: '服务契约管理',
            path: '/contract/contractService',
            key: 'contractService',
          },
          {
            label: '事件配置',
            path: '/riskin/eventConfig',
            key: 'eventConfig',
          },
          {
            label: '事件查询',
            path: '/riskin/eventQuery',
            key: 'eventQuery',
          },
          {
            label: '事件分发策略配置',
            path: '/riskin/eventDispatch',
            key: 'eventDispatch',
          },
          {
            label: '业务监控',
            path: '/riskin/bizMonitor',
            key: 'bizMonitor',
          },
        ],
      },
    ],
  },
  {
    label: '风险情报感知',
    sharkKey: 'menu-perception',
    key: 'information',
    path: '/intelligencePerception/intelligenceManage',
  },
  {
    label: '风险画像标签',
    sharkKey: 'menu-profileLabel',
    key: 'portrayal',
    path: '/riskProfileLabel/intro',
  },
  {
    label: '决策引擎平台',
    sharkKey: 'menu-enginePlatform',
    key: 'engine',
    children: [
      {
        label: '决策引擎介绍',
        sharkKey: 'menu-engineIntro',
        key: 'engine-info',
        path: '/decisonEngine/intro',
        icon: <UnorderedListOutlined />,
      },
      {
        label: '契约查看',
        sharkKey: 'menu-nseContract',
        key: 'nse-contract',
        path: '/contract/nse-contract',
        icon: <SnippetsOutlined />,
      },
      {
        label: '事件契约查看',
        sharkKey: 'menu-eventContract',
        key: 'riskin-event-all',
        path: '/riskin/eventConfig/all',
        icon: <ApartmentOutlined />,
      },
    ],
  },
  {
    label: '系统管理',
    sharkKey: 'menu-systemManage',
    key: 'system',
    children: [
      {
        label: '字典管理',
        sharkKey: 'menu-diction',
        key: 'dict',
        path: '/system/dict',
        icon: <UnorderedListOutlined />,
      },
      {
        label: '操作日志',
        sharkKey: 'menu-optLog',
        key: 'log',
        icon: <FileTextOutlined />,
        path: '/system/log',
      },
      {
        label: '大盘数据上传',
        sharkKey: 'menu-dataUpload',
        path: '/system/dashboard',
        icon: <UploadOutlined />,
      },
      {
        label: '情报分配配置',
        key: "intelligence-config",
        path: '/system/intelligenceConfig',
        icon: <DeploymentUnitOutlined />,
      },
      {
        label: 'Token 配置',
        key: 'tokenConfig',
        path: '/system/tokenConfig',
        icon: <KeyOutlined />,
      },
      {
        label: '8848门户导航',
        key: '8848',
        path: url8848,
        icon: <ApartmentOutlined />,
      },
    ],
  },
]

export default items
