import React, { useEffect, useRef, useState } from 'react'
import { ProFormText, ProFormSelect, ProFormDependency } from '@ant-design/pro-form'
import { Card, message } from 'antd'
import { getCpList, getServiceCodeEnum, getServiceOwner } from '@/services/eventConfig'
import { getProdRequestNo, syncRiskLabelContract } from '@/services/contract'
import { serviceEnum } from '@/config/eventConfigEnum'

const layout = {
  labelCol: {
    flex: '120px',
  },
}

const RiskInCard = ({ action, tenantEnum }) => {
  const [serviceCodeEnum, setServiceCodeEnum] = useState([])
  const [riskLabelList, setRiskLableList] = useState([])
  // 记录用户是否手动修改过服务编码
  const isServiceEncodeModifiedRef = useRef(false)
  // __isInitial存在则不可编辑
  const isEditAndInitialized = action.getCurrentRowData().__isInitial
  console.log('🚀 ~ RiskInCard ~ isEditAndInitialized:', isEditAndInitialized)

  const changeService = async (serviceName) => {
    action.setCurrentRowData({
      serviceCode: '',
      serviceContractOwnerValue: [],
      serviceEncode: '',
    })
    serviceName == 'tenant_risk' ? action.setCurrentRowData({ extParams: '' }) : null

    if (['hotel', 'risk', 'risk_label','infosec', 'userprofile'].includes(serviceName)) {
      const { code, body, message: msg } = await getServiceCodeEnum({ serviceName })
      code == '0' ? setServiceCodeEnum(body) : message.info(msg)
    }

    // 重置修改标记
    isServiceEncodeModifiedRef.current = false
  }

  // 处理服务编码变化
  const handleServiceEncodeChange = (value) => {
    isServiceEncodeModifiedRef.current = !!value
  }

  // 更新服务编码（当接入点变化且用户未手动修改时）
  const updateServiceEncode = (val) => {
    // 编辑模式且初始服务编码存在时，禁止自动更新
    if (isEditAndInitialized) return
    if (!isServiceEncodeModifiedRef.current) {
      action.setCurrentRowData({ serviceEncode: val })
    }
  }

  // 服务编码验证规则
  const serviceEncodeRules = [
    { required: true, message: '请输入服务编码' },
    {
      pattern: /^[a-zA-Z0-9_]+$/,
      message: '服务编码只能包含字母、数字和下划线',
    },
  ]

  return (
    <Card style={{ width: '700px', marginBottom: '8px' }}>
      <ProFormSelect
        showSearch
        name="serviceName"
        key="serviceName"
        label="接入服务"
        {...layout}
        width="lg"
        valueEnum={serviceEnum}
        rules={[{ required: true }]}
        onChange={(e) => changeService(e)}
        disabled={isEditAndInitialized} // 编辑模式且初始服务编码存在时禁用
      />
      <ProFormDependency name={['serviceName']}>
        {({ serviceName }) => {
          switch (serviceName) {
            case 'tenant_risk': // 风控引擎平台
              return (
                <>
                  <ProFormSelect
                    showSearch
                    name="extParams"
                    {...layout}
                    label="租户编码"
                    width="lg"
                    options={tenantEnum}
                    rules={[{ required: true }]}
                    disabled={isEditAndInitialized} // 编辑模式且初始服务编码存在时禁用
                  />
                  <ProFormSelect
                    showSearch
                    name="serviceCode"
                    {...layout}
                    label="接入点"
                    width="lg"
                    dependencies={['extParams']}
                    request={async ({ extParams }) => {
                      const { code, body } = await getCpList({ tenant: extParams })
                      return body || []
                    }}
                    rules={[{ required: true }]}
                    onChange={async (val) => {
                      updateServiceEncode(val) // 更新服务编码
                      const res = await getServiceOwner({ serviceName, serviceCode: val })
                      if (res.code == '0' && res.body?.length > 0) {
                        const ownerVal = res.body.map((item) => item.label)
                        action.setCurrentRowData({ serviceContractOwnerValue: ownerVal })
                      } else {
                        action.setCurrentRowData({ serviceContractOwnerValue: [] })
                      }
                    }}
                    disabled={isEditAndInitialized} // 编辑模式且初始服务编码存在时禁用
                  />
                  {/* 新增服务编码字段 */}
                  <ProFormText
                    name="serviceEncode"
                    label="服务编码"
                    {...layout}
                    width="lg"
                    rules={serviceEncodeRules}
                    onChange={(e) => handleServiceEncodeChange(e.target.value)}
                    disabled={isEditAndInitialized} // 编辑模式且初始服务编码存在时禁用
                  />
                  <ProFormSelect
                    name="serviceContractOwnerValue"
                    label="接入服务负责人"
                    width="lg"
                    mode="multiple"
                    disabled={true}
                  />
                </>
              )
            case 'risk_label':
              return (
                <>
                  <ProFormSelect
                    name="serviceCode"
                    label="请求编号"
                    {...layout}
                    rules={[{ required: true }]}
                    options={serviceCodeEnum}
                    width="lg"
                    onChange={async (val) => {
                      updateServiceEncode(val) // 更新服务编码
                      const res = await getServiceOwner({ serviceName, serviceCode: val })
                      if (res.code == '0' && res.body?.length > 0) {
                        const ownerVal = res.body.map((item) => item.label)
                        action.setCurrentRowData({ serviceContractOwnerValue: ownerVal })
                      } else {
                        action.setCurrentRowData({ serviceContractOwnerValue: [] })
                      }
                    }}
                    disabled={isEditAndInitialized} // 编辑模式且初始服务编码存在时禁用
                  />
                  <ProFormText
                    name="serviceEncode"
                    label="服务编码"
                    {...layout}
                    width="lg"
                    rules={serviceEncodeRules}
                    onChange={(e) => handleServiceEncodeChange(e.target.value)}
                    disabled={isEditAndInitialized} // 编辑模式且初始服务编码存在时禁用
                  />
                  <ProFormSelect
                    name="serviceContractOwnerValue"
                    label="接入服务负责人"
                    width="lg"
                    mode="multiple"
                    disabled={true}
                  />
                </>
              )

            case 'risk': // 反欺诈平台
              return (
                <>
                  <ProFormSelect
                    showSearch
                    name="serviceCode"
                    {...layout}
                    label="接入点"
                    width="lg"
                    options={serviceCodeEnum}
                    onChange={async (val) => {
                      updateServiceEncode(val) // 更新服务编码
                      const res = await getServiceOwner({ serviceName, serviceCode: val })
                      if (res.code == '0' && res.body?.length > 0) {
                        const ownerVal = res.body.map((item) => item.label)
                        action.setCurrentRowData({ serviceContractOwnerValue: ownerVal })
                      } else {
                        action.setCurrentRowData({ serviceContractOwnerValue: [] })
                      }
                    }}
                    disabled={isEditAndInitialized} // 编辑模式且初始服务编码存在时禁用
                  />
                  {/* 新增服务编码字段 */}
                  <ProFormText
                    name="serviceEncode"
                    label="服务编码"
                    {...layout}
                    width="lg"
                    rules={serviceEncodeRules}
                    onChange={(e) => handleServiceEncodeChange(e.target.value)}
                    disabled={isEditAndInitialized} // 编辑模式且初始服务编码存在时禁用
                  />
                  <ProFormSelect
                    name="serviceContractOwnerValue"
                    label="接入服务负责人"
                    width="lg"
                    mode="multiple"
                    disabled={true}
                  />
                </>
              )
            case 'hotel': // 酒店风控
              return (
                <>
                  <ProFormSelect
                    options={serviceCodeEnum}
                    showSearch
                    name="serviceCode"
                    {...layout}
                    label="接入点"
                    width="lg"
                    rules={[{ required: true }]}
                    onChange={async (val) => {
                      updateServiceEncode(val) // 更新服务编码
                      const res = await getServiceOwner({ serviceName, serviceCode: val })
                      if (res.code == '0' && res.body?.length > 0) {
                        const ownerVal = res.body.map((item) => item.label)
                        action.setCurrentRowData({ serviceContractOwnerValue: ownerVal })
                      } else {
                        action.setCurrentRowData({ serviceContractOwnerValue: [] })
                      }
                    }}
                    disabled={isEditAndInitialized} // 编辑模式且初始服务编码存在时禁用
                  />
                  {/* 新增服务编码字段 */}
                  <ProFormText
                    name="serviceEncode"
                    label="服务编码"
                    {...layout}
                    width="lg"
                    rules={serviceEncodeRules}
                    onChange={(e) => handleServiceEncodeChange(e.target.value)}
                    disabled={isEditAndInitialized} // 编辑模式且初始服务编码存在时禁用
                  />
                  <ProFormSelect
                    name="serviceContractOwnerValue"
                    label="接入服务负责人"
                    width="lg"
                    mode="multiple"
                    disabled={true}
                  />
                </>
              )
            case 'infosec': // 信安
              return (
                <>
                  <ProFormSelect
                    options={serviceCodeEnum}
                    name="serviceCode"
                    {...layout}
                    label="业务名称"
                    width="lg"
                    rules={[{ required: true }]}
                    onChange={async (val) => {
                      updateServiceEncode(val) // 更新服务编码
                      const res = await getServiceOwner({ serviceName, serviceCode: val })
                      if (res.code == '0' && res.body?.length > 0) {
                        const ownerVal = res.body.map((item) => item.label)
                        action.setCurrentRowData({ serviceContractOwnerValue: ownerVal })
                      } else {
                        action.setCurrentRowData({ serviceContractOwnerValue: [] })
                      }
                    }}
                    disabled={isEditAndInitialized} // 编辑模式且初始服务编码存在时禁用
                  />
                  {/* 新增服务编码字段 */}
                  <ProFormText
                    name="serviceEncode"
                    label="服务编码"
                    {...layout}
                    width="lg"
                    rules={serviceEncodeRules}
                    onChange={(e) => handleServiceEncodeChange(e.target.value)}
                    disabled={isEditAndInitialized} // 编辑模式且初始服务编码存在时禁用
                  />
                  <ProFormSelect
                    name="serviceContractOwnerValue"
                    label="接入服务负责人"
                    width="lg"
                    mode="multiple"
                    disabled={true}
                  />
                </>
              )
            case 'userprofile': // 神农
              return (
                <>
                  <ProFormSelect
                    options={serviceCodeEnum}
                    name="serviceCode"
                    {...layout}
                    label="业务名称"
                    width="lg"
                    rules={[{ required: true }]}
                    onChange={async (val) => {
                      updateServiceEncode(val) // 更新服务编码
                      const res = await getServiceOwner({ serviceName, serviceCode: val })
                      if (res.code == '0' && res.body?.length > 0) {
                        const ownerVal = res.body.map((item) => item.label)
                        action.setCurrentRowData({ serviceContractOwnerValue: ownerVal })
                      } else {
                        action.setCurrentRowData({ serviceContractOwnerValue: [] })
                      }
                    }}
                    disabled={isEditAndInitialized} // 编辑模式且初始服务编码存在时禁用
                  />
                  {/* 新增服务编码字段 */}
                  <ProFormText
                    name="serviceEncode"
                    label="服务编码"
                    {...layout}
                    width="lg"
                    rules={serviceEncodeRules}
                    onChange={(e) => handleServiceEncodeChange(e.target.value)}
                    disabled={isEditAndInitialized} // 编辑模式且初始服务编码存在时禁用
                  />
                  <ProFormSelect
                    name="serviceContractOwnerValue"
                    label="接入服务负责人"
                    width="lg"
                    mode="multiple"
                    disabled={true}
                  />
                </>
              )
          }
        }}
      </ProFormDependency>
    </Card>
  )
}

export default RiskInCard
