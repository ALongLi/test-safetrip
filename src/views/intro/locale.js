import { translate } from '@/util/shark'

/**
 * 平台介绍页（intro / decisonEngine / riskProfileLabel 共用）多语言 TransKey 与中文兜底文案
 * 文案以 Shark 平台为准，Shark 取不到时回落到这里的中文
 * TransKey 命名规则：intro.<语义分类>.<语义名>
 * 分类：title(页面标题) / summary(顶部简介) / productIntro(产品介绍) / section(区块标题)
 *      action(按钮) / doc(文档名) / metric(技术指标) / riskLabel(风险标签) / feedback(问题反馈)
 */
export const DEFAULT_TEXT = {
  // 页面标题
  'intro.title.intro': '统一风控接入',
  'intro.title.decisonEngine': '决策引擎平台',
  'intro.title.riskProfileLabel': '风险画像标签',

  // 顶部简介
  'intro.summary.intro':
    '金融风控团队致力于给业务提供标准的风控解决方案，通过评估业务接入风控所涉及的风险范围，由金融风控对接到集团的各个风险域，如金融团队的营销反作弊、信安团队的账号风控、BU的业务风控等。经由金融风控团队统一收口，将多个风险域的决策整合后输出，业务只需一次对接统一风控接口，避免重复对接带来的风控接入成本。',
  'intro.summary.decisonEngine':
    '决策引擎平台具备多租户能力，我们支持BU以租户的形式接入，自主维护业务的风控策略。平台提供了策略的可视化配置界面，配置操作简单，便于风控策略的长期维护。同时风控决策引擎平台的毫秒级的实时计算能力，将有效协助业务进行实时风险对抗，以降低资损、助力业务发展。',
  'intro.summary.riskProfileLabel':
    '风险委员会整合了公司各风险域的风控数据，集成为风险画像标签，刻画多维度的风险特征，供有风控诉求的BU调用和查询，旨在打破BU间的数据壁垒，提升公司整体的风控效果。',

  // 产品介绍
  'intro.productIntro.intro':
    '携程金融的风险管理部为风控接入业务方提供了Safetrip网关——统一风控接入方法。通过统一的入参和出参配置，该网关集成并转发了多个业务单元（BU）的风控接口，将风控决策整合后输出。其适用于以下场景：金融风控团队通过评估业务接入风控所涉及的风险范围，由金融风控对接到集团的各个风险域，如金融团队的营销反作弊、信安团队的账号风控、BU的业务风控等。经由金融风控团队统一收口，将多个风险域的决策整合后输出，业务只需一次对接统一风控接口，避免重复对接带来的风控接入成本。',
  'intro.productIntro.decisonEngine':
    '决策引擎平台具备多租户能力，我们支持BU以租户的形式接入，自主维护业务的风控策略。根据上游的请求数据，系统通过对数据源进行加工和计算，并实现毫秒级的实时风控结果返回。通过将属性管理、特征加工、决策流配置、事件查询、业务监控、发布管理、名单管理等功能可视化、平台化，能够兼容丰富的业务需求，便于风控策略的长期维护。并随着业务数据量的增长，得利于系统自动化和智能化程度，使得风控计算效率最大化。',
  'intro.productIntro.riskProfileLabel':
    '风险委员会整合了公司各风险域的风控数据，集成为风险画像标签，刻画多维度的风险特征，供有风控诉求的BU调用和查询，旨在打破BU间的数据壁垒，提升公司整体的风控效果。已沉淀的风险标签，包括信安欺诈、金融欺诈、金融众包、金融黄牛、酒店代理、机票代理、门票黄牛、商旅欺诈、商旅搬单等风险类型。功能上支持接口实时调用和离线数据查询，各BU可自行选择合适的方式接入。',

  // 区块标题
  'intro.section.productIntroduction': '产品介绍',
  'intro.section.relatedDocs': '相关文档',
  'intro.section.techMetrics': '主要技术指标',
  'intro.section.productExample': '产品示例',
  'intro.section.commonRiskLabels': '常用风险标签',
  'intro.section.feedback': '问题反馈',

  // 按钮
  'intro.action.apiDoc': '接口文档',
  'intro.action.enterEnginePlatform': '进入引擎平台',
  'intro.action.enterRiskProfileLabel': '进入风险画像标签',
  'intro.action.consult': '咨询',

  // 文档名
  'intro.doc.api': '接口文档',
  'intro.doc.riskAccessApi': '接入风控-接口文档',
  'intro.doc.riskProfileLabelApi': '风险画像标签-接口文档',

  // 主要技术指标（决策引擎平台）
  'intro.metric.throughput':
    '1、日二十亿级别的交易风险处理能力，单笔事件处理平均耗时12ms左右，P95线60ms，P99.9线400ms',
  'intro.metric.disasterRecovery': '2、系统核心链路支持DR灾备和自动扩缩容',
  'intro.metric.monitor': '3、7*24H系统性能指标和核心业务指标监控、报警以及规则的自动熔断',
  'intro.metric.realtimeModel': '4、支持实时模型在线计算输出',

  // 常用风险标签（风险画像标签）
  'intro.riskLabel.informationFraud': '信安欺诈',
  'intro.riskLabel.informationFraudDevice': '信安欺诈黑名单设备号',
  'intro.riskLabel.informationFraudMobile': '信安欺诈黑名单手机号数据',
  'intro.riskLabel.informationFraudUser': '信安欺诈黑名单用户标签',
  'intro.riskLabel.informationFraudEmail': '信安欺诈黑名单邮箱数据',
  'intro.riskLabel.financialFraud': '金融欺诈',
  'intro.riskLabel.financialFraudComplaint': '金融欺诈风险投诉用户',
  'intro.riskLabel.financialFraudUser': '金融欺诈风险用户标签',
  'intro.riskLabel.financialCrowdsource': '金融众包',
  'intro.riskLabel.financialCrowdsourceUser': '金融风险众包用户',
  'intro.riskLabel.financialCrowdsourceOrder': '金融刷单众包用户标签',
  'intro.riskLabel.financialScalper': '金融黄牛',
  'intro.riskLabel.financialScalperAccount': '金融门票黄牛账号标签',
  'intro.riskLabel.hotelAgency': '酒店代理',
  'intro.riskLabel.hotelAgencyMerged': '酒店代理融合版本',
  'intro.riskLabel.fakeHotel': '虚假酒店',
  'intro.riskLabel.fakeHotelLabel': '金融虚假酒店标签',
  'intro.riskLabel.airTicketAgency': '机票代理',
  'intro.riskLabel.airTicketAgencyLabel': '机票代理',
  'intro.riskLabel.ticketAgency': '门票代理',
  'intro.riskLabel.ticketAgencyLabel': '门票代理',
  'intro.riskLabel.businessTravelFraud': '商旅欺诈',
  'intro.riskLabel.businessTravelFraudDevice': '商旅欺诈设备号',
  'intro.riskLabel.businessTravelFraudMobile': '商旅欺诈手机号',
  'intro.riskLabel.businessTravelFraudUser': '商旅欺诈用户标签',
  'intro.riskLabel.businessTravelFraudEmail': '商旅欺诈风险邮箱标签',
  'intro.riskLabel.businessTravelTransOrder': '商旅搬单',
  'intro.riskLabel.businessTravelTransOrderDevice': '商旅搬单使用的设备数据',
  'intro.riskLabel.businessTravelTransOrderMobile': '商旅搬单使用的手机',
  'intro.riskLabel.businessTravelTransOrderUser': '商旅搬单用户标签',
  'intro.riskLabel.businessTravelTransOrderEmail': '商旅搬单使用的邮箱数据',

  // 问题反馈
  'intro.feedback.content':
    '邮件组：若您有任何疑问或建议，欢迎随时发邮件至 cicfkcp@trip.com 给我们进行反馈',
}

/**
 * @description 取 Shark 文案，Shark 未配置（或未拉到）时回落中文兜底
 * @param {string} key TransKey
 * @param {array} args 占位符 {0} {1} 的替换值
 * @returns {string}
 */
export function t(key, args = []) {
  const text = translate(key) || DEFAULT_TEXT[key] || ''
  if (args.length > 0) {
    return text.replace(/\{(\d+)\}/g, (match, index) =>
      typeof args[index] != 'undefined' ? args[index] : match
    )
  }
  return text
}
