import { request, requestBlob } from '@/config/request'
import {BackAppEnum} from '@/config/enum'
export async function riskCampaignQuery(param) {
    return request({
      url: 'riskCampaign/query',
      method: 'POST',
      param,
      type:BackAppEnum.WEBPORTAL
    })
 }

 export async function distributeCampaign(param) {
  return request({
    url: 'riskCampaign/distrubute',
    method: 'POST',
    param,
    type:BackAppEnum.WEBPORTAL
  })
}
export async function cancelRiskCampaign (param) {
  return request({
    url: 'riskCampaign/cancel',
    method: 'POST',
    param,
    type:BackAppEnum.WEBPORTAL
  })
}

export async function getCampaignDetail(id) {
  return request({
    url: `riskCampaign/detail?id=${id}`,
    method: 'GET',
    type: BackAppEnum.WEBPORTAL,
    showMsg:true
  })
}
export async function riskCampaignSave(param) {
  return request({
    url: 'riskCampaign/edit',
    method: 'POST',
    param,
    type: BackAppEnum.WEBPORTAL,
  })
}