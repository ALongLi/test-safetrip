import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import { Spin, Button, Divider, Select, Input, Image, Carousel } from 'antd'
import { PlusOutlined, RightOutlined } from '@ant-design/icons'
import { connect, useSelector } from 'react-redux'
import { getQconfig } from '@/services/common'
import { getEnv } from '@/util'
import './index.ctc.css'
import './index.scss'

const DEFAULT_JOURNAL_CONFIG = {
  list: [
    // {
    //   title: '风险委员会期刊第一期',
    //   date: '202403',
    //   url: 'https://pages.ares.ctripcorp.com/risk/tools/risk_journal_first.pdf',
    //   backgroundImageUrl: "https://images3.c-ctrip.com/risk/safetrip/20240714/mainPage/journal_4_1.png"
    // },
    // {
    //   title: '风险委员会期刊第二期',
    //   date: '202406',
    //   url: 'https://pages.ares.ctripcorp.com/risk/tools/risk_journal_second.pdf',
    //   backgroundImageUrl: "https://images3.c-ctrip.com/risk/safetrip/20240714/mainPage/journal_4_2.png"
    // },
    // {
    //   title: '风险委员会期刊第三期',
    //   date: '202409',
    //   url: 'https://pages.ares.ctripcorp.com/risk/tools/risk_journal_third.pdf',
    //   backgroundImageUrl: "https://images3.c-ctrip.com/risk/safetrip/20240714/mainPage/journal_4_3.png"
    // },
    // {
    //   title: '风险委员会期刊第四期',
    //   date: '202412',
    //   url: 'https://pages.ares.ctripcorp.com/risk/tools/risk_journal_fourth.pdf',
    //   backgroundImageUrl: "https://images3.c-ctrip.com/risk/safetrip/20240714/mainPage/journal_4_4.png"
    // },
    // {
    //   title: '风险委员会期刊第五期',
    //   date: '202503',
    //   url: 'https://pages.ares.ctripcorp.com/risk/tools/risk_journal_fifth.pdf',
    //   backgroundImageUrl: "https://images3.c-ctrip.com/risk/safetrip/20240714/mainPage/journal_4_5_new.png"
    // },
    // {
    //   title: '风险委员会期刊第六期',
    //   date: '202506',
    //   url: 'https://pages.ares.ctripcorp.com/risk/tools/risk_journal_sixth.pdf',
    //   backgroundImageUrl: "https://images3.c-ctrip.com/risk/safetrip/20240714/mainPage/journal_4_6.png"
    // },
    // {
    //   title: '风险委员会期刊第七期',
    //   date: '202601',
    //   url: 'https://pages.ares.ctripcorp.com/risk/tools/risk_journal_seven.pdf',
    //   backgroundImageUrl: "https://images3.c-ctrip.com/risk/safetrip/20240714/mainPage/journal_4_7.png"
    // },
  ]
}

class IndexPage extends BasePage {
  static isForceCsr = true
  state = {
    isAuth: false,
    isJournalAuth: false,
    type: 'orderId',
    inpVal: '',
  }
  async getInitialState(context) {
    let qconfig = await getQconfig('announcement')
    qconfig = JSON.parse(qconfig.gonggao)

    let journalConfig = DEFAULT_JOURNAL_CONFIG
    try {
      const journalRes = await getQconfig('journal_config')
      if (journalRes && journalRes.data) {
        try {
          const parsed = JSON.parse(journalRes.data)
          if (parsed && parsed.list) {
            journalConfig = parsed
          }
        } catch (e) {
          console.log('parse journal config error', e)
        }
      }
    } catch (e) {
      console.log('load journal config error', e)
    }

    const env = getEnv(context.req)
    return {
      qconfig,
      journalConfig,
      env
    }
  }

  constructor(props) {
    super(props)
  }

  componentDidMount() {
    console.log(this.props.userInfo)
    const { userInfo } = this.props
    const menuRule = 'FP34925'

    // 期刊权限
    const journalRole = userInfo.permissions.filter((item) => {
      return item.code == menuRule
    })
    if (journalRole.length > 0) {
      this.setState({
        isJournalAuth: true,
      })
    }

  }

  render() {
    const { type, inpVal, qconfig, env, journalConfig = DEFAULT_JOURNAL_CONFIG } = this.state
    const journalList = journalConfig.list || []
    // 取最后4个
    const journalDetail = journalList.slice(-4)
    const lastJournal = journalDetail.length > 0 ? journalDetail[journalDetail.length - 1] : {}
    const menuRule = 'FP34925'

    return (
      <div className="df jcc" style={{ overflow: 'visible' }}>
        <div className="main-page w100b">
          {/* 顶部 轮播图*/}
          <Carousel arrows={true} autoplay draggable>
            <div className="header_bgc bgc_journal w1440 h460 cFFFFFF">
              <div className='inner_container'>
                <div className="header_title fs40 w520 h56">{lastJournal.title}发布</div>
                <Button
                  className='w160 h44 br8 bgc1677ff fs16'
                  type='primary'
                  onClick={() => {
                    // 判断是否有权限，无权限跳链申请，区分环境 测试/生产
                    let url = lastJournal.url
                    if (this.state.isJournalAuth == false) {
                      url = `/forbidden?menuRule=${menuRule}`
                    }
                    window.open(url)
                  }}>去查看</Button>
              </div>
            </div>
            <div className="header_bgc bgc_riskin cFFFFFF">
              <div className='inner_container'>
                <div className="header_title fs40 w520 h56">一键查询风控是否干预</div>
                <Button className='w160 h44 br8 bgc1677ff fs16' type='primary' onClick={() => {
                  window.open('/risk/auto-query')
                }}>去查询</Button>
              </div>
            </div>
            <div className="header_bgc bgc_require cFFFFFF">
              <div className='inner_container'>
                <div className="header_title fs40 w520 h56">风控需求报备与评审</div>
                <Button className='w160 h44 br8 bgc1677ff fs16' type='primary' onClick={() => {
                  window.open('/demand-create-v2')
                }}>去提交</Button>
              </div>
            </div>
          </Carousel>

          {/* 下方内容 */}
          <div className='w1080' style={{ marginLeft: 'auto', marginRight: 'auto' }}>
            {/* 1.风险动态 */}
            <div className='mt48'>
              <div className='module_title'>风险动态</div>
              {/* 风险委员会期刊 */}
              <div className='risk_committee_journal mt20 w1080 bgcffffff  h272 br8'>
                <div className='df'>
                  <div className='module_inner_title'>风险委员会期刊</div>
                  <div className='more_text c888888 fs14 w74 h20  df'
                    onClick={() => {
                      let url = "/journalDetail"
                      if (this.state.isJournalAuth == false) {
                        url = `/forbidden?menuRule=FP34925`
                      }
                      window.open(url)
                    }}>查看更多<RightOutlined className='fs12 ml4' /></div>
                </div>
                {/* 4张期刊图片 */}
                <div className='df jcsb'>
                  {journalDetail.map(item => <div className={`journal_container mt24 br8 cffffff journal_container_total4`}
                    style={{ backgroundImage: `url(${item.backgroundImageUrl})`, backgroundSize: 'cover' }}
                    onClick={() => {
                      let url = item.url
                      if (this.state.isJournalAuth == false) {
                        url = `/forbidden?menuRule=${menuRule}`
                      }
                      window.open(url)
                    }}>
                    <div className='title pa fs14 t85 l16'>{item.title}</div>
                    <div className='subtitle pa fs12 l16 b16'>{item.date}</div>
                  </div>)}
                </div>
              </div>
              {/* 风险数据大盘 */}
              <div className='risk_data_overview mt16 w1080 h342 bgcffffff br8 '>
                <div className='module_inner_title'>风险数据大盘</div>
                <div className='mt24 df'>
                  {/* 通用风险 */}
                  <div className='risk_common_module w508 h226 br8 mr12 df' style={{ backgroundImage: "url('https://images3.c-ctrip.com/risk/safetrip/20240714/bg_commonRisk.png')" }}>
                    {/* 左侧图标 */}
                    <img
                      className='br8 w64 h64 mt44 ml24'
                      src="https://images3.c-ctrip.com/risk/safetrip/20240714/icon_commonRisk.png"
                    />
                    <div className='ml16 mt40'>
                      <div className='title'>通用风险</div>
                      <div className='mt8 w380 h40 fs14' style={{ color: 'rgb(136, 136, 136)' }}>
                        公司级跨BU风险，包括欺诈风险、账户风险、信用风险、营销作弊风险等
                      </div>
                      <Button className='mt30 w120 h40'
                        onClick={() => {
                          window.open('/dashboard/common')
                        }}><div className='default_btn_text w56 h24 fs14 lh24'>查看详情</div>
                      </Button>
                    </div>
                  </div>
                  {/* 业务风险 */}
                  <div className='risk_common_module w508 h226 br8 df' style={{ backgroundImage: "url('https://images3.c-ctrip.com/risk/safetrip/20240714/bg_businessRisk.png')" }}>
                    {/* 左侧图标 */}
                    <img
                      className='br8 w64 h64 mt44 ml24'
                      src="https://images3.c-ctrip.com/risk/safetrip/20240714/icon_bussinessRisk.png"
                    />
                    <div className='ml16 mt40'>
                      <div className='title'>业务风险</div>
                      <div className='mt8 w380 h40 fs14' style={{ color: 'rgb(136, 136, 136)' }}>
                        具体业务BU风险，包括酒店骗赔、酒店刷单、机票虚占、机票私退、商旅搬单、用车刷单等
                      </div>
                      <Button className='mt30 w120 h40'
                        onClick={() => {
                          window.open('/dashboard/business')
                        }}
                      ><div className='default_btn_text w56 h24 fs14 lh24'>查看详情</div></Button>
                    </div>
                  </div>


                </div>
              </div>
            </div>

            {/* 风险排查 */}
            <div className='risk_assessment mt48'>
              <div className='module_title'>风险排查</div>
              <div className='df mt20 w1080 h234'>
                <div className='inner_asessment_bg w532 h234 br8 mr16 bgcffffff'>
                  <div className='mt40 ml24 df aic h28'>
                    <img
                      className='br4 w20 h20'
                      style={{ boxShadow: 'inset 0px 0px 1px 0px rgb(8, 111, 234)' }}
                      src="https://images3.c-ctrip.com/risk/safetrip/20240714/mainPage/icon_lossSearch.png"
                    />
                    <div className='inner_asessment_title fs20 c111111 ml12'>风险挽损排查</div>
                  </div>

                  <div className='w532 h1 bgc000000 o06 mt30'></div>
                  <div className='ml24 mt39 df'>
                    <Select className='w120 h40 br8'
                      defaultValue={type}
                      onChange={(e) => {
                        this.setState({
                          type: e,
                        })
                      }}
                      options={[
                        {
                          value: 'orderId',
                          label: '订单号',
                        },
                        {
                          value: 'userId',
                          label: '用户UID',
                        },
                      ]} />
                    <Input className='w284 h40 br8 ml8' placeholder='请输入' value={inpVal}
                      onChange={(e) => {
                        this.setState({
                          inpVal: e.target.value,
                        })
                      }}
                    />
                    <Button
                      type='primary'
                      className='w64 h40 br8 ml8'
                      onClick={() => {
                        window.open(
                          `/risk/auto-query?${type == 'orderId' ? 'orderId' : 'userId'}=${inpVal}`
                        )
                      }}
                    >查询</Button>
                  </div>

                </div>

                <div className='inner_asessment_bg w532 h234 br8 bgcffffff'>
                  <div className='mt40 ml24 df aic h28'>
                    <img
                      className='br4 w20 h20'
                      style={{ boxShadow: 'inset 0px 0px 1px 0px rgb(0, 130, 105)' }}
                      src="https://images3.c-ctrip.com/risk/safetrip/20240714/mainPage/icon_listService.png"
                    />
                    <div className='inner_asessment_title fs20 c111111 ml12'>风险名单服务</div>
                  </div>
                  <div className='w456 h40 fs14 ml56 mt16 c888888'>风险类黑白名单查询新增和维护</div>
                  <div className='btn_container df'>
                    <Button className='w120 h40 br8' style={{ fontWeight: '500', fontFamily: 'PingFangSC-Medium' }}
                      onClick={() => { window.open('/risk/list-service') }}
                    >名单查询</Button>
                    <Button className='w120 h40 br8 ml32' style={{ fontWeight: '500', fontFamily: 'PingFangSC-Medium' }}
                      onClick={() => { window.open('/risk/list-service/detail?listNo=') }}
                    >名单录入</Button>
                  </div>
                </div>
              </div>
            </div>

            {/* 风控接入*/}
            <div className='risk_in mt48'>
              <div className='module_title'>风控接入</div>
              <div className='df mt20 w1080 h234'>
                {/* 左边 */}
                <div className='risk_in_bg w532 h234 br8 mr16 bgcffffff'>
                  <div className='mt40 ml24 df aic h28'>
                    <img
                      className='br4 w20 h20'
                      style={{ boxShadow: 'inset 0px 0px 1px 0px rgb(8, 111, 234)' }}
                      src="https://images3.c-ctrip.com/risk/safetrip/20240714/mainPage/icon_evaluateIn.png"
                    />
                    <div className='risk_in_title fs20 c111111 ml12'>风险评估接入</div>
                    <Button className='w106 h32 c111111 fs14 lh22 br6 ml237'
                      onClick={() => {
                        window.open('/demand-create-v2?type=add')
                      }}>
                      <PlusOutlined />需求创建</Button>
                  </div>

                  <div className='w532 h1 bgc000000 o06 mt30'></div>
                  <div className='df mt43 ml24 h48 aic'>
                    <div className='df aic'>
                      <img
                        className='w48 h48 br50b '
                        src="https://images3.c-ctrip.com/risk/safetrip/20240714/mainPage/icon_myCreation.png"
                      />
                      <Button
                        type="text"
                        className='fs14 w56 h20 lh20 ml8'
                        onClick={() => {
                          window.open('/my?queryFilter=1')
                        }}>我创建的</Button>
                    </div>
                    <div className='df aic ml74'>
                      <img
                        className='w48 h48 br50b '
                        src="https://images3.c-ctrip.com/risk/safetrip/20240714/mainPage/icon_myDeal.png"
                      />
                      <Button
                        type="text"
                        className='fs14 w56 h20 lh20 ml8'
                        onClick={() => {
                          window.open('/my?queryFilter=2')
                        }}>
                        待我处理
                      </Button>
                    </div>
                    <div className='df aic ml74'>
                      <img
                        className='w48 h48 br50b '
                        src="https://images3.c-ctrip.com/risk/safetrip/20240714/mainPage/icon_myApprove.png"
                      />
                      <Button
                        type="text"
                        className='fs14 w56 h20 lh20 ml8'
                        onClick={() => {
                          window.open('/my?queryFilter=3')
                        }}>
                        待我审批
                      </Button>
                    </div>
                  </div>

                </div>
                {/* 右边-统一风控接入 */}
                <div className='risk_in_bg w532 h234 br8 bgcffffff' style={{ boxShadow: ' 0px 4px 10px 0px rgba(223, 223, 223, 0.2)' }}>
                  <div className='mt40 ml24 df aic h28'>
                    <img
                      className='br4 w20 h20'
                      style={{ boxShadow: 'inset 0px 0px 1px 0px rgb(8, 111, 234)' }}
                      src="https://images3.c-ctrip.com/risk/safetrip/20240714/mainPage/icon_riskIn.png"
                    />
                    <div className='risk_in_title fs20 c111111 ml12'>统一风控接入</div>
                  </div>
                  <div className='w456 h40 fs14 ml56 mt16 c888888'>跨风险域统一接入风控的标准解决方案</div>
                  <div className='btn_container df'>
                    <Button className='w120 h40 br8' style={{ fontWeight: '500', fontFamily: 'PingFangSC-Medium' }}
                      onClick={() => {
                        window.open('/intro')
                      }}
                    >查看详情</Button>
                    <Button className='w120 h40 br8 ml32' style={{ fontWeight: '500', fontFamily: 'PingFangSC-Medium' }}
                      onClick={() => {
                        window.open('https://trip.larkenterprise.com/wiki/B3Axw8NxPi3QZGkXoYGcNg2InJc')
                      }}
                    >接入文档</Button>
                  </div>
                </div>
              </div>
            </div>

            {/* 风控能力*/}
            <div className='mt48'>
              <div className='module_title'>风控能力</div>
              <div className='df mt20 w1080 h225 mb161'>
                <div className='risk_ability_module df br8' style={{ backgroundImage: "url('https://images3.c-ctrip.com/risk/safetrip/20240714/mainPage/risk_ablility_bg2.png')", boxShadow: '0px 4px 10px 0px rgba(223, 223, 223, 0.2)' }}>
                  <img
                    className='w64 h64 br8 ml24 mt43'
                    src="https://images3.c-ctrip.com/risk/safetrip/20240714/mainPage/icon_intelligencePerception.png"
                  />
                  <div className='ml16 mt43'>
                    <div className='fs20 ffps h28' style={{ fontWeight: '600' }}>风险情报感知</div>
                    <div className='mt8 fs14 c888888 h40 w221'>风险舆情收集处理分析</div>
                    <div className='mt20'>
                      <Button className='w100 h40 br8' style={{ fontWeight: '500' }}
                        onClick={() => {
                          window.open('/intelligencePerception/intelligenceManage')
                        }}
                      >情报查询</Button>
                    </div>
                  </div>
                </div>
                <div className='risk_ability_module df br8 ml14' style={{ backgroundImage: "url('https://images3.c-ctrip.com/risk/safetrip/20240714/mainPage/risk_ablility_bg3.png')", boxShadow: '0px 2px 20px 0px rgba(223, 223, 223, 0.4)' }}>
                  <img
                    className='w64 h64 br8 ml24 mt43'
                    style={{ boxShadow: 'inset 0px 0px 1px 0px rgb(0, 130, 105)' }}
                    src="https://images3.c-ctrip.com/risk/safetrip/20240714/mainPage/icon_profileLabel.png"
                  />
                  <div className='ml16 mt43'>
                    <div className='fs20 ffps h28' style={{ fontWeight: '600' }}>风险画像标签</div>
                    <div className='mt8 fs14 c888888 h40 w221'>跨风险域多维度风险特征</div>
                    <div className='mt20 df'>
                      <Button className='w100 h40 br8' style={{ fontWeight: '500' }}
                        onClick={() => {
                          window.open('/riskProfileLabel/intro')
                        }}
                      >标签查询</Button>
                      <Button className='w100 h40 br8 ml16' style={{ fontWeight: '500' }}
                        onClick={() => {
                          window.open('http://contract.mobile.flight.ctripcorp.com/#/operation-detail/18075/3/getUserRisk?lang=zh-CN')
                        }}
                      >标签接入</Button>
                    </div>
                  </div>
                </div>
                <div className='risk_ability_module df br8 ml14' style={{ backgroundImage: "url('https://images3.c-ctrip.com/risk/safetrip/20240714/mainPage/risk_ablility_bg1.png')", boxShadow: '0px 4px 10px 0px rgba(223, 223, 223, 0.2)' }}>
                  <img
                    className='w64 h64 br8 ml24 mt43'
                    style={{ boxShadow: 'inset 0px 0px 1px 0px rgb(8, 111, 234)' }}
                    src="https://images3.c-ctrip.com/risk/safetrip/20240714/mainPage/icon_decisionEngine.png"
                  />
                  <div className='ml16 mt43'>
                    <div className='fs20 ffps h28' style={{ fontWeight: '600' }}>风险决策引擎</div>
                    <div className='mt8 fs14 c888888 h40 w221'>支持多租户接入的可视化策略配置平台</div>
                    <div className='mt20 df'>
                      <Button className='w100 h40 br8' style={{ fontWeight: '500' }}
                        onClick={() => {
                          window.open('http://tenant.risk.ctripcorp.com/')
                        }}
                      >管理平台</Button>
                      <Button className='w100 h40 br8 ml16' style={{ fontWeight: '500' }}
                        onClick={() => {
                          window.open('http://nse.risk.ctripcorp.com/')
                        }}
                      >策略平台</Button>
                    </div>
                  </div>
                </div>

              </div>
            </div>
            {/* 版权 */}
            <div className='tac mb8 c888888'>Coryright @2025 The Project By RISK ctripcorp.com. All Rights Reserved</div>
          </div>
        </div>
      </div>
    )
  }
}

function mapStateToProps(state) {
  const {
    enumList: { demandStateSelect },
    userInfo,
  } = state
  return { demandStateSelect, userInfo }
}
export default connect(mapStateToProps)(IndexPage)
