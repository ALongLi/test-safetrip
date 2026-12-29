import { useRef, useState } from 'react'
import { EyeInvisibleOutlined, EyeOutlined, PlusOutlined } from '@ant-design/icons'
import { ModalForm, ProFormText } from '@ant-design/pro-form'
import { Badge, Button, Form, message, Popconfirm } from 'antd'
import ProTable from 'csr!@ant-design/pro-table'
import dayjs from 'dayjs'
import AuthWrapper from '@/components/AuthWrapper'
import {
  deleteTokenConfig,
  enableTokenConfig,
  offlineTokenConfig,
  queryTokenConfig,
  saveTokenConfig,
} from '@/services/token-config'

// 启用态的 status 值（后端字符串枚举）。默认值以后端为准，联调确认后调整。
// TODO: 联调确认后端启用态枚举字面量
export const ENABLED_STATUS = 'ENABLED'

// status 值 -> 圆点颜色（Badge status）。启用/停用可区分即可，未知值给默认色。
const statusColorMap = {
  [ENABLED_STATUS]: 'success', // 启用：绿色圆点
}

// 由 status 解析圆点颜色，未命中启用值则视为停用/其它
export function getStatusColor(status) {
  return statusColorMap[status] || 'default'
}

// 分页 + 关键词映射为后端参数（Req 1.3 / 2.2）
// pageNo 从 1 起，ProTable current 直接作为 pageNo（不再 current-1）
export function mapQueryParams(params) {
  const { current = 1, pageSize = 10, token } = params
  return {
    pageNo: current,
    pageSize,
    token: token?.trim() || undefined,
  }
}

// 后端响应归一化为 ProTable 结构（Req 1.4 / 1.5）
export function normalizeQueryResult(res) {
  const { code, body } = res || {}
  if (code == '0' && body) {
    return {
      data: body.data || [],
      total: body.totalCount ?? 0,
      success: true,
    }
  }
  return { data: [], total: 0, success: false }
}

// 提交字段白名单：前端只提交 token（编辑附带 id），不含 status 与审计字段（Req 3.3 / 3.5 / 3.6 / 4.3 / 4.5）
export function buildSavePayload(values, record) {
  const payload = { token: values.token }
  if (record?.id != null) payload.id = record.id
  return payload
}

// 编辑回填：仅取 token（Req 4.2）
export function pickEditableFields(record) {
  return { token: record.token }
}

// 判定记录是否处于启用态
export function isEnabled(record) {
  return record?.status === ENABLED_STATUS
}

// 由当前记录状态解析应执行的动作：启用态 -> 'offline'，否则 -> 'enable'
export function resolveStatusAction(record) {
  return record?.status === ENABLED_STATUS ? 'offline' : 'enable'
}

// Token 脱敏：长度 <=8 全掩码，否则保留首尾各 4 位、中段以 * 替换（至少 4 个），同输入同输出
export function maskToken(token) {
  const s = String(token ?? '')
  if (s.length <= 8) return '*'.repeat(s.length)
  return `${s.slice(0, 4)}${'*'.repeat(Math.max(4, s.length - 8))}${s.slice(-4)}`
}

// Token 单元格：默认脱敏展示，点击图标在脱敏/明文间切换（纯前端，不发请求）（Req 7.1 / 7.2 / 7.3 / 7.4）
function TokenCell({ value }) {
  const [revealed, setRevealed] = useState(false)
  return (
    <span>
      {revealed ? value : maskToken(value)}
      <a onClick={() => setRevealed((v) => !v)} style={{ marginLeft: 8 }}>
        {revealed ? <EyeInvisibleOutlined /> : <EyeOutlined />}
      </a>
    </span>
  )
}

function TokenConfig({ goto }) {
  const [modalForm] = Form.useForm()

  const [operType, setOperType] = useState('add')
  const [visible, setVisible] = useState(false)
  const [currentRecord, setCurrentRecord] = useState(null)

  const actionRef = useRef()

  const openAddModal = () => {
    setOperType('add')
    setCurrentRecord(null)
    modalForm.resetFields()
    setVisible(true)
  }

  const openEditModal = (record) => {
    setOperType('edit')
    setCurrentRecord(record)
    modalForm.setFieldsValue(pickEditableFields(record))
    setVisible(true)
  }

  const closeModal = () => {
    setVisible(false)
    modalForm.resetFields()
  }

  const columns = [
    {
      title: 'Token',
      dataIndex: 'token',
      hideInTable: true,
      valueType: 'text',
    },
    {
      title: 'Token',
      dataIndex: 'token',
      hideInSearch: true,
      render: (_, record) => <TokenCell value={record.token} />,
    },
    {
      title: '状态',
      dataIndex: 'status',
      hideInSearch: true,
      render: (_, record) => (
        <Badge status={getStatusColor(record.status)} text={record.statusLabel} />
      ),
    },
    {
      title: '创建人',
      dataIndex: 'createUserName',
      hideInSearch: true,
    },
    {
      title: '创建时间',
      dataIndex: 'createAt',
      hideInSearch: true,
      render: (_, record) =>
        record.createAt ? dayjs(record.createAt).format('YYYY-MM-DD HH:mm:ss') : '-',
    },
    {
      title: '更新人',
      dataIndex: 'updateUserName',
      hideInSearch: true,
    },
    {
      title: '更新时间',
      dataIndex: 'updateAt',
      hideInSearch: true,
      render: (_, record) =>
        record.updateAt ? dayjs(record.updateAt).format('YYYY-MM-DD HH:mm:ss') : '-',
    },
    {
      title: '操作',
      key: 'option',
      valueType: 'option',
      fixed: 'right',
      render: (_, record) => [
        <AuthWrapper key="edit" auth="FP28580">
          <a onClick={() => openEditModal(record)}>编辑</a>
        </AuthWrapper>,
        <AuthWrapper key="toggle" auth="FP28580">
          <Popconfirm
            title={`确认${isEnabled(record) ? '停用' : '启用'}该 Token 吗?`}
            okText="确定"
            cancelText="取消"
            onConfirm={async () => {
              const action = resolveStatusAction(record)
              const { code } =
                action === 'offline'
                  ? await offlineTokenConfig(record.id)
                  : await enableTokenConfig(record.id)
              if (code == '0') {
                message.success('操作成功')
                actionRef.current.reload()
              }
            }}>
            <a>{isEnabled(record) ? '停用' : '启用'}</a>
          </Popconfirm>
        </AuthWrapper>,
        <AuthWrapper key="delete" auth="FP28580">
          <Popconfirm
            title="确认删除该 Token 吗?"
            okText="确定"
            cancelText="取消"
            onConfirm={async () => {
              const { code } = await deleteTokenConfig(record.id)
              if (code == '0') {
                message.success('删除成功')
                actionRef.current.reload()
              }
            }}>
            <a>删除</a>
          </Popconfirm>
        </AuthWrapper>,
      ],
    },
  ]

  return (
    <>
      <ProTable
        rowKey="id"
        actionRef={actionRef}
        columns={columns}
        options={{ setting: true, fullScreen: true, reload: true }}
        search={{ labelWidth: 'auto', defaultCollapsed: false }}
        request={async (params) => {
          const res = await queryTokenConfig(mapQueryParams(params))
          return normalizeQueryResult(res)
        }}
        toolBarRender={() => [
          <AuthWrapper key="add" auth="FP28580">
            <Button type="primary" icon={<PlusOutlined />} onClick={openAddModal}>
              新建
            </Button>
          </AuthWrapper>,
        ]}
      />
      <ModalForm
        title={operType === 'add' ? '新建 Token' : '编辑 Token'}
        open={visible}
        form={modalForm}
        layout="horizontal"
        labelAlign="right"
        autoFocusFirstInput
        modalProps={{ onCancel: closeModal, destroyOnClose: true }}
        onFinish={async (values) => {
          const payload = buildSavePayload(values, currentRecord)
          const { code } = await saveTokenConfig(payload)
          if (code == '0') {
            message.success('操作成功')
            closeModal()
            actionRef.current.reload()
            return true
          }
          return false
        }}>
        <ProFormText
          name="token"
          label="Token 值"
          rules={[{ required: true, whitespace: true, message: 'Token 值不能为空' }]}
        />
      </ModalForm>
    </>
  )
}

export default TokenConfig
