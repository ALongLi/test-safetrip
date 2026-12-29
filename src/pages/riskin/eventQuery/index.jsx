import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import { NfesContext } from '@ctrip/nfes'
import EventQuery from '@/views/riskin/eventQuery/index'
import MyHocPage from '@/components/MyHocPage'

@MyHocPage
export default class Index extends BasePage {
    static menuRule = ['FP37125'] //菜单权限所用字段
    static isForceCsr = true
    constructor(props) {
        super(props)
    }


    render() {
        return (
            <>
                <NfesContext.Consumer>{({ goto }) => <EventQuery goto={goto} />}</NfesContext.Consumer>
            </>
        )
    }
}
