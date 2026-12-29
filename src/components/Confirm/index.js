import { Modal, Button, Space } from 'antd';
import { ExclamationCircleOutlined } from '@ant-design/icons';

const { confirm,warning } = Modal;

import './index.scss'

export const  ConfirmView=(props)=>{
    confirm({
      title:props.title,
      icon: <ExclamationCircleOutlined />,
      content:props.content,
      cancelText:'取消',
      okText:'确定',
      onOk() {
        console.log('OK');
        props.onOk && props.onOk()
      },
      onCancel() {
        console.log('Cancel');
        props.onCancel && props.onCancel()
      },
    });
}

export const WarningView=(props)=>{
    warning({
        className:'warining_detail',
        title: props.title,
        content: props.content,
        closable:true
      });
}