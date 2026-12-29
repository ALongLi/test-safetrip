import {
  debounce,
  getEnumList,
  getEnumMap,
  getPermissionRoutes,
  getSSOKey,
  isServer,
  generateUUID,
  convertEnumListToMap
} from './common'
import { getEnv } from './env'
import { getStroage, setStroage } from './localstroage'

import { getCookie } from '@ctrip/nfes-util'

let env = getEnv()
const isEnUS = getCookie(env != 'pro' ? 'fat_safetrip_language' : 'pro_safetrip_language') === 'en-US'

export {
  debounce,
  getEnumList,
  getEnumMap,
  getEnv,
  getPermissionRoutes,
  getSSOKey,
  getStroage,
  isEnUS,
  isServer,
  setStroage,
  generateUUID,
  convertEnumListToMap
}
