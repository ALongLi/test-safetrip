import { request, requestBlob } from '@/config/request'
import { BackAppEnum } from '@/config/enum'

export async function save(param) {
  return request({
    url: 'campaign/save',
    method: 'POST',
    param,
    type: BackAppEnum.WEBPORTAL,
  })
}

export async function submit(param) {
  return request({
    url: 'campaign/submit',
    method: 'POST',
    param,
    type: BackAppEnum.WEBPORTAL
  })
}
export async function addInformation(param) {
  return request({
    url: 'campaign/addInformation',
    method: 'POST',
    param,
    type: BackAppEnum.WEBPORTAL,
  })
}
export async function getDetail(id) {
  return request({
    url: `campaign/detail/${id}`,
    method: 'GET',
    type: BackAppEnum.WEBPORTAL,
    showMsg:true
  })
}
export async function logQuery(id) {
  return request({
    url: `log/query/${id}`,
    method: 'GET',
    type: BackAppEnum.WEBPORTAL,
    showMsg:true
  })
}

//需求评审通过
export async function pass(id) {
  return request({
    url: `campaign/pass/${id}`,
    method: 'GET',
    type: BackAppEnum.WEBPORTAL,
  })
}
//通用的状态变更接口
export async function statusChange(id,type) {
  return request({
    url: `campaign/${type}/${id}`,
    method: 'GET',
    type: BackAppEnum.WEBPORTAL,
  })
}
//终止需求
export async function discard(id) {
  return request({
    url: `campaign/discard/${id}`,
    method: 'GET',
    type: BackAppEnum.WEBPORTAL,
  })
}
//上线需求
export async function online(id) {
  return request({
    url: `campaign/online/${id}`,
    method: 'GET',
    type: BackAppEnum.WEBPORTAL,
  })
}
//回退需求至草稿状态
export async function revert(param) {
  return request({
    url: `campaign/revert`,
    method: 'POST',
    type: BackAppEnum.WEBPORTAL,
    param
  })
}

//评审需求
export async function review(param) {
  return request({
    url: `campaign/review`,
    method: 'POST',
    param,
    type: BackAppEnum.WEBPORTAL,
    showMsg:true
  })
}

export async function getCoins(id){
  return request({
    url: `coins/${id}`,
    method: 'GET',
    type: BackAppEnum.WEBPORTAL,
    showMsg:true
  })
}
export async function copy(param){
  return request({
    url: `campaign/copy`,
    method: 'POST',
    type: BackAppEnum.WEBPORTAL,
    param,
    showMsg:true
  })
}
export async function copyAndSubmit(param){
  return request({
    url: `campaign/copyAndSubmit`,
    method: 'POST',
    type: BackAppEnum.WEBPORTAL,
    param,
    showMsg:true
  })
}
export async function logStatus(jobCode){
  return request({
    url: `log/status/${jobCode}`,
    method: 'GET',
    type: BackAppEnum.WEBPORTAL,
    showMsg:true
  })
}
//开发指引
export async function getDevNotes(jobCode){
  return request({
    url: `campaign/getDevNotes/${jobCode}`,
    method: 'GET',
    type: BackAppEnum.WEBPORTAL,
  })
}
//测试指引
export async function getTestNotes(){
  return request({
    url: `campaign/getTestNotes`,
    method: 'GET',
    type: BackAppEnum.WEBPORTAL,
  })
}
//请求参数
export async function requestParam(jobCode){
  return request({
    url: `campaign/rskRequestParam/${jobCode}`,
    method: 'GET',
    type: BackAppEnum.WEBPORTAL,
  })
}
//测试case
export async function testCaseJobcode(jobCode){
  return request({
    url: `campaign/testCase/${jobCode}`,
    method: 'GET',
    type: BackAppEnum.WEBPORTAL,
  })
}
//测试case
export async function testCase(param){
  return request({
    url: `campaign/testCase`,
    method: 'POST',
    type: BackAppEnum.WEBPORTAL,
    param
  })
}
//
//契约字段
export async function contractInfo(invokeId){
  return request({
    url: `campaign/contractInfo/${invokeId}`,
    method: 'GET',
    type: BackAppEnum.WEBPORTAL,
  })
}

//获取图数据
export function getGraphData(param) {
  return request({
    url: `campaign/monitor`,
    method: 'POST',
    type: BackAppEnum.WEBPORTAL,
    param,
  })
}
export function  batchSave(param){
  return request({
    url: `campaign/rskRequestParam/batchSave`,
    method: 'POST',
    type: BackAppEnum.WEBPORTAL,
    param,
  })
}
export function zooCampaign(id){
  return request({
    url: `zooCampaign/${id}`,
    method: 'GET',
    type: BackAppEnum.WEBPORTAL,
  })
}

export async function createDraft(id){
  return request({
    url: `riskCampaign/createDraft?id=${id}`,
    method: 'GET',
    type: BackAppEnum.WEBPORTAL,
  })
}