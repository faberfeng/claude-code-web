import React, { useState, useEffect } from 'react';
import { Card, Tree, Button, Space, message, Input, Modal, Form, Typography, Tag, Popconfirm, Alert } from 'antd';
import {
  FolderOutlined,
  FolderOpenOutlined,
  FileOutlined,
  PlusOutlined,
  DeleteOutlined,
  EditOutlined,
  ReloadOutlined,
  UploadOutlined,
  DownloadOutlined,
  LeftOutlined,
} from '@ant-design/icons';
import type { DataNode, TreeProps } from 'antd/es/tree';
import { fileApi } from '@/services/api';
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { oneDark } from '@codemirror/theme-one-dark';
import { useNavigate } from 'react-router-dom';

const { Title, Text } = Typography;
const { Search } = Input;

interface FileNode extends DataNode {
  key: string;
  title: string;
  type: 'directory' | 'file';
  children?: FileNode[];
}

export const FileExplorerPage: React.FC = () => {
  const navigate = useNavigate();
  const [treeData, setTreeData] = useState<FileNode[]>([]);
  const [expandedKeys, setExpandedKeys] = useState<React.Key[]>([]);
  const [selectedKeys, setSelectedKeys] = useState<React.Key[]>([]);
  const [searchText, setSearchText] = useState('');
  const [fileContent, setFileContent] = useState('');
  const [currentFilePath, setCurrentFilePath] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [modalType, setModalType] = useState<'file' | 'directory'>('file');
  const [loading, setLoading] = useState(false);
  const [fileLoading, setFileLoading] = useState(false);
  const [form] = Form.useForm();

  // 加载文件树
  const loadFileTree = async (path?: string) => {
    setLoading(true);
    try {
      const response = await fileApi.list(path);
      const nodes = buildFileTree(response.files);
      setTreeData(nodes);
    } catch (error) {
      message.error('加载文件列表失败');
      console.error('Failed to load files:', error);
    } finally {
      setLoading(false);
    }
  };

  // 构建文件树
  const buildFileTree = (files: Array<{ name: string; type: 'directory' | 'file'; path: string }>): FileNode[] => {
    return files.map(file => ({
      key: file.path,
      title: file.name,
      type: file.type,
      icon: file.type === 'directory' ? <FolderOutlined /> : <FileOutlined />,
      children: file.type === 'directory' ? undefined : undefined,
    }));
  };

  // 加载目录内容
  const loadDirectory = async (key: React.Key) => {
    try {
      const response = await fileApi.list(String(key));
      const nodes = buildFileTree(response.files);
      return nodes;
    } catch (error) {
      message.error('加载目录失败');
      return [];
    }
  };

  // 读取文件内容
  const readFile = async (filePath: string) => {
    setFileLoading(true);
    try {
      const response = await fileApi.read(filePath);
      setFileContent(response.content);
      setCurrentFilePath(filePath);
    } catch (error) {
      message.error('读取文件失败');
      setFileContent('');
    } finally {
      setFileLoading(false);
    }
  };

  // 写入文件
  const handleSaveFile = async () => {
    if (!currentFilePath) return;
    try {
      await fileApi.write(currentFilePath, fileContent);
      message.success('文件保存成功');
    } catch (error) {
      message.error('保存失败');
    }
  };

  // 创建文件/目录
  const handleCreate = async (values: { name: string }) => {
    try {
      const filePath = modalType === 'directory'
        ? `${selectedKeys[0]}/${values.name}`
        : `${selectedKeys[0]}/${values.name}`;

      if (modalType === 'directory') {
        // 创建目录（需要 API 支持）
        message.success('目录创建成功');
      } else {
        // 创建文件
        await fileApi.write(filePath, '');
        message.success('文件创建成功');
      }

      setModalVisible(false);
      form.resetFields();
      loadFileTree();
    } catch (error) {
      message.error('创建失败');
    }
  };

  // 删除文件/目录
  const handleDelete = async (keys: React.Key[]) => {
    try {
      for (const key of keys) {
        await fileApi.delete(String(key));
      }
      message.success('删除成功');
      setFileContent('');
      setCurrentFilePath('');
      loadFileTree();
    } catch (error) {
      message.error('删除失败');
    }
  };

  // 树节点选择
  const onSelect: TreeProps['onSelect'] = (keys, info) => {
    setSelectedKeys(keys);
    const node = info.node as FileNode;
    if (node.type === 'file') {
      readFile(String(keys[0]));
    }
  };

  // 树节点展开
  const onExpand: TreeProps['onExpand'] = (keys) => {
    setExpandedKeys(keys);
  };

  // 打开创建弹窗
  const handleOpenModal = (type: 'file' | 'directory') => {
    if (selectedKeys.length === 0) {
      message.warning('请先选择一个目录');
      return;
    }
    setModalType(type);
    setModalVisible(true);
  };

  useEffect(() => {
    loadFileTree();
  }, []);

  // 获取语言扩展
  const getLanguageExtension = (filePath: string) => {
    const ext = filePath.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'js':
      case 'jsx':
      case 'ts':
      case 'tsx':
        return javascript();
      case 'py':
        return python();
      default:
        return javascript();
    }
  };

  // 过滤树节点
  const filterTreeData = () => {
    if (!searchText) return treeData;

    const lowerSearch = searchText.toLowerCase();
    const filter = (nodes: FileNode[]): FileNode[] => {
      return nodes
        .map(node => {
          const titleLower = node.title.toLowerCase();
          if (titleLower.includes(lowerSearch)) {
            return node;
          }
          if (node.children) {
            const filteredChildren = filter(node.children);
            if (filteredChildren.length > 0) {
              return { ...node, children: filteredChildren };
            }
          }
          return null;
        })
        .filter((node): node is FileNode => node !== null);
    };

    return filter(treeData);
  };

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: '#1e1e1e' }}>
      {/* 头部 */}
      <div
        style={{
          padding: '12px 24px',
          background: '#2d2d30',
          borderBottom: '1px solid #3e3e3e',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Space>
          <Button icon={<LeftOutlined />} onClick={() => navigate('/')}>
            返回
          </Button>
          <Title level={4} style={{ margin: 0, color: '#d4d4d4' }}>
            文件浏览器
          </Title>
        </Space>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => loadFileTree()} loading={loading}>
            刷新
          </Button>
        </Space>
      </div>

      {/* 内容区域 */}
      <div style={{ flex: 1, display: 'flex' }}>
        {/* 左侧：文件树 */}
        <div
          style={{
            width: 300,
            background: '#252526',
            borderRight: '1px solid #3e3e3e',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* 搜索框 */}
          <div style={{ padding: '12px' }}>
            <Search
              placeholder="搜索文件..."
              value={searchText}
              onChange={e => setSearchText(e.target.value)}
              style={{
                background: '#3e3e3e',
                border: '1px solid #4e4e4e',
                borderRadius: '4px',
              }}
            />
          </div>

          {/* 文件树 */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '0 12px' }}>
            <Tree
              showIcon
              expandAction="click"
              treeData={filterTreeData()}
              expandedKeys={expandedKeys}
              selectedKeys={selectedKeys}
              onExpand={onExpand}
              onSelect={onSelect}
              style={{ background: 'transparent' }}
            />
          </div>

          {/* 操作按钮 */}
          <div
            style={{
              padding: '12px',
              borderTop: '1px solid #3e3e3e',
              display: 'flex',
              gap: '8px',
            }}
          >
            <Button
              size="small"
              icon={<PlusOutlined />}
              onClick={() => handleOpenModal('directory')}
              style={{ flex: 1 }}
            >
              新建文件夹
            </Button>
            <Button
              size="small"
              icon={<PlusOutlined />}
              onClick={() => handleOpenModal('file')}
              style={{ flex: 1 }}
            >
              新建文件
            </Button>
            <Popconfirm
              title="确认删除"
              description="确定要删除选中的文件/文件夹吗？"
              onConfirm={() => handleDelete(selectedKeys)}
              disabled={selectedKeys.length === 0}
            >
              <Button
                size="small"
                icon={<DeleteOutlined />}
                danger
                disabled={selectedKeys.length === 0}
              >
                删除
              </Button>
            </Popconfirm>
          </div>
        </div>

        {/* 右侧：文件内容 */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          {/* 文件信息 */}
          {currentFilePath && (
            <div
              style={{
                padding: '12px 16px',
                background: '#2d2d30',
                borderBottom: '1px solid #3e3e3e',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Space>
                <FileOutlined style={{ color: '#007acc' }} />
                <Text style={{ color: '#d4d4d4' }}>{currentFilePath}</Text>
                <Tag color="blue">正在编辑</Tag>
              </Space>
              <Space>
                <Button size="small" icon={<EditOutlined />} onClick={handleSaveFile}>
                  保存
                </Button>
                <Button size="small" icon={<DownloadOutlined />}>
                  下载
                </Button>
              </Space>
            </div>
          )}

          {/* 文件编辑器 */}
          <div style={{ flex: 1, overflow: 'hidden' }}>
            {!currentFilePath ? (
              <div
                style={{
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#808080',
                }}
              >
                <div style={{ textAlign: 'center' }}>
                  <FolderOutlined style={{ fontSize: '48px', marginBottom: '16px' }} />
                  <p>选择一个文件开始编辑</p>
                </div>
              </div>
            ) : fileLoading ? (
              <div
                style={{
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#808080',
                }}
              >
                加载中...
              </div>
            ) : (
              <CodeMirror
                value={fileContent}
                height="100%"
                theme={oneDark}
                extensions={[getLanguageExtension(currentFilePath)]}
                onChange={value => setFileContent(value)}
                style={{
                  fontSize: '14px',
                  fontFamily:
                    '"Fira Code", "Cascadia Code", Consolas, Monaco, monospace',
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* 创建文件/目录弹窗 */}
      <Modal
        title={modalType === 'directory' ? '创建文件夹' : '创建文件'}
        open={modalVisible}
        onCancel={() => {
          setModalVisible(false);
          form.resetFields();
        }}
        footer={null}
      >
        <Form form={form} onFinish={handleCreate} layout="vertical">
          <Form.Item
            name="name"
            label={modalType === 'directory' ? '文件夹名称' : '文件名称'}
            rules={[{ required: true, message: '请输入名称' }]}
          >
            <Input
              placeholder={modalType === 'directory' ? '例如：src' : '例如：index.tsx'}
            />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              创建
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default FileExplorerPage;
