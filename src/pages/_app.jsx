import App, { Container } from '@ctrip/nfes/next/app'
import Head from '@ctrip/nfes-next/head'
import React from 'react'
import BasicLayout from '@/layout/BasicLayout'
import BlankLayout from '@/layout/BlankLayout'
import { getEnv } from '@/util'
import Style from '@/style/antd.scss'
import { getCookie, setCookie } from '@ctrip/nfes/util'

// Antd汉化
// import zh_CN from 'antd/lib/locale-provider/zh_CN'
import zhCN from 'antd/locale/zh_CN'
import enUS from 'antd/locale/en_US'
import dayjs from 'dayjs'

import 'dayjs/locale/zh-cn'
// import 'moment/locale/zh-cn'
import { ConfigProvider, DatePicker, Space, TimePicker } from 'antd'
// Antd汉化--end
import nfesShark from '@ctrip/nfes-shark/stream'
// redux数据管理
import withReduxStore from '../redux/with-redux-store'
import { Provider } from 'react-redux'
import { tickectToCasCookie } from '../util/member'

const isServer = typeof window === 'undefined'
class MyApp extends App {
  static async getInitialProps({ Component, ctx }) {
    try {
      await tickectToCasCookie(ctx)

      let pageProps = {}
      const env = getEnv(ctx.req || {})
      if (Component.getInitialProps) {
        pageProps = await Component.getInitialProps(ctx)
      }

      return { pageProps, paths: ctx.pathname, env }
    } catch (error) {
      console.log(error)
       //clogErr({ type: 'error', title: '_app-getInitialProps-error', error, req: ctx.req })
    }
  }

  componentDidMount() {
    // this.initShark()
  }

  render() {
    const { Component, pageProps, paths = '', router, env, store } = this.props
    const pathname = paths.split('/').filter((item) => item != '')
    const language = getCookie(env != 'pro' ? 'fat_safetrip_language' : 'pro_safetrip_language')
    if (language == 'en-US') {
      dayjs.locale('en')
    } else {
      dayjs.locale('zh-cn')
    }
    const pageName = pathname[pathname.length - 1]
    return (
      <Container>
        <Head>
          <title>SafeTrip风控门户</title>
        </Head>
        <div id="root">
          {/* {nfesShark.get('test')} */}
          <style dangerouslySetInnerHTML={{ __html: Style }} />
          {['slbhealthcheck', 'login'].includes(pageName) ? (
            <BlankLayout>
              <Component {...pageProps} />
            </BlankLayout>
          ) : (
            <Provider store={store}>
              <ConfigProvider locale={language == 'en-US' ? enUS : zhCN}>
                {/* <Space wrap>
                  <DatePicker />
                  <TimePicker />
                  <DatePicker.RangePicker />
                </Space> */}
                <BasicLayout paths={paths} env={env} router={router}>
                  <Component {...pageProps} />
                </BasicLayout>
              </ConfigProvider>
            </Provider>
          )}
        </div>
      </Container>
    )
  }
}
export default withReduxStore(MyApp)
