import React from 'react'
import { initializeStore } from '@/redux/store'
import fetchInitializeStore from './fetchInitializeStore'
const isServer = typeof window === 'undefined'
const __NEXT_REDUX_STORE__ = '__NEXT_REDUX_STORE__'
function getOrCreateStore(initialState) {
  if (isServer) {
    return initializeStore(initialState)
  }
  if (!window[__NEXT_REDUX_STORE__] || initialState) {
    window[__NEXT_REDUX_STORE__] = initializeStore(initialState)
  }

  return window[__NEXT_REDUX_STORE__]
}

export default (App) => {
  return class AppWithRedux extends React.Component {
    static async getInitialProps(appContext) {
      const store = getOrCreateStore()
      appContext.ctx.store = store
      let appProps = {}
      if (typeof App.getInitialProps === 'function') {
        appProps = await App.getInitialProps(appContext)
      }
      let contextStore = {}
      const initialStore = store.getState()
      if (Object.keys(initialStore.userInfo).length === 0) {
        contextStore = await fetchInitializeStore(appContext.ctx)
      }
      return {
        ...appProps,
        initialReduxState: {
          ...initialStore,
          ...contextStore,
        },
      }
    }

    constructor(props) {
      super(props)
      this.store = getOrCreateStore(props.initialReduxState)
    }

    render() {
      return <App {...this.props} store={this.store} />
    }
  }
}
