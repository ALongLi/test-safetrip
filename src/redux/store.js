import { createStore, applyMiddleware } from 'redux'
import { composeWithDevTools } from 'redux-devtools-extension'
import thunkMiddleware from 'redux-thunk'
import reducer from './reducers'
export const exampleInitialState = {
  userInfo: {},
  enumList: {},
  enumMap: {},
  reviewUser:{list:{},map:{}},
  payRoutingOverseasAgent: '', //支付路由 agent 标识（qconfig home 下发，可为 agentCode 或 agentName）
  intelligenceNoList:[] //风险情报感知编号列表
}

export function initializeStore(initialState = exampleInitialState) {
  return createStore(reducer, initialState, composeWithDevTools(applyMiddleware(thunkMiddleware)))
}
