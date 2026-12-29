import { getEnv } from './env'
//roles权限，role:router.js中配制的角色
function includes(roles = [], role) {
  const filter = roles.filter((item) => role.includes(item.code))
  if (filter.length > 0) {
    return true
  }
  return false
  //return role.every((val) => roles.includes(val.code))
}
export const isServer = typeof window === 'undefined'
export const isSmallScreen=isServer==true?false:window.screen.availWidth<=1440?true:false
export function getSSOKey(req = {}) {
  const env = getEnv(req)
  let ssoKey = 'rsk-sso-token'
  if (env != 'pro') {
    ssoKey = 'rsk-sso-token-test'
  }
  return ssoKey
}
/**
 *
 * @param {*} routes 菜单映射路由
 * @param {*} roles 权限
 * @returns 生成权限路由
 */

export const getPermissionRoutes = (routes, roles) => {
  const permissionroutesArr = (routes, roles) => {
    let arr = []
    routes.forEach((item) => {
      if ((item.role && includes(roles, item.role)) || !item.role) {
        if (item.childrens && item.childrens.length > 0) {
          item.childrens = permissionroutesArr(item.childrens, roles)
        }
        arr.push(item)
      }
    })
    return arr
  }
  const permissionroutes = permissionroutesArr(routes, roles).filter(
    (item) => (item.childrens && item.childrens.length > 0) || !item.childrens
  )
  return permissionroutes
}
/**
 * enumMap 后端返回枚举值
 */
export const getEnumMap = (enumMap = []) => {
  let newEnumMap = {}
  enumMap.forEach((item) => {
    newEnumMap[item.key] = {
      text: item.value,
    }
  })
  return newEnumMap
}
/**
 * enumMap 后端返回枚举值
 */
export const getEnumList = (enumMap = []) => {
  let newEnumList = []
  enumMap.forEach((item) => {
    newEnumList.push({
      value: item.key,
      label: item.value,
    })
  })
  return newEnumList
}
export const convertEnumListToMap = (enumData) => {
  let enumMap = {}
  for (let key in enumData) {
    let map = {}
    enumData[key].forEach((item) => {
      map[item.value] = item.label
    })
    enumMap[key] = map
  }
  return enumMap
}
export const convertListToMap = (keyName, valueName, list = []) => {
  let map = {}
  list.forEach((item) => {
    const key = item[keyName]
    const val = item[valueName]
    map[key] = val
  })
  return map
}

/**
 * 防抖函数，返回函数连续调用时，空闲时间必须大于或等于 wait，func 才会执行
 *
 * @param  {function} func        回调函数
 * @param  {number}   wait        表示时间窗口的间隔
 * @param  {boolean}  immediate   设置为ture时，是否立即调用函数
 * @return {function}             返回客户调用函数
 */
export const debounce = (func, wait = 50, immediate = true) => {
  let timer, context, args

  // 延迟执行函数
  const later = () =>
    setTimeout(() => {
      // 延迟函数执行完毕，清空缓存的定时器序号
      timer = null
      // 延迟执行的情况下，函数会在延迟函数中执行
      // 使用到之前缓存的参数和上下文
      if (!immediate) {
        func.apply(context, args)
        context = args = null
      }
    }, wait)

  // 这里返回的函数是每次实际调用的函数
  return function (...params) {
    // 如果没有创建延迟执行函数（later），就创建一个
    if (!timer) {
      timer = later()
      // 如果是立即执行，调用函数
      // 否则缓存参数和调用上下文
      if (immediate) {
        func.apply(this, params)
      } else {
        context = this
        args = params
      }
      // 如果已有延迟执行函数（later），调用的时候清除原来的并重新设定一个
      // 这样做延迟函数会重新计时
    } else {
      clearTimeout(timer)
      timer = later()
    }
  }
}

export function formatThousStr(num){
  let strNum = num.toString();
  let res = '';
  while (strNum.length > 3) {
      //选取后三位，在前面添加','并拼接
      res = ',' + strNum.slice(-3) + res;
      //除后三位以外全部选取，对原字符串重新赋值来改变长度
      strNum = strNum.slice(0,strNum.length-3);
  };
  res = strNum + res;
  return res;
}

// 校验括号是否匹配
export function bracketsIsMatch(str) {
  if (!str) {
    return true
  }
  let n = 0

  for (let i = 0, len = str.length; i < len; i++) {
    let s = str.charAt(i)
    if (s === ')') {
      if (n === 0) {
        return false
      }
      n--
    } else if (s === '(') {
      n++
    }
  }
  return n === 0
}

//生成uuid
export function generateUUID() {
  var d = new Date().getTime()
  if (window.performance && typeof window.performance.now === 'function') {
    d += performance.now() //use high-precision timer if available
  }
  var uuid = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    var r = (d + Math.random() * 16) % 16 | 0
    d = Math.floor(d / 16)
    return (c == 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
  return uuid
}
// 校验字符串是否由小写字母、数字、下划线组成
export function isQualified(str) {
  if (!str) {
    return false
  }
  let regu = /^[A-Za-z][a-zA-Z0-9_]{2,63}$/
  return regu.test(str)
}
// 校验字符串是否由小写字母、数字、下划线组成(以字母开头,最少3位)
export function isQualifiedCp(str) {
  if (!str) {
    return false
  }
  let regu = /^[a-z]+[a-z0-9_]+$/
  return regu.test(str)
}
export const checkQualified = async (
  _,
  val,
  callback,
  msg = '请输入字母、数字、下划线(以字母开头,最少3位)'
) => {
  console.log(isQualified(val), val)
  if (val && val.length > 64) {
    return Promise.reject(new Error('长度不能超过64位'))
  }
  if (isQualified(val)) {
    return Promise.resolve()
  } else {
    return Promise.reject(new Error(msg))
  }
}
export const checkQualifiedCp = async (
  _,
  val,
  callback,
  msg = '请输入小写字母、数字、下划线(以字母开头,最少3位)'
) => {
  if (isQualifiedCp(val)) {
    return Promise.resolve()
  } else {
    return Promise.reject(new Error(msg))
  }
}

// 条件行 / 条件组的 id 生成器，按 cloudweb(NSE 前端) 原样搬运。
// 字符表为 base62，但 len 非 0 时实际取值域由 radix 截断（默认 16，即十六进制字符）；
// len 传 0 时退化为 36 位带连字符的 UUID 形态。
// 这里的 `node_` 前缀与取值域是与 NSE 后端 conditionResults 回传的约定：生成的 id 会写入
// graphJSON 的 id 字段，后端条件执行结果按同一 id 回传，TestModal 的 traceLog 再按 id 高亮。
// 因此不可替换为本文件既有的 generateUUID —— 后者格式不同（xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx），
// 且无 typeof window 保护地直接读 window.performance，SSR 下会抛。两者并存，各自独立使用。
export function generateid(len = 8, radix = 16) {
  const uuid = generateNoPrefix(len, radix)
  return `node_${uuid}`
}
export function generateNoPrefix(len = 8, radix = 16) {
  const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'.split('')
  const uuid = []
  radix = radix || chars.length
  if (len) {
    for (let i = 0; i < len; i++) uuid[i] = chars[0 | (Math.random() * radix)]
  } else {
    let r
    uuid[8] = uuid[13] = uuid[18] = uuid[23] = '-'
    uuid[14] = '4'
    for (let i = 0; i < 36; i++) {
      if (!uuid[i]) {
        r = 0 | (Math.random() * 16)
        uuid[i] = chars[i === 19 ? (r & 0x3) | 0x8 : r]
      }
    }
  }
  return uuid.join('')
}

// 深拷贝，按 cloudweb 原样搬运：WeakMap 防循环引用，特判 RegExp / Date / NaN
export function deepClone(data) {
  const map = new WeakMap()
  const isObjType = (obj, type) => {
    if (typeof obj !== 'object') return false
    return Object.prototype.toString.call(obj) === `[object ${type}]`
  }
  const _clone = (target) => {
    if (target === null) return null
    if (target !== target) return NaN
    if (typeof target !== 'object') return target
    let base
    // 对正则对象做特殊处理
    if (isObjType(target, 'RegExp')) return new RegExp(target.source, target.flags)
    // 对Date对象做特殊处理
    if (isObjType(target, 'Date')) return new Date(target.getTime())
    base = isObjType(target, 'Array') ? [] : {}
    // 处理循环引用
    if (map.get(target)) return map.get(target)
    map.set(target, base)
    for (let i in target) {
      base[i] = _clone(target[i])
    }
    return base
  }
  return _clone(data)
}
