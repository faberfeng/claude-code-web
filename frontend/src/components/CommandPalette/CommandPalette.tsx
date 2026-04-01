import React, { useState, useEffect } from 'react';
import { Card, Badge, Typography, Collapse, Space, Empty, message, Input } from 'antd';
import { SearchOutlined, ThunderboltOutlined, CodeOutlined, FolderOutlined, SettingOutlined, BugOutlined, ApiOutlined } from '@ant-design/icons';
import { getCommands, executeCommand, type Command } from '@/services/api';

const { Text } = Typography;

interface CommandButtonProps {
  command: Command;
  onClick: (commandId: string) => void;
}

const CommandButton: React.FC<CommandButtonProps> = ({ command, onClick }) => {
  return (
    <Card
      size="small"
      hoverable
      onClick={() => onClick(command.id)}
      style={{
        marginBottom: '8px',
        background: '#2d2d30',
        border: '1px solid #3e3e3e',
        borderRadius: '4px',
      }}
      styles={{ body: { padding: '12px' } }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ flex: 1 }}>
          <Space size="small">
            {command.常用 && (
              <Badge
                count="常用"
                style={{
                  backgroundColor: '#007acc',
                  fontSize: '10px',
                  padding: '0 4px',
                  height: '18px',
                  lineHeight: '18px',
                }}
              />
            )}
            <Text strong style={{ color: '#d4d4d4' }}>
              {command.name}
            </Text>
          </Space>
          <div style={{ marginTop: '4px' }}>
            <Text type="secondary" style={{ fontSize: '12px' }}>
              {command.description}
            </Text>
          </div>
        </div>
      </div>
    </Card>
  );
};

interface CommandPaletteProps {
  sessionId: string;
  onCommandExecute?: (command: string) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ sessionId, onCommandExecute }) => {
  const [commands, setCommands] = useState<Record<string, Command[]>>({});
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');

  // 加载命令列表
  const loadCommands = async () => {
    setLoading(true);
    try {
      const response = await getCommands();
      setCommands(response.grouped || {});
      setCategories(response.categories || []);
    } catch (error) {
      message.error('加载命令列表失败');
      console.error('Failed to load commands:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCommands();
  }, []);

  // 过滤命令
  const getFilteredCommands = () => {
    if (!searchText) return commands;

    const filtered: Record<string, Command[]> = {};
    Object.entries(commands).forEach(([category, cmds]) => {
      const filteredCmds = cmds.filter(cmd =>
        cmd.name.toLowerCase().includes(searchText.toLowerCase()) ||
        cmd.description.toLowerCase().includes(searchText.toLowerCase())
      );
      if (filteredCmds.length > 0) {
        filtered[category] = filteredCmds;
      }
    });
    return filtered;
  };

  // 执行命令
  const handleExecuteCommand = async (commandId: string) => {
    try {
      const cmd = Object.values(commands).flat().find(c => c.id === commandId);
      if (cmd) {
        onCommandExecute?.(cmd.command);
      }
    } catch (error) {
      message.error('执行命令失败');
    }
  };

  // 获取分类图标
  const getCategoryIcon = (category: string) => {
    switch (category) {
      case '基础':
        return <SettingOutlined style={{ color: '#007acc' }} />;
      case '会话管理':
        return <ApiOutlined style={{ color: '#007acc' }} />;
      case '模型选择':
        return <CodeOutlined style={{ color: '#007acc' }} />;
      case '权限管理':
        return <BugOutlined style={{ color: '#007acc' }} />;
      case '工具管理':
        return <ThunderboltOutlined style={{ color: '#007acc' }} />;
      case '编辑相关':
        return <CodeOutlined style={{ color: '#007acc' }} />;
      case '诊断和调试':
        return <BugOutlined style={{ color: '#cd3131' }} />;
      default:
        return <ThunderboltOutlined style={{ color: '#007acc' }} />;
    }
  };

  const filteredCommands = getFilteredCommands();

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: '#1e1e1e',
      }}
    >
      {/* 头部 */}
      <div
        style={{
          padding: '16px',
          borderBottom: '1px solid #3e3e3e',
        }}
      >
        <Space direction="vertical" style={{ width: '100%' }} size="small">
          <Typography.Title level={5} style={{ margin: 0, color: '#d4d4d4' }}>
            <ThunderboltOutlined /> 指令快捷键
          </Typography.Title>
          <Input
            placeholder="搜索指令..."
            prefix={<SearchOutlined />}
            value={searchText}
            onChange={e => setSearchText(e.target.value)}
            style={{
              background: '#3e3e3e',
              border: '1px solid #4e4e4e',
              borderRadius: '4px',
              color: '#d4d4d4',
            }}
          />
        </Space>
      </div>

      {/* 命令列表 */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px',
        }}
      >
        {loading ? (
          <div style={{ textAlign: 'center', padding: '24px' }}>加载中...</div>
        ) : Object.keys(filteredCommands).length === 0 ? (
          <Empty
            description={searchText ? '未找到相关指令' : '暂无指令'}
            style={{ padding: '48px 0' }}
          />
        ) : (
          <Collapse
            defaultActiveKey={['基础', '会话管理', '常用']}
            bordered={false}
            style={{ background: 'transparent' }}
            items={Object.entries(filteredCommands).map(([category, cmds]) => ({
              key: category,
              label: (
                <Space>
                  {getCategoryIcon(category)}
                  <span style={{ color: '#d4d4d4' }}>{category}</span>
                  <Badge count={cmds.length} style={{ backgroundColor: '#3e3e3e' }} />
                </Space>
              ),
              style: {
                background: '#2d2d30',
                border: 'none',
                marginBottom: '8px',
                borderRadius: '4px',
              },
              children: (
                <Space direction="vertical" style={{ width: '100%' }} size="small">
                  {cmds.map(cmd => (
                    <CommandButton
                      key={cmd.id}
                      command={cmd}
                      onClick={handleExecuteCommand}
                    />
                  ))}
                </Space>
              ),
            }))}
          />
        )}
      </div>

      {/* 使用提示 */}
      <div
        style={{
          padding: '8px 16px',
          borderTop: '1px solid #3e3e3e',
          fontSize: '12px',
          color: '#808080',
          textAlign: 'center',
        }}
      >
        点击按钮执行指令，或直接在终端输入命令
      </div>
    </div>
  );
};

export default CommandPalette;
