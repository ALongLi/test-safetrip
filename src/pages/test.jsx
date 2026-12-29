import React from 'react'
import { BasePage } from '@ctrip/nfes-mvc/lib'
class Test extends BasePage {
  async getInitialState(context) {
    console.log('ctx.req11111------',context.req.protocol)
    return {}
  }
  constructor(props) {
    super(props)
  }
  render() {
    return <div>111111</div>
  }
}
export default Test
