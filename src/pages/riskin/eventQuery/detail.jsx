import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import { NfesContext } from '@ctrip/nfes'
import Detail from '@/views/riskin/eventQuery/detail'
import MyHocPage from '@/components/MyHocPage'

@MyHocPage
export default class Index extends BasePage {
    static menuRule = ['FP37125']  //菜单权限所用字段
    static isForceCsr = true
    constructor(props) {
        super(props)
    }

    async getInitialState(context) {
        const query = context?.query
        return {
            query
        }
    }

    render() {
        const { query } = this.state
        return (
            <>
                <NfesContext.Consumer>{({ goto }) => <Detail goto={goto} query={query} />}</NfesContext.Consumer>
            </>
        )
    }
}
