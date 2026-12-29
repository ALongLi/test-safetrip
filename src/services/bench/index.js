import { request, requestBlob } from '@/config/request'
// import { message } from 'antd'
// 创建人删除需求
export async function deleteDemand(param) {
  return request({
    url: 'riskDemand/deleteDemand',
    method: 'GET',
    param,
  })
}
// 生成需求id
export async function generateDemandId() {
  return request({
    url: 'riskDemand/generateDemandId',
    method: 'GET',
  })
}
// 获取审核记录 id
export async function getAuthRecordId(demandId) {
  return request({
    url: 'riskDemand/getAuthRecordId',
    method: 'GET',
    param: { demandId },
  })
}

// 需求详情
export async function getDemandDetailById(param) {
  return request({
    url: 'riskDemand/getDemandDetailById',
    method: 'GET',
    param,
  })
}
// '我创建的'需求详情(无需权限)
export async function getCreateDemandDetailById(param) {
  return request({
    url: 'riskDemand/getCreateDemandDetailById',
    method: 'GET',
    param,
  })
}
// 需求页面展示用的下拉框
export async function getDemandSelectList(ctx) {
  return request(
    {
      url: 'riskDemand/getDemandSelectList',
      method: 'GET',
    },
    ctx
  )
}
// '我创建的'需求查询
export async function queryMyCreateDemand(param) {
  const res = await request({
    url: 'riskDemand/queryMyCreateDemand',
    method: 'POST',
    param,
  })
  if (res.code === 'success') {
    return {
      data: res.body?.data || [],
      success: true,
      total: res.body?.totalCount,
    }
  }
  return {
    data: [],
    success: true,
    total: 0,
  }
}
// '待我处理'需求查询
export async function queryMyDealWithDemand(param) {
  const res = await request({
    url: 'riskDemand/queryMyDealWithDemand',
    method: 'POST',
    param,
  })
  if (res.code === 'success') {
    return {
      data: res.body?.data || [],
      success: true,
      total: res.body?.totalCount,
    }
  }
  return {
    data: [],
    success: true,
    total: 0,
  }
}
// '待我审批'需求查询
export async function queryMyAuthDemand(param) {
  const res = await request({
    url: 'riskDemand/queryMyAuthDemand',
    method: 'POST',
    param,
  })
  if (res.code === 'success') {
    return {
      data: res.body?.data || [],
      success: true,
      total: res.body?.totalCount,
    }
  }
  return {
    data: [],
    success: true,
    total: 0,
  }
}
// '待我审批'需求查询 新版接口
export async function queryMyAuthDemandNew(param) {
  const res = await request({
    url: 'riskDemand/queryWaitAuthDemand',
    method: 'POST',
    param,
  })
  if (res.code === 'success') {
    return {
      data: res.body?.data || [],
      success: true,
      total: res.body?.totalCount,
    }
  }
  return {
    data: [],
    success: true,
    total: 0,
  }
}

// 回退需求
export function backToSubmit(param) {
  return request({
    url: 'riskDemand/backToSubmit',
    method: 'GET',
    param,
  })
}
// 保存需求信息到待提交
export async function saveDemandInfo(param) {
  return request({
    url: 'riskDemand/saveDemandInfo',
    method: 'POST',
    param,
  })
}
// 提交需求信息到待分配
export async function submitDemandInfo(param) {
  return request({
    url: 'riskDemand/submitDemandInfo',
    method: 'POST',
    param,
  })
}
// 回调配置列表
export async function queryConfigList(param) {
  let res = await request({
    url: 'management/callbackList',
    method: 'POST',
    param,
  })
  if (res.code === 'success') {
    return {
      data: res.body?.data || [],
      success: true,
      total: res.body?.totalCount,
    }
  }
  return {
    data: [],
    success: true,
    total: 0,
  }
}
// 保存回调配置
export async function saveCallback(param) {
  return request({
    url: 'management/saveCallback',
    method: 'POST',
    param,
  })
}
// 关闭需求
export async function closeDemandFetch(param) {
  return request({
    url: 'riskDemand/closeDemand',
    method: 'POST',
    param,
  })
}
// 产品分配添加评审人员
export async function addAuthUser(param) {
  return request({
    url: 'riskDemand/addAuthUser',
    method: 'POST',
    param,
  })
}
// 实时用户选择下拉框
export async function userRealTimeSearch(param) {
  return request({
    url: 'management/userRealTimeSearch',
    method: 'GET',
    param,
  })
}
// 评审人员添加评审意见
export async function addAuthResult(param) {
  return request({
    url: 'riskDemand/addAuthResult',
    method: 'POST',
    param,
  })
}
// 需求详情页面，下载附件
export async function downloadIdFile(param) {
  return requestBlob({
    url: 'riskDemand/downDemandAttachment',
    method: 'GET',
    param,
  })
}
// 需求详情页面，下载附件(无权限)
export async function downCreateDemandAttachment(param) {
  return requestBlob({
    url: 'riskDemand/downCreateDemandAttachment',
    method: 'GET',
    param,
  })
}
// 需求详情页面，删除附件
export async function deleteDemandAttachment(param) {
  return request({
    url: 'riskDemand/deleteDemandAttachment',
    method: 'GET',
    param,
  })
}

// 需求评审，删除附件
export async function deleteAuthAttachment(param) {
  return request({
    url: 'riskDemand/deleteAuthAttachment',
    method: 'GET',
    param,
  })
}
// 需求详情页面，删除附件(无权限)
export async function deleteCreateDemandAttachment(param) {
  return request({
    url: 'riskDemand/deleteCreateDemandAttachment',
    method: 'GET',
    param,
  })
}
// 角色管理列表
export async function queryRoleList(param) {
  const res = await request({
    url: 'management/roleList',
    method: 'POST',
    param,
  })
  if (res.code === 'success') {
    return {
      data: res.body?.data || [],
      success: true,
      total: res.body?.totalCount,
    }
  }
  return {
    data: [],
    success: true,
    total: 0,
  }
}
// 用户管理列表
export async function queryUserList(param) {
  const res = await request({
    url: 'management/userList',
    method: 'POST',
    param,
  })
  if (res.code === 'success') {
    return {
      data: res.body?.data || [],
      success: true,
      total: res.body?.totalCount,
    }
  }
  return {
    data: [],
    success: true,
    total: 0,
  }
}
// 权限列表
export async function getAuthorityList(param) {
  return request({
    url: 'management/authorityList',
    method: 'POST',
    param,
  })
}
// 角色管理获取所有角色
export async function getRoles(param) {
  return request({
    url: 'management/getRoles',
    method: 'GET',
    param,
  })
}
// 角色管理新建/修改
export async function saveRole(param) {
  return request({
    url: 'management/saveRole',
    method: 'POST',
    param,
  })
}
// 用户管理新建/修改
export async function saveUser(param) {
  return request({
    url: 'management/saveUser',
    method: 'POST',
    param,
  })
}
// 根据id获得角色管理实体
export async function findRoleById(param) {
  return request({
    url: 'management/findRoleById',
    method: 'GET',
    param,
  })
}
// 根据id获得用户管理实体
export async function findUserById(param) {
  return request({
    url: 'management/findUserById',
    method: 'GET',
    param,
  })
}
// 根据id删除角色
export async function deleteRoleById(param) {
  return request({
    url: 'management/deleteRoleById',
    method: 'GET',
    param,
  })
}
// 根据id删除用户
export async function deleteUserById(param) {
  return request({
    url: 'management/deleteUserById',
    method: 'GET',
    param,
  })
}
// 实时模糊es搜索员工信息
export async function fuzzyQueryTrippalEmpInfo(param) {
  return request({
    url: 'management/fuzzyQueryTrippalEmpInfo',
    method: 'GET',
    param,
  })
}
