import React, { useState, useEffect } from 'react';
import { Card, Form, Input, Select, Button, Space, message, Tabs, Table, Modal, Popconfirm, Switch, Divider, Typography } from 'antd';
import {
  SaveOutlined,
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  ReloadOutlined,
  SettingOutlined,
  ApiOutlined,
  ControlOutlined,
  BellOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { getModels, createModel, updateModel, deleteModel, setDefaultModel, type ModelConfig } from '@/services/api';

const { Title, Text } = Typography;
const { Option } = Select;

export const SettingsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('model');
  const [models, setModels] = useState<ModelConfig[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingModel, setEditingModel] = useState<ModelConfig | null>(null);
  const [form] = Form.useForm();

  // 加载模型列表
  const loadModels = async () => {
    setLoading(true);
    try {
      const response = await getModels();
      setModels(response.models || []);
    } catch (error) {
      message.error('加载模型列表失败');
      console.error('Failed to load models:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadModels();
  }, []);

  // 打开添加模型弹窗
  const handleAddModel = () => {
    setEditingModel(null);
    form.resetFields();
    setModalVisible(true);
  };

  // 打开编辑模型弹窗
  const handleEditModel = (model: ModelConfig) => {
    setEditingModel(model);
    form.setFieldsValue(model);
    setModalVisible(true);
  };

  // 保存模型
  const handleSaveModel = async (values: any) => {
    try {
      if (editingModel) {
        await updateModel(editingModel.id, values);
        message.success('模型配置更新成功');
      } else {
        await createModel(values);
        message.success('模型配置创建成功');
      }
      setModalVisible(false);
      form.resetFields();
      loadModels();
    } catch (error) {
      message.error('保存失败');
      console.error('Failed to save model:', error);
    }
  };

  // 删除模型
  const handleDeleteModel = async (id: string) => {
    try {
      await deleteModel(id);
      message.success('模型配置已删除');
      loadModels();
    } catch (error) {
      message.error('删除失败');
    }
  };

  // 设置默认模型
  const handleSetDefault = async (id: string) => {
    try {
      await setDefaultModel(id);
      message.success('默认模型已更新');
      loadModels();
    } catch (error) {
      message.error('设置失败');
    }
  };

  // 模型表格列
  const modelColumns = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      render: (text: string, record: ModelConfig) => (
        <Space>
          <Text strong>{text}</Text>
          {record.isDefault && <span style={{ color: '#098658' }}>(默认)</span>}
        </Space>
      ),
    },
    {
      title: 'API 地址',
      dataIndex: 'baseUrl',
      key: 'baseUrl',
    },
    {
      title: '模型',
      dataIndex: 'model',
      key: 'model',
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      render: (text: string) => text || '-',
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: ModelConfig) => (
        <Space>
          {!record.isDefault && (
            <Button size="small" onClick={() => handleSetDefault(record.id)}>
              设为默认
            </Button>
          )}
          <Button size="small" icon={<EditOutlined />} onClick={() => handleEditModel(record)}>
            编辑
          </Button>
          <Popconfirm
            title="确认删除"
            description="确定要删除这个模型配置吗？"
            onConfirm={() => handleDeleteModel(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  // 表单项
  const modelFormItems = [
    {
      name: 'name',
      label: '名称',
      rules: [{ required: true, message: '请输入名称' }],
      children: <Input placeholder="例如：Claude GPT4" />,
    },
    {
      name: 'baseUrl',
      label: 'API 地址',
      rules: [{ required: true, message: '请输入 API 地址' }],
      children: <Input placeholder="例如：https://api.anthropic.com" />,
    },
    {
      name: 'apiKey',
      label: 'API Key',
      rules: [{ required: true, message: '请输入 API Key' }],
      children: <Input.Password placeholder="sk-..." />,
    },
    {
      name: 'model',
      label: '模型名称',
      rules: [{ required: true, message: '请输入模型名称' }],
      children: <Input placeholder="例如：claude-3-opus-20240229" />,
    },
    {
      name: 'description',
      label: '描述',
      rules: [],
      children: <Input.TextArea rows={2} placeholder="模型描述（可选）" />,
    },
    {
      name: 'isDefault',
      label: '设为默认',
      valuePropName: 'checked',
      rules: [],
      children: <Switch />,
    },
  ];

  return (
    <div style={{ padding: '24px', height: '100vh', overflowY: 'auto', background: '#1e1e1e' }}>
      <Title level={2} style={{ color: '#d4d4d4', marginBottom: '24px' }}>
        <SettingOutlined /> 设置
      </Title>

      <Card
        style={{
          background: '#2d2d30',
          border: '1px solid #3e3e3e',
          borderRadius: '4px',
        }}
      >
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            {
              key: 'model',
              label: (
                <span>
                  <ApiOutlined /> 模型配置
                </span>
              ),
              children: (
                <div>
                  <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between' }}>
                    <Text type="secondary">管理您的 AI 模型配置</Text>
                    <Space>
                      <Button icon={<ReloadOutlined />} onClick={loadModels}>
                        刷新
                      </Button>
                      <Button type="primary" icon={<PlusOutlined />} onClick={handleAddModel}>
                        添加模型
                      </Button>
                    </Space>
                  </div>

                  <Table
                    columns={modelColumns}
                    dataSource={models}
                    rowKey="id"
                    loading={loading}
                    pagination={false}
                    style={{ background: '#2d2d30' }}
                  />
                </div>
              ),
            },
            {
              key: 'general',
              label: (
                <span>
                  <ControlOutlined /> 通用设置
                </span>
              ),
              children: (
                <div>
                  <Form layout="vertical" size="large">
                    <Form.Item label="默认工作目录">
                      <Input placeholder="/path/to/workspace" />
                    </Form.Item>
                    <Form.Item label="主题偏好">
                      <Select defaultValue="dark">
                        <Option value="dark">暗色主题</Option>
                        <Option value="light">亮色主题</Option>
                      </Select>
                    </Form.Item>
                    <Form.Item label="语言">
                      <Select defaultValue="zh-CN">
                        <Option value="zh-CN">简体中文</Option>
                        <Option value="en-US">English</Option>
                      </Select>
                    </Form.Item>
                  </Form>
                </div>
              ),
            },
            {
              key: 'notification',
              label: (
                <span>
                  <BellOutlined /> 通知设置
                </span>
              ),
              children: (
                <div>
                  <Form layout="vertical" size="large">
                    <Form.Item label="启用通知" valuePropName="checked">
                      <Switch defaultChecked />
                    </Form.Item>
                    <Form.Item label="会话完成时通知" valuePropName="checked">
                      <Switch defaultChecked />
                    </Form.Item>
                    <Form.Item label="错误通知" valuePropName="checked">
                      <Switch defaultChecked />
                    </Form.Item>
                    <Form.Item label="通知声音" valuePropName="checked">
                      <Switch />
                    </Form.Item>
                  </Form>
                </div>
              ),
            },
            {
              key: 'performance',
              label: (
                <span>
                  <ThunderboltOutlined /> 性能优化
                </span>
              ),
              children: (
                <div>
                  <Form layout="vertical" size="large">
                    <Form.Item label="终端渲染模式">
                      <Select defaultValue="canvas">
                        <Option value="canvas">Canvas（推荐）</Option>
                        <Option value="dom">DOM</Option>
                      </Select>
                    </Form.Item>
                    <Form.Item label="最大历史记录行数">
                      <Input type="number" defaultValue={10000} />
                    </Form.Item>
                    <Form.Item label="自动清理会话（天）">
                      <Input type="number" defaultValue={7} />
                    </Form.Item>
                    <Form.Item label="启用缓存" valuePropName="checked">
                      <Switch defaultChecked />
                    </Form.Item>
                  </Form>
                </div>
              ),
            },
          ]}
        />
      </Card>

      {/* 添加/编辑模型弹窗 */}
      <Modal
        title={editingModel ? '编辑模型配置' : '添加模型配置'}
        open={modalVisible}
        onCancel={() => {
          setModalVisible(false);
          form.resetFields();
        }}
        footer={null}
        width={600}
        style={{ background: '#2d2d30' }}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSaveModel}
          size="large"
        >
          {modelFormItems.map(item => (
            <Form.Item
              key={item.name}
              name={item.name}
              label={item.label}
              rules={item.rules}
              valuePropName={item.valuePropName}
            >
              {item.children}
            </Form.Item>
          ))}
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" icon={<SaveOutlined />}>
                保存
              </Button>
              <Button onClick={() => setModalVisible(false)}>
                取消
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default SettingsPage;
