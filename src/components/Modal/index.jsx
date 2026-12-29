import React, { useState,Component } from 'react';
import { Modal, Button } from 'antd';
// import {UserContext} from '@/components/MyBasePage'

import './index.scss'



const MyModalRef=React.createRef()
 class  MyModal extends Component{
    constructor(props) {
        super(props);
        let _isShow=props.isShow || false;
        this.state = { isShow:_isShow };    
    }
    componentDidMount(){
        // console.log(this.context)
    }
    show = () => {
        this.setState({ isShow: true });
    }

    hide = () => {
        this.setState({ isShow: false });
    }
    onClose = (event) => {
        event.stopPropagation()
         if (this.props.onClose) this.props.onClose();
         this.hide();
    }
    onOk=(event)=>{
      event.stopPropagation()
      if (this.props.onOk) this.props.onOk();
    }
    render() {
      const {title,isShow}=this.props
    return <>
      <Modal title={title} visible={this.state.isShow}  onCancel={this.hide} onOk={this.onOk} >
        {
            this.props.children
        }
      </Modal>
     </>
    };
}
// MyModal.contextType=UserContext

export default MyModal


