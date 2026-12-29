import MyHocPage from '@/components/MyHocPage'
import TableList from '@/views/system/IntelligenceConfig'
import { NfesContext } from '@ctrip/nfes'
import { BasePage } from '@ctrip/nfes-mvc/lib'

@MyHocPage
export default class Index extends BasePage {
  static menuRule = ['FP37541'] //菜单权限所用字段

  constructor(props) {
    super(props)
  }
  static isForceCsr = true
  componentDidMount() { }

  render() {
    return (
      <>
        <NfesContext.Consumer>
          {({ goto }) => <TableList goto={goto}></TableList>}
        </NfesContext.Consumer>
      </>
    )
  }
}
