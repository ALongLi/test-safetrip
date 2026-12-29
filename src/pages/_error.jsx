import React from 'react';
import { BasePage, Link } from '@ctrip/nfes'
import { Button } from 'antd';

export default class NoFoundPage extends BasePage {
  render() {
    return (
      <div
        style={{
          height: '100vh',
          padding: 80,
          textAlign: 'center',
        }}>
        <img src="https://gw.alipayobjects.com/zos/antfincdn/wsE2Pw%243%26L/noFound.svg" alt="404" />
        <br />
        <br />
        <h1>404</h1>
        <p>您访问的页面不存在</p>
        <Button type="primary" onClick={() => this.redirect('/')}>
          回到首页
        </Button>
      </div>
    )
  }
}