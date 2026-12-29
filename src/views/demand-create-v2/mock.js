import dayjs from 'dayjs'

const CC_POOL = [
  { label: '李审批 (lisp)', value: 'lisp' },
  { label: '王组长 (wangzz)', value: 'wangzz' },
  { label: '张三 (zhangsan)', value: 'zhangsan' },
  { label: '赵风控 (zhaofk)', value: 'zhaofk' },
  { label: '陈运营 (chenyy)', value: 'chenyy' },
  { label: '刘测试 (liucs)', value: 'liucs' },
  { label: '周开发 (zhoukf)', value: 'zhoukf' },
]

export function searchCcUser(keyword = '') {
  const kw = keyword.trim().toLowerCase()
  const list = kw ? CC_POOL.filter((u) => u.label.toLowerCase().includes(kw)) : CC_POOL
  return Promise.resolve(list)
}

export function suggestDemandName({ jobTypeLabel = '需求', brand = '' } = {}) {
  const month = dayjs().month() + 1
  const raw = `${brand || ''}${jobTypeLabel}-${month}月接入需求`.trim()
  return raw.length > 64 ? raw.slice(0, 64) : raw
}
