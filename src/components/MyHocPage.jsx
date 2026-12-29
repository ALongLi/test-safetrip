import React, { Component } from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
// import { getEnv, isServer, delParam } from '@/util'
import Head from '@ctrip/nfes-next/head'
import Forbidden from '@/pages/forbidden'
import { connect } from 'react-redux'
const MyHocPage = (WrappedComponent) => {
  @connect((state) => ({ userInfo: state.userInfo }))
  class WrapComponent extends BasePage {
    static isForceCsr = true
    async getInitialState(context) {
      const res = WrappedComponent.getInitialProps
        ? await WrappedComponent.getInitialProps(context)
        : {}
      return { res }
    }
    renderView = () => {
      const { res } = this.state
      const { userInfo } = this.props

      const menuRule = WrappedComponent.menuRule
      if (Object.keys(userInfo).length === 0) {
        return null
      }
      if (!userInfo.employeeNo) {
        //非C的账号进来
        return <Forbidden userInfo={userInfo} {...res} />
      }
      if (!menuRule || menuRule.length == 0) {
        //不需要权限
        return <WrappedComponent {...this.props} {...res} />
      }
      // const roles = userInfo?.permissions || []
      const rulelist = userInfo?.permissions?.filter((item, index) => {
        return menuRule.includes(item.code)
      })

      if (rulelist.length > 0) {
        return <WrappedComponent {...this.props} {...res} />
      } else {
        //无权限
        const applyRule = WrappedComponent.justShowRule
        this.goto('/forbidden', false, false, { menuRule: applyRule ? applyRule : menuRule }) //名单服务特殊处理
        //  return <Forbidden {...res} userInfo={userInfo} menuRule={menuRule}  />
      }
    }
    render() {
      const { res } = this.state
      const { initialState } = res
      return (
        <>
          {initialState.title ? (
            <Head>
              <title>{initialState.title}</title>
            </Head>
          ) : null}

          {this.renderView()}
        </>
      )
    }
  }
  return WrapComponent
}
export default MyHocPage
