import React from 'react'
import { NotificationOutlined } from '@ant-design/icons'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import { getQconfig } from '@/services/common'
import { isSmallScreen } from '@/util/common'
import './index.ctc.css'
import './index.scss'
class IndexPage extends BasePage {
  static isForceCsr = true
  state = {}
  async getInitialState(context) {
    let qconfig = await getQconfig('announcement')
    qconfig = JSON.parse(qconfig.gonggao)
    let currentId = context.query.id
    return {
      qconfig: qconfig,
      currentId,
    }
  }

  constructor(props) {
    super(props)
  }

  componentDidMount() {}
  renderTitle = () => {
    console.log('isSmallScreen',isSmallScreen)
    const { qconfig, currentId } = this.state
    function cutTitle(title){
        if(isSmallScreen){
           return  title.length > 13? `${title.substring(0, 13)}...`:title
        }
        return title.length > 17? `${title.substring(0, 17)}...`:title
    }
    return qconfig?.map((item, index) => {
      return (
        <div
          key={item.id}
          className="h40 lh40 pl48"
          onClick={()=>{
            this.setState({
                currentId:item.id
            })
          }}
          style={currentId == item.id ? { background: '#E6F4FF', color: '#1677FF' } : null}>
           {cutTitle(item.title)}
        </div>
      )
    })
  }
  renderContent = () => {
    const { qconfig, currentId } = this.state
    const filterdata = qconfig?.filter((item) => {
      return item.id == currentId
    })[0]
    const view = filterdata?.updateList?.map((item, key) => {
      return (
        <div className="mb20" key={`${item.id}-update`}>
          <div className="fs16 fwb mb5">{item.title}</div>
          {item.content.map((conItem) => {
            return <div key={`${item.id}-update-title`} className="mb5">{conItem.title}</div>
          })}
        </div>
      )
    })
    return view
  }

  render() {
    const { qconfig, currentId } = this.state
    const qconfigData = qconfig.filter((item) => {
      return item.id == currentId
    })[0]
    return (
      <div className="df">
        <div className="log_content w13b bgcFFFFFF mr10">
          <div className="h40 lh40  pl10">
            <NotificationOutlined className="mr10" />
            <span>系统公告</span>
          </div>
          {this.renderTitle()}
        </div>
        <div className="log_content w85b pl24 pr24">
          <div className="fs20 fwb mt16 mb10">系统公告</div>
          <div className="br8 w100b bgcFFFFFF p40">
            <div className="fs30 fwb">{qconfigData.title}</div>
            <div className="fs14 c00000073">{qconfigData.time}</div>
            <div className="mt20">{this.renderContent()}</div>
          </div>
        </div>
      </div>
    )
  }
}

export default IndexPage
