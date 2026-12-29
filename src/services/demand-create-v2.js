import { request } from '@/config/request'
import { BackAppEnum } from '@/config/enum'

// POST /v2/riskCampaign/save —— 保存草稿
export async function save(param) {
  return request({
    url: 'v2/riskCampaign/save',
    method: 'POST',
    param,
    type: BackAppEnum.WEBPORTAL,
    showMsg: true,
  })
}

// POST /v2/riskCampaign/saveAndSubmit —— 保存并提交
export async function saveAndSubmit(param) {
  return request({
    url: 'v2/riskCampaign/saveAndSubmit',
    method: 'POST',
    param,
    type: BackAppEnum.WEBPORTAL,
    showMsg: true,
  })
}

// POST /v2/riskCampaign/submit/{jobCode} —— 提交
export async function submit(jobCode) {
  return request({
    url: `v2/riskCampaign/submit/${jobCode}`,
    method: 'POST',
    type: BackAppEnum.WEBPORTAL,
    showMsg: true,
  })
}

// POST /v2/riskCampaign/agentConfig —— 判定该需求是否配置了解决方案 Agent / 测试用例 Agent
// 入参为路由所需的需求字段：jobType 必传，brand / foreignCardRelated / newPaymentChannelRelated 按显隐传
export async function getAgentConfig(param) {
  return request({
    url: 'v2/riskCampaign/agentConfig',
    method: 'POST',
    param,
    type: BackAppEnum.WEBPORTAL,
  })
}

// POST /v2/riskCampaign/parsePrdFields —— 解析 PRD 字段
export async function parsePrdFields(param) {
  return request({
    url: 'v2/riskCampaign/parsePrdFields',
    method: 'POST',
    param,
    type: BackAppEnum.WEBPORTAL,
  })
}

// POST /v2/riskCampaign/agent/saveAndRetry —— 暂存需求详情并重试单个 Agent（用户手动触发）
export async function agentSaveAndRetry(param) {
  return request({
    url: 'v2/riskCampaign/agent/saveAndRetry',
    method: 'POST',
    param,
    type: BackAppEnum.WEBPORTAL,
    showMsg: true,
  })
}

// GET /v2/riskCampaign/detail/{jobCode} —— 获取需求详情（用于草稿回填）
export async function getDetail(jobCode) {
  return request({
    url: `v2/riskCampaign/detail/${jobCode}`,
    method: 'GET',
    type: BackAppEnum.WEBPORTAL,
    showMsg: true,
  })
}

// GET /auth/query-emp-info?account=xxx —— 抄送人下拉搜索（NSE 后端）
export async function queryEmpInfo(account) {
  return request({
    url: 'auth/query-emp-info',
    method: 'GET',
    param: { account },
    type: BackAppEnum.NSECONFIG,
  })
}

// GET /v2/riskCampaign/huaguo3/draftPreview —— 花果山感知转 v2 需求单草稿预览（不落库）
export async function draftPreview(marketId) {
  return request({
    url: 'v2/riskCampaign/huaguo3/draftPreview',
    method: 'GET',
    param: { marketId },
    type: BackAppEnum.WEBPORTAL,
    showMsg: true,
  })
}
