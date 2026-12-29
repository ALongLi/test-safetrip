import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import { NfesContext } from '@ctrip/nfes'
import EventDispatch from '@/views/riskin/eventDispatch'
import MyHocPage from '@/components/MyHocPage'

@MyHocPage
export default class Index extends BasePage {
    static menuRule = ['FP41613'] //菜单权限所用字段

    constructor(props) {
        super(props)
    }
    static isForceCsr = true

    render() {
        return (
            <>
                <NfesContext.Consumer>{({ goto }) => <EventDispatch goto={goto} />}</NfesContext.Consumer>
            </>
        )
    }
} 