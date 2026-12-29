import { getUserInfo, getUserImg } from '@/util/member'
import { getEnv } from '@/util'
import actionTypes from './action-types'
import { getAuthorityList, getRoles, getDemandSelectList } from '@/services/bench'
import { getEnum } from '@/services/common'
const isServer = typeof window === 'undefined'
// ACTIONS
export const getUserInfoAction =
  (ctx = {}) =>
    async (dispatch) => {
      let userInfo = {}
      const userdata = await getUserInfo(ctx)
      if (userdata.code == '0') {
        userInfo = userdata.body
        userInfo.userImg = getUserImg(userInfo.employeeNo)
      }
      return dispatch({ type: actionTypes.SET_USER_INFO, userInfo })
    }
export const getEnumAction =
  (ctx = {}) =>
    async (dispatch) => {
      let enumList = {}
      const valueEnumData = await getEnum()
      if (valueEnumData.code == '0') {
        enumList = valueEnumData.body
      }
      return dispatch({ type: actionTypes.SET_ENUM, enumList })
    }
// 权限列表
export const getAuthorityListAction =
  (ctx = {}) =>
    async (dispatch) => {
      let authorityList = {}
      const res = await getAuthorityList(ctx)
      if (res.code == 'success') {
        authorityList = res.body
      }
      return dispatch({ type: actionTypes.SET_AUTHORITYLIST, authorityList })
    }
// 角色管理获取所有角色
export const getRolesAction =
  (ctx = {}) =>
    async (dispatch) => {
      let roleList = {}
      const res = await getRoles(ctx)
      if (res.code == 'success') {
        roleList = res.body
      }
      return dispatch({ type: actionTypes.SET_ROLELIST, roleList })
    }

// 风险情报感知编号列表
export const setIntelligenceNoListAction=(intelligenceNoList)=>({
  type:actionTypes.SET_INTELLIGENCE_NO,
  intelligenceNoList,  
})
 
