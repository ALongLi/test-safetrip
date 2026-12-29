import React, { useState, useMemo, useEffect, useRef,useImperativeHandle } from 'react'
import { Card } from 'antd'
import { logStatus } from '@/services/demand-detail'
import './index.ctc.css'
import './index.scss'
import { querystring } from '@ctrip/nfes/util'

export { DemandBaseInfo, DemandDetailInfo } from './Info'
export { SceneList } from './Scene'

//新建时的进度条
export function Progress(props,ref) {
  const { callback, detail,progRef } = props
  const { status, jobCode } = detail || {}
  const [progress, setProgress] = useState([])
  const [showStatusType, setStateType] = useState('')

  const checkAccessWay = () => {
    for (let i = 0; i < props.detail?.subActivities.length; i++) {
      if (props.detail.subActivities[i].accessWay == '2') {
        //只要有一条是手动接入，则要走接入开发、接入测试、生产验证流程
        return true
      }
    }
    return false
  }
  let isAccessWayManual = checkAccessWay()
  useImperativeHandle(progRef, () => ({
    setStatus: () => {
      setStateType('')
    },
  }));
  useEffect(() => {
    const getProg = async () => {
      const result = await logStatus(jobCode)
      if (result.code == '0') {
        setProgress(result.body)
      }
    }
    getProg()
  }, [status, jobCode])

  useEffect(() => {
    const screenWidth = window.screen.availWidth
    if (isAccessWayManual) {
      //7个进度条的情况
      const line = document.getElementsByClassName('transline')
      if (screenWidth <= 1440) {
        //小屏幕时的处理
        for (let i = 0; i < line.length; i++) {
          line[i].style.width = '4vw'
        }
      } else {
        for (let i = 0; i < line.length; i++) {
          line[i].style.width = '6vw'
        }
      }
    } else {
      //4个进度条的情况
      const line = document.getElementsByClassName('transline')
      if (screenWidth <= 1440) {
        //小屏时的兼容
        for (let i = 0; i < line.length; i++) {
          line[i].style.width = '16vw'
        }
      } else {
        for (let i = 0; i < line.length; i++) {
          line[i].style.width = '18vw'
        }
      }
    }
    // if (screenWidth <= 1440) {
    //   //进度线屏幕自适应时的处理
    //   const line = document.getElementsByClassName('transline')
    //   for (let i = 0; i < line.length; i++) {
    //     if(isAccessWayManual){
    //         line[i].style.width = '35%'
    //     }else{
    //        line[i].style.width = '66%'
    //     }
    //   }
    // }
  }, [checkAccessWay])
  const isProgHit = (status) => {
    const prog = progress.filter((item) => {
      return status.includes(item.value)
    })
    if (prog.length > 0) {
      return true
    }
    return false
  }
  const statusTypeChange = (type) => {
    const prog = progress.filter((item) => {
      return item.value == type
    })
    if (prog.length == 0) {
      //还没走到对应节点，点了不生效
      return true
    }
    setStateType(type)
    callback && callback(type)
  }

  return (
    <Card className="mb16 br8">
      <div className="fs16 fwb mb32">流程进度</div>
      <div className="df aic jcsb">
        <div
          className={isProgHit(['draft']) ? 'progItem' : 'progItem_default'}
          onClick={() => {
            statusTypeChange('draft')
            window.open(`/detailsView?id=${detail.jobCode}`)
          }}>
          <div className="yuan">1</div>
          <div className="title" style={{ color: showStatusType == 'draft' ? 'red' : null }}>
            需求创建
          </div>
          <div className="transline"></div>
        </div>
        <div
          className={
            isProgHit(isAccessWayManual ? ['review'] : ['review', 'pass', 'discard'])
              ? 'progItem'
              : 'progItem_default'
          }
          onClick={() => statusTypeChange('review')}>
          <div className="yuan">2</div>
          <div className="title" style={{ color: showStatusType == 'review' ? 'red' : null }}>
            需求评审
          </div>
          <div className="transline"></div>
        </div>
        <div
          className={isProgHit(['pass', 'discard']) ? 'progItem' : 'progItem_default'}
          onClick={() => statusTypeChange('pass')}>
          <div className="yuan">3</div>
          <div className="title" style={{ color: showStatusType == 'pass' ? 'red' : null }}>
            评审结论
          </div>
          <div className="transline"></div>
        </div>
        {isAccessWayManual && (
          <>
            <div
              className={isProgHit(['dev', 'discard']) ? 'progItem' : 'progItem_default'}
              onClick={() => statusTypeChange('dev')}>
              <div className="yuan">4</div>
              <div className="title" style={{ color: showStatusType == 'dev' ? 'red' : null }}>
                接入开发
              </div>
              <div className="transline"></div>
            </div>
            <div
              className={isProgHit(['test', 'discard']) ? 'progItem' : 'progItem_default'}
              onClick={() => statusTypeChange('test')}>
              <div className="yuan">5</div>
              <div className="title" style={{ color: showStatusType == 'test' ? 'red' : null }}>
                接入测试
              </div>
              <div className="transline"></div>
            </div>
            <div
              className={isProgHit(['verfy', 'discard']) ? 'progItem' : 'progItem_default'}
              onClick={() => statusTypeChange('verfy')}>
              <div className="yuan">6</div>
              <div className="title" style={{ color: showStatusType == 'verfy' ? 'red' : null }}>
                生产验证
              </div>
              <div className="transline"></div>
            </div>
          </>
        )}

        <div
          className={isProgHit(['online', 'discard']) ? 'progItem' : 'progItem_default'}
          onClick={() => statusTypeChange('online')}>
            {/* 有手动接入，会有7步，无手动接入仅4步 */}
          <div className="yuan">{isAccessWayManual?'7':'4'}</div> 
          <div className="title" style={{ color: showStatusType == 'online' ? 'red' : null }}>
            完成
          </div>
        </div>

        {/* {
          //草稿状态或新建时用的样式
          (status == 'draft' ||status == '')
             && (
              <>
                <div className="w50b h1 bgce8e5e5 ml8 mr8 transline"></div>
                <div className="w32 h32 br50b bgce8e5e5 c9e9d9d tac lh32">2</div>
                <div className="fs16 ml8">需求评审</div>
                <div className="w50b h1 bgce8e5e5 ml8 mr8 transline"></div>
                <div className="w32 h32 br50b bgce8e5e5 c9e9d9d tac lh32">3</div>
                <div className="fs16 ml8">评审结论</div>
                <div className="w50b h1 bgce8e5e5 ml8 mr8 transline"></div>
                <div className="w32 h32 br50b bgce8e5e5 c9e9d9d tac lh32">4</div>
                <div className="fs16  ml8">完成</div>
              </>
            )
        }
        {status == 'review' && (
          <>
            <div className="w50b h1 bgc1677FF ml8 mr8 transline"></div>
            <div className="w32 h32 br50b bgc1677FF cFFFFFF tac lh32">2</div>
            <div className="fs16 ml8">需求评审</div>
            <div className="w50b h1 bgce8e5e5 ml8 mr8 transline"></div>

            <div className="w32 h32 br50b bgce8e5e5 c9e9d9d tac lh32">3</div>
            <div className="fs16 ml8">评审结论</div>
            <div className="w50b h1 bgce8e5e5 ml8 mr8 transline"></div>

            <div className="w32 h32 br50b bgce8e5e5 c9e9d9d tac lh32">4</div>
            <div className="fs16  ml8">完成</div>
          </>
        )}

        {status == 'pass' && (
          <>
            <div className="w50b h1 bgc1677FF ml8 mr8 transline"></div>
            <div className="w32 h32 br50b bgc1677FF cFFFFFF tac lh32">2</div>
            <div className="fs16 ml8">需求评审</div>
            <div className="w50b h1 bgc1677FF ml8 mr8 transline"></div>

            <div className="w32 h32 br50b bgc1677FF cFFFFFF tac lh32">3</div>
            <div className="fs16 ml8">评审结论</div>
            <div className="w50b h1 bgce8e5e5 ml8 mr8 transline"></div>

            <div className="w32 h32 br50b bgce8e5e5 c9e9d9d tac lh32">4</div>
            <div className="fs16  ml8">完成</div>
          </>
        )}

        {['online', 'discard'].includes(status) && (
          <>
            <div className="w50b h1 bgc1677FF ml8 mr8 transline"></div>
            <div className="w32 h32 br50b bgc1677FF cFFFFFF tac lh32">2</div>
            <div className="fs16 ml8">需求评审</div>
            <div className="w50b h1 bgc1677FF ml8 mr8 transline"></div>

            <div className="w32 h32 br50b bgc1677FF cFFFFFF tac lh32">3</div>
            <div className="fs16 ml8">评审结论</div>
            <div className="w50b h1 bgc1677FF ml8 mr8 transline"></div>

            <div className="w32 h32 br50b bgc1677FF cFFFFFF tac lh32">4</div>
            <div className="fs16  ml8">完成</div>
          </>
        )} */}
      </div>
    </Card>
  )
}
