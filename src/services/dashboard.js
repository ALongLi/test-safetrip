import { request, requestBlob } from '@/config/request'
import { BackAppEnum } from '@/config/enum'

export async function dashboardExport() {
    return requestBlob({
      url: 'excel/dashboard/export',
      method: 'GET',
      type: BackAppEnum.WEBPORTAL,
    })
  }

  export async function dashboardQuery() {
    return request({
      url: 'dashboard/query',
      method: 'GET',
      type: BackAppEnum.WEBPORTAL,
    })
  }