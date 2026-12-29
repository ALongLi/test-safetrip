import React from 'react'
import './index.ctc.css'
import './index.scss'


const Router = () => {
  return <div className="base_contain" style={{borderLeftColor:'#46D024'}}>路由节点</div>
}
const RouterDefault = () => {
  return <div className="base_contain" style={{borderLeftColor:'#bdbdbd'}}>default节点</div>
}
const Service = () => {
  return <div className="base_contain" style={{borderLeftColor:'#FFb6ea'}}>接入服务节点</div>
}

const FlowDescView = () => {

  return (
    <div className='df aic'>
      <div>节点类型：</div>
      <Router />
      <RouterDefault />
      <Service/>
    </div>
  )
}

export default FlowDescView