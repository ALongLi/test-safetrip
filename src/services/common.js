import { request } from '@/config/request'
import { isServer } from '@/util/common'
import { BackAppEnum } from '@/config/enum'

export async function getEnum(ctx) {
  return request(
    {
      url: 'safeTripJob/getEnum',
      method: 'GET',
      type: BackAppEnum.WEBPORTAL,
    },
    ctx
  )
}

export async function getQconfig(property = 'app', fileType = 'properties', ctx) {
  const hostname = isServer ? ctx.req.headers.host : location.host

  let url = `http://${hostname}/demand/qconfig?property=${property}&fileType=${fileType}`


  return request(
    {
      url,
      method: 'GET',
    },
    ctx
  )
}
