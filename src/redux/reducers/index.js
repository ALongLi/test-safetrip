import actionTypes from '../actions/action-types'
import { exampleInitialState } from '../store'
// REDUCERS
const reducer = (state = exampleInitialState, action) => {
  switch (action.type) {
    case actionTypes.SET_USER_INFO:
      return Object.assign({}, state, {
        userInfo: action.userInfo,
      })
    case actionTypes.SET_ENUM:
      return Object.assign({}, state, {
        enumList: action.enumList,
      })
    case actionTypes.SET_AUTHORITYLIST:
      return Object.assign({}, state, {
        authorityList: action.authorityList,
      })
    case actionTypes.SET_ROLELIST:
      return Object.assign({}, state, {
        roleList: action.roleList,
      })
    case actionTypes.SET_INTELLIGENCE_NO:
      return Object.assign({}, state, {
        intelligenceNoList: action.intelligenceNoList,
      })
    default:
      return state
  }
}
export default reducer
