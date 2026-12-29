import {
  HomeOutlined,
  UnorderedListOutlined,
  FieldTimeOutlined,
  TeamOutlined,
  SearchOutlined,
  SnippetsOutlined,
  FileTextOutlined,
  UploadOutlined,
  InteractionOutlined,
  LineChartOutlined,
  DotChartOutlined,
  DeploymentUnitOutlined,
  ApartmentOutlined,
  KeyOutlined,
} from '@ant-design/icons'

const menuMap = {
  interventionQuery: {
    sharkKey: 'lossInvestigation',
    routes: [
      {
        path: '/risk/auto-query',
        sharkKey: 'selfQuery',
        icon: <SearchOutlined />,
        role: ['FP28402'],
      },
      {
        path: '/risk/config',
        sharkKey: 'assistanceOperation',
        icon: <UnorderedListOutlined />,
        role: ['FP28538'],
      },
      {
        path: '/risk/config/detail',
        sharkKey: 'assistanceOperation',
        icon: <UnorderedListOutlined />,
        role: ['FP28539'],
        isShow: false,
      },
      {
        path: '/risk/list-service',
        title: '名单服务',
        // sharkKey: 'selfQuery',
        icon: <SnippetsOutlined />,
        role: ['FP29936'],
      },
      {
        path: '/risk/list-service/detail',
        title: '名单服务录入',
        // sharkKey: 'selfQuery',
        icon: <SearchOutlined />,
        isShow: false,
        role: ['FP29936'],
      },
      {
        path: '/risk/list-service/tag',
        title: '名单服务-标签库',
        icon: <SnippetsOutlined />,
        isShow: false,
        role: ['FP29936'],
      },
      {
        path: '/risk/list-service/tag-entry',
        title: '实时宽表数据录入',
        icon: <SnippetsOutlined />,
        isShow: false,
        role: ['FP29936'],
      },
      {
        path: '/risk/list-service/tag-log',
        title: '标签库日志',
        icon: <SnippetsOutlined />,
        isShow: false,
        role: ['FP29936'],
      },
      {
        path: '/risk/graph-analysis',
        title: '图分析服务',
        role: ['FP53340'],
        sharkKey: 'menu-graphAnalysis',
        icon: <ApartmentOutlined />,
      },
    ],
  },
  demand: {
    title: '需求创建台',
    routes: [
      {
        path: '/my',
        title: '需求列表',
        icon: <UnorderedListOutlined />,
      },
      {
        path: '/detail',
        title: '需求创建',
        icon: <UnorderedListOutlined />,
        isShow: false,
      },
      {
        path: '/detailsView',
        title: '需求详情',
        icon: <UnorderedListOutlined />,
        isShow: false,
      },
      {
        path: '/review',
        title: '审批详情',
        icon: <TeamOutlined />,
        role: ['FP28580'],
        isShow: false,
      },
      {
        path: '/announcement',
        title: '系统公告',
        icon: <TeamOutlined />,
        isShow: false,
      },
      {
        path: '/monitor/graph',
        title: '业务监控图表',
        icon: <TeamOutlined />,
        isShow: false,
      },
      {
        path: '/riskin/bizMonitor',
        title: '业务监控',
        icon: <LineChartOutlined />,
      },
      {
        path: '/riskin/bizMonitor/detail',
        title: '业务监控详情',
        icon: <LineChartOutlined />,
        isShow: false,
      },
      {
        path: '/intro',
        title: '统一风控接入',
        icon: <InteractionOutlined />,
      },
      {
        path: '/awareness',
        title: '营销活动感知',
        role: ['FP36039'],
        icon: <UnorderedListOutlined />,
      },
      {
        path: '/awareDetail',
        title: '营销活动感知详情',
        role: ['FP36039'],
        icon: <UnorderedListOutlined />,
        isShow: false,
      },
      {
        path: '/riskin/eventConfig/detail',
        title: '事件配置详情',
        // role: ['FP36039'],
        icon: <UnorderedListOutlined />,
        isShow: false,
      },
      {
        path: '/demand-create-v2',
        title: '新建需求(V2)',
        icon: <UnorderedListOutlined />,
        isShow: false,
      },
      {
        path: '/demand-review',
        title: '需求状态流转',
        sharkKey: 'menu-demandReview',
        icon: <TeamOutlined />,
        isShow: false,
      },
    ],
  },
  decisonEngine: {
    title: '决策引擎平台',
    routes: [
      {
        path: '/decisonEngine/intro',
        title: '决策引擎平台介绍',
        icon: <UnorderedListOutlined />,
      },
    ],
  },
  intelligencePerception: {
    title: '风险情报感知',
    routes: [
      {
        path: '/intelligencePerception/intelligenceManage',
        title: '风险情报管理',
        icon: <UnorderedListOutlined />,
        role: ['FP31224'],
      },
      {
        path: '/intelligencePerception/detail',
        title: '风险情报管理详情',
        icon: <UnorderedListOutlined />,
        isShow: false,
        role: ['FP31224'],
      },
    ],
  },
  riskProfileLabel: {
    title: '风险画像标签',
    routes: [
      {
        path: '/riskProfileLabel/intro',
        title: '风险画像标签',
        icon: <UnorderedListOutlined />,
      },
    ],
  },
  dashboard: {
    title: '风险数据大盘',
    routes: [
      {
        path: '/dashboard/common',
        title: '通用风险',
        role: ['FP34844'],
        icon: <LineChartOutlined />,
      },
      {
        path: '/dashboard/business',
        title: '业务风险',
        role: ['FP34844'],
        icon: <DotChartOutlined />,
      },
    ],
  },
  system: {
    title: '系统管理',
    routes: [
      {
        path: '/system/dict',
        title: '字典管理',
        role: ['FP29129'],
        icon: <UnorderedListOutlined />,
      },
      {
        path: '/system/log',
        title: '操作日志',
        role: ['FP29966'],
        icon: <FileTextOutlined />,
      },
      {
        path: '/system/dashboard',
        title: '大盘数据上传',
        role: ['FP34806'],
        icon: <UploadOutlined />,
      },
      {
        path: '/system/intelligenceConfig',
        title: '情报分配配置',
        role: ['FP37541'],
        icon: <DeploymentUnitOutlined />,
      },
      {
        path: '/system/tokenConfig',
        title: 'Token 配置',
        role: ['FP28580'],
        icon: <KeyOutlined />,
      },
    ],
  },
}
export default menuMap
