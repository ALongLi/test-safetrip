import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import { ReadOutlined } from '@ant-design/icons'
import './index.ctc.css'
import './index.scss'

import { getQconfig } from '@/services/common'

const DEFAULT_JOURNAL_LIST = [
  // {
  //   title: '风险委员会期刊第一期',
  //   url: 'https://pages.ares.ctripcorp.com/risk/tools/risk_journal_first.pdf',
  // },
  // {
  //   title: '风险委员会期刊第二期',
  //   url: 'https://pages.ares.ctripcorp.com/risk/tools/risk_journal_second.pdf',
  // },
  // {
  //   title: '风险委员会期刊第三期',
  //   url: 'https://pages.ares.ctripcorp.com/risk/tools/risk_journal_third.pdf',
  // },
  // {
  //   title: '风险委员会期刊第四期',
  //   url: 'https://pages.ares.ctripcorp.com/risk/tools/risk_journal_fourth.pdf',
  // },
  // {
  //   title: '风险委员会期刊第五期',
  //   url: 'https://pages.ares.ctripcorp.com/risk/tools/risk_journal_fifth.pdf',
  // },
  // {
  //   title: '风险委员会期刊第六期',
  //   url: 'https://pages.ares.ctripcorp.com/risk/tools/risk_journal_sixth.pdf',
  // },
  // {
  //   title: '风险委员会期刊第七期',
  //   url: 'https://pages.ares.ctripcorp.com/risk/tools/risk_journal_seven.pdf',
  // },
]

class IndexPage extends BasePage {
  static isForceCsr = true
  state = {
    journalDetail: {}
  }

  async getInitialState(context) {
    let list = DEFAULT_JOURNAL_LIST
    try {
      const journalRes = await getQconfig('journal_config')
      if (journalRes && journalRes.data) {
        try {
          const parsed = JSON.parse(journalRes.data)
          if (parsed && parsed.list) {
            list = parsed.list
          }
        } catch (e) {
          console.log('parse journal config error', e)
        }
      }
    } catch (e) {
      console.log('load journal config error', e)
    }

    const journalDetail = {}
    list.forEach((item, index) => {
      const id = `journal_${index + 1}`
      journalDetail[id] = {
        ...item,
        id
      }
    })

    let currentId = context.query.id || 'journal_1'
    return {
      currentId,
      journalDetail
    }
  }

  render() {
    const { currentId, journalDetail } = this.state
    const currentJournal = journalDetail[currentId] || {}

    return (
      <div className="journal_container df">
        <div className="journal_list w220 bgcFFFFFF mr10">
          <div className="h50 lh50 pl10 fs14 fwb">
            <ReadOutlined className="mr10" />
            <span>风险委员会期刊</span>
          </div>
          {Object.values(journalDetail).map(item => {
            return (
              <div
                key={item.id}
                className="menu_item h40 lh40 pl40"
                onClick={() => {
                  this.setState({
                    currentId: item.id
                  })
                }}
                style={currentId == item.id ? { background: '#E6F4FF', color: '#1677FF' } : null}>
                {item.title}
              </div>
            )
          })}
        </div>

        <div className="journal_content p24 pt10">
          <div className="fs20 fwb mb10">{currentJournal.title}</div>
          <div className="br8 w100b  h95b bgcFFFFFF p30">
            <iframe
              src={currentJournal.url}
              frameBorder="0"
              width="100%"
              height="100%"
              loading="eager"
            />
          </div>
        </div>
      </div>
    )
  }

}
export default IndexPage