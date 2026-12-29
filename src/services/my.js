import { request, requestBlob } from '@/config/request'
import {BackAppEnum} from '@/config/enum'

export async function safeQueryAll(param) {
    return request({
      url: 'safeTripJob/queryAll',
      method: 'POST',
      param,
      type:BackAppEnum.WEBPORTAL
    })
  }
  export async function safeQuery(param) {
    return request({
      url: 'safeTripJob/query',
      method: 'POST',
      param,
      type:BackAppEnum.WEBPORTAL
    })
  }


