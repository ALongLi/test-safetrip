import React from 'react'

import { useSelector } from 'react-redux'
//判断是否有页面按钮操作权限
export const isCanOption = (userRoles, pageRole) => {
  pageRole = pageRole || ''
  if (pageRole === true) return true
  if (typeof pageRole === 'string') {
    return [...userRoles].some((role) => role.code == pageRole)
  }
  return [...userRoles].some((role) => pageRole?.includes(role.code))
}

export default function AuthWrapper(props) {
  const { auth, children } = props
  const roles = useSelector(({ userInfo }) => userInfo.permissions || [])

  return <>{isCanOption(roles, auth) ? children : null}</>
}
