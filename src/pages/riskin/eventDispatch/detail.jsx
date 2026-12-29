import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
import { NfesContext } from '@ctrip/nfes'
import EventDispatchDetail from '@/views/riskin/eventDispatch/detail'
import MyHocPage from '@/components/MyHocPage'

@MyHocPage
export default class Detail extends BasePage {
    static menuRule = ['FP41613'] //菜单权限所用字段

    constructor(props) {
        super(props)
    }
    static isForceCsr = true

    render() {
        return (
            <>
                <NfesContext.Consumer>{({ goto }) => <EventDispatchDetail goto={goto} />}</NfesContext.Consumer>
            </>
        )
    }
} 