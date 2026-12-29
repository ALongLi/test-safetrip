import { getUserInfo, getUserImg } from '@/util/member'
import { getEnum } from '@/services/common'
import { convertEnumListToMap } from '@/util/common'
import { getQconfig } from '@/services/common'
import { getRegion, regionEnum } from '@/util/env'
// import { getEnv } from '@/util'
// const isServer = typeof window === 'undefined'
export default async function fetchInitializeStore(ctx = {}) {
  let userInfo = {}
  let enumList = {}, enumMap = {}
  let payRoutingOverseasAgent = ''
  try {
    const userdata = await getUserInfo(ctx)
    if (getRegion(ctx?.req) === regionEnum.SHA) {
      const valueEnumData = await getEnum(ctx)
      if (valueEnumData.code == '0') {
        enumList = valueEnumData.body
        enumMap = convertEnumListToMap(enumList)
      }
    }

    if (userdata.code == '0') {
      userInfo = userdata.body
      userInfo.userImg = getUserImg(userInfo.employeeNo)
    }
    const result = await getQconfig('home')
    payRoutingOverseasAgent = result?.PAY_ROUTING_OVERSEAS_AGENT || ''
    const data = JSON.parse(result.reviewUser)
    let review = {}
    for (let ln in data) {
      data[ln].forEach((item) => {
        if (!review[item.value]) {
          review[item.value] = item.label
        }
      })
    }
    return {
      userInfo,
      enumList,
      enumMap,
      payRoutingOverseasAgent,
      reviewUser: {
        list: data,
        map: review
      }
    }
  } catch (error) {
    console.log('fetchInitializeStore------', error)
    return {
      userInfo,
      enumList,
      payRoutingOverseasAgent,
      reviewUser: {
        list: {},
        map: {}
      }
    }
  }
}
