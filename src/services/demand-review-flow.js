import { request, requestUpload, requestBlob } from '@/config/request'
import { BackAppEnum } from '@/config/enum'

// GET /v2/riskCampaign/detail/{jobCode} —— 需求详情
export async function getDetail(jobCode) {
  return request({
    url: `v2/riskCampaign/detail/${jobCode}`,
    method: 'GET',
    timeout: 10000,
    type: BackAppEnum.WEBPORTAL,
  })
}

// POST /v2/riskCampaign/notifyConfig —— 推进到下一步时各角色是否需要确认（返回 nextStatus 与 need* 布尔值）。
// 入参 = jobCode + CampaignV2AgentConfigRequest 的路由字段（jobType 必传；brand / foreignCardRelated /
// newPaymentChannelRelated 按需求显隐传，由调用方决定哪些传入）
// 注意：api.json 里 jobCode 不在该 schema 内，此处 jobCode 为本期约定，待后端确认
export async function getNotifyConfig(param) {
  return request({
    url: 'v2/riskCampaign/notifyConfig',
    method: 'POST',
    param,
    type: BackAppEnum.WEBPORTAL,
  })
}

// GET /v2/riskCampaign/operationLog/{jobCode} —— 操作日志
export async function getOperationLog(jobCode) {
  return request({
    url: `v2/riskCampaign/operationLog/${jobCode}`,
    method: 'GET',
    type: BackAppEnum.WEBPORTAL,
  })
}

// POST /v2/riskCampaign/state/forward —— 推进
export async function stateForward(jobCode) {
  return request({
    url: 'v2/riskCampaign/state/forward',
    method: 'POST',
    param: { jobCode },
    timeout: 30000,
    type: BackAppEnum.WEBPORTAL,
    showMsg: true,
  })
}

// POST /v2/riskCampaign/state/backward —— 回退（携带原因 comment）
export async function stateBackward(jobCode, comment) {
  return request({
    url: 'v2/riskCampaign/state/backward',
    method: 'POST',
    param: { jobCode, comment },
    timeout: 30000,
    type: BackAppEnum.WEBPORTAL,
    showMsg: true,
  })
}

// POST /v2/riskCampaign/state/terminate —— 终止（携带原因 comment）
export async function stateTerminate(jobCode, comment) {
  return request({
    url: 'v2/riskCampaign/state/terminate',
    method: 'POST',
    param: { jobCode, comment },
    timeout: 30000,
    type: BackAppEnum.WEBPORTAL,
    showMsg: true,
  })
}

// POST /v2/riskCampaign/confirm —— 角色确认
// extra 可携带 productReviewContent / strategyReviewContent（评审结论阶段补充的评审内容）
export async function confirm(jobCode, role, extra) {
  return request({
    url: 'v2/riskCampaign/confirm',
    method: 'POST',
    param: { jobCode, role, ...(extra || {}) },
    type: BackAppEnum.WEBPORTAL,
    showMsg: true,
  })
}

// POST /v2/riskCampaign/saveDraft —— 统一暂存（请求体与详情一致，不改状态、不做语义校验）
export async function saveDraft(param) {
  return request({
    url: 'v2/riskCampaign/saveDraft',
    method: 'POST',
    param,
    timeout: 30000,
    type: BackAppEnum.WEBPORTAL,
  })
}

// POST /v2/riskCampaign/review/save —— 整单保存评审内容
// showMsg 可关：失败提示由调用方（ReviewPanel 的 submitReview）统一给出，避免 request 层重复弹框
export async function saveReview(param, showMsg = true) {
  return request({
    url: 'v2/riskCampaign/review/save',
    method: 'POST',
    param,
    type: BackAppEnum.WEBPORTAL,
    showMsg,
  })
}

// POST /v2/riskCampaign/review/generateReview/{jobCode} —— Agent 生成评审内容
export async function generateReview(jobCode) {
  return request({
    url: `v2/riskCampaign/review/generateReview/${jobCode}`,
    method: 'POST',
    type: BackAppEnum.WEBPORTAL,
    showMsg: true,
  })
}

// POST /v2/riskCampaign/review/saveAndGeneratePrd —— 后端先保存评审内容再生成 PRD（单 Agent）
// showMsg 可关，理由同 saveReview
export async function saveAndGeneratePrd(param, showMsg = true) {
  return request({
    url: 'v2/riskCampaign/review/saveAndGeneratePrd',
    method: 'POST',
    param,
    timeout: 30000,
    type: BackAppEnum.WEBPORTAL,
    showMsg,
  })
}

// POST /v2/riskCampaign/review/generatePrd —— 生成 PRD（单 Agent）
export async function generatePrd(jobCode, agentCode) {
  return request({
    url: 'v2/riskCampaign/review/generatePrd',
    method: 'POST',
    param: { jobCode, agentCode },
    timeout: 30000,
    type: BackAppEnum.WEBPORTAL,
    showMsg: true,
  })
}

// GET /v2/riskCampaign/review/{jobCode} —— 查询评审内容
export async function getReview(jobCode) {
  return request({
    url: `v2/riskCampaign/review/${jobCode}`,
    method: 'GET',
    type: BackAppEnum.WEBPORTAL,
  })
}

// GET /v2/riskCampaign/testCase/{jobCode} —— 查询测试用例
export async function getTestCases(jobCode) {
  return request({
    url: `v2/riskCampaign/testCase/${jobCode}`,
    method: 'GET',
    type: BackAppEnum.WEBPORTAL,
  })
}

// POST /v2/riskCampaign/testCase/save —— 整单保存测试用例
export async function saveTestCases(param) {
  return request({
    url: 'v2/riskCampaign/testCase/save',
    method: 'POST',
    param,
    timeout: 30000,
    type: BackAppEnum.WEBPORTAL,
    showMsg: true,
  })
}

// POST /v2/riskCampaign/testCase/mark —— 批量人工标记测试用例（并保存用例收集起止时间）
// param: { jobCode, caseIds: string[], passed: boolean, collectStartTime, collectEndTime }
export async function markTestCase(param) {
  return request({
    url: 'v2/riskCampaign/testCase/mark',
    method: 'POST',
    param,
    timeout: 30000,
    type: BackAppEnum.WEBPORTAL,
    showMsg: true,
  })
}

// GET /v2/riskCampaign/verifyCase/{jobCode} —— 查询生产验证用例
export async function getVerifyCases(jobCode) {
  return request({
    url: `v2/riskCampaign/verifyCase/${jobCode}`,
    method: 'GET',
    type: BackAppEnum.WEBPORTAL,
  })
}

// POST /v2/riskCampaign/verifyCase/mark —— 批量人工标记生产验证用例
// param: { jobCode, caseIds: string[], passed: boolean, collectStartTime?, collectEndTime? }
export async function markVerifyCase(param) {
  return request({
    url: 'v2/riskCampaign/verifyCase/mark',
    method: 'POST',
    param,
    timeout: 30000,
    type: BackAppEnum.WEBPORTAL,
    showMsg: true,
  })
}

// 测试态命中测试后端（FWS），否则命中生产后端
const pickBackend = (isTestMode) =>
  isTestMode ? BackAppEnum.FWSWEBPORTAL : BackAppEnum.WEBPORTAL

// POST /v2/riskCampaign/review/publishContract —— 发布单个子契约字段（list 每次只传一个）
export async function publishContract(param, isTestMode = false) {
  return request({
    url: 'v2/riskCampaign/review/publishContract',
    method: 'POST',
    param,
    timeout: 30000,
    type: pickBackend(isTestMode),
    showMsg: true,
  })
}

// POST /v2/riskCampaign/testCase/publish —— 批量发布测试用例
export async function publishTestCase(param, isTestMode = false) {
  return request({
    url: 'v2/riskCampaign/testCase/publish',
    method: 'POST',
    param,
    timeout: 30000,
    type: pickBackend(isTestMode),
    showMsg: true,
  })
}

// POST /v2/riskCampaign/testCase/monitorCounter —— 按时间查询用例请求量/通过率
export async function getTestCaseMonitorCounter(param, isTestMode = false) {
  return request({
    url: 'v2/riskCampaign/testCase/monitorCounter',
    method: 'POST',
    param,
    timeout: 30000,
    type: pickBackend(isTestMode),
  })
}

// POST /v2/riskCampaign/testCase/monitorSample —— 按时间抽样用例命中的事件（成功/失败）
// param: { jobCode, caseMonitors: [{ monitorId, caseIds }], startTime, endTime, resultType: 'success' | 'fail' }
// 响应 body: Map<caseId, string[]>（事件 ID 列表）
export async function getTestCaseMonitorSample(param, isTestMode = false) {
  return request({
    url: 'v2/riskCampaign/testCase/monitorSample',
    method: 'POST',
    param,
    timeout: 30000,
    type: pickBackend(isTestMode),
  })
}

// POST /v2/riskCampaign/confirm/addSigner —— 评审结论阶段加签（指定他人代为确认某确认行）
// role 用于区分策略/运营确认行（REVIEWER_STRATEGY / REVIEWER_OPERATION），与 confirm 传参一致
// operatorId 为策略确认人 EID（EmpInfo.empCode），operatorName 为姓名（EmpInfo.displayName）
export async function addSigner(jobCode, role, operatorId, operatorName) {
  return request({
    url: 'v2/riskCampaign/confirm/addSigner',
    method: 'POST',
    param: { jobCode, role, operatorId, operatorName },
    type: BackAppEnum.WEBPORTAL,
    showMsg: true,
  })
}

/* ------------------------------------------------------------------ *
 * 转线下人工（线下跟进分支）
 * ------------------------------------------------------------------ *
 * 四个接口入参同为 CampaignV2OfflineRequest、返回体同为完整需求详情
 * （RespVoCampaignV2DetailResponse），职责各不相同，按下方注释区分，不要互相替代。
 */

// POST /v2/riskCampaign/offline/transfer —— 转入线下人工，状态变为「线下跟进中」
// 服务端记录转入时间与操作人。param: { jobCode, reason, otherReason,
// reasonDescription, ownerId, collaborationRoles }
export async function offlineTransfer(param) {
  return request({
    url: 'v2/riskCampaign/offline/transfer',
    method: 'POST',
    param,
    timeout: 30000,
    type: BackAppEnum.WEBPORTAL,
    showMsg: true,
  })
}

// POST /v2/riskCampaign/offline/save —— 修改线下跟进信息（原因 / 原因说明 / 跟进人 / 协作角色）
// 状态仍为「线下跟进中」，已录入的结论保留
export async function offlineSave(param) {
  return request({
    url: 'v2/riskCampaign/offline/save',
    method: 'POST',
    param,
    timeout: 30000,
    type: BackAppEnum.WEBPORTAL,
    showMsg: true,
  })
}

// POST /v2/riskCampaign/offline/conclusion/save —— 保存线下接入结论（类型 / 说明 / 附件）
// 不结束流程；注意后端口径：修改结论内容后已有协作确认会被重置，需要重新确认
// param: { jobCode, type, description, attachmentFileIds }
export async function offlineConclusionSave(param) {
  return request({
    url: 'v2/riskCampaign/offline/conclusion/save',
    method: 'POST',
    param,
    timeout: 30000,
    type: BackAppEnum.WEBPORTAL,
    showMsg: true,
  })
}

// POST /v2/riskCampaign/offline/complete —— 确认完成线下流程，状态变为「已完成（线下）」
// 由当前跟进人在「结论已保存 + 所有协作角色已确认」后调用，之后内容转为只读。param: { jobCode }
export async function offlineComplete(param) {
  return request({
    url: 'v2/riskCampaign/offline/complete',
    method: 'POST',
    param,
    timeout: 30000,
    type: BackAppEnum.WEBPORTAL,
    showMsg: true,
  })
}

// POST /files/upload —— 上传附件，body 为 FormData（字段名 file），返回 FileVO { fileId, fileName }
export async function uploadFile(formData) {
  return requestUpload({
    url: 'files/upload',
    method: 'POST',
    param: formData,
    timeout: 60000,
    type: BackAppEnum.WEBPORTAL,
  })
}

// GET /files/download/{id} —— 下载附件（直接触发浏览器下载，无返回体可用）
export async function downloadFile(fileId) {
  return requestBlob({
    url: `files/download/${fileId}`,
    method: 'GET',
    type: BackAppEnum.WEBPORTAL,
  })
}
