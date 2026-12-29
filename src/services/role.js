import { request } from '@/config/request'
// import { message } from 'antd'
// 创建人删除需求
export function queryUserGroupList(param = {}) {
  return request({
    url: 'management/queryUserGroupList',
    method: 'GET',
    param,
  })
}
// 用户管理新建/修改
export async function saveGroupMember(param) {
  return request({
    url: 'management/updateGroupMember',
    method: 'POST',
    param,
  })
}
