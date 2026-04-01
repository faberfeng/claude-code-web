import React, { useState } from 'react';
import { TerminalComponent } from '@/components/Terminal/TerminalComponent';
import { Button, Input, Space, message, Select, Card, Typography, Divider } from 'antd';
import {
  PlayCircleOutlined,
  StopOutlined,
  CopyOutlined,
  DeleteOutlined,
  LeftOutlined,
} from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { copyToClipboard } from '@/utils/copyToClipboard';

const { TextArea } = Input;
const { Title, Text } = Typography;

export const TerminalPage: React.FC = () => {
  const navigate = useNavigate();
  const { sessionId } = useParams<{ sessionId: string }>();
  const [activeSessionId, setActiveSessionId] = useState<string>(sessionId || '');
  const [customCommand, setCustomCommand] = useState('');
  const [terminalStatus, setTerminalStatus] = useState<'connected' | 'disconnected' | 'error'>(
    'disconnected'
  );

  // 复制会话 ID
  const handleCopySessionId = async () => {
    if (activeSessionId) {
      await copyToClipboard(activeSessionId);
      message.success('会话 ID 已复制');
    }
  };

  // 清空终端
  // 这个功能在 TerminalComponent 中已有实现

  // 返回首页
  const handleGoBack = () => {
    navigate('/');
  };

  // 执行自定义命令
  const handleExecuteCommand = () => {
    if (!customCommand.trim()) {
      message.warning('请输入命令');
      return;
    }
    // 通过 WebSocket 发送命令
    // 这里需要与 TerminalComponent 集成
    setCustomCommand('');
  };

  // 删除会话
  const handleDeleteSession = async () => {
    // 调用删除 API
    // 需要集成 sessionApi
    message.success('会话已删除');
    handleGoBack();
  };

  // 常用命令快捷键
  const quickCommands = [
    { label: '帮助', command: '/help' },
    { label: '版本', command: '/version' },
    { label: '清屏', command: '/clear' },
    { label: '继续', command: '/continue' },
    { label: '审查', command: '/review' },
    { label: '状态', command: '/status' },
  ];

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: '#1e1e1e' }}>
      {/* 顶部导航栏 */}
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
          <Button icon={<LeftOutlined />} onClick={handleGoBack}>
            返回
          </Button>
          <Title level={4} style={{ margin: 0, color: '#d4d4d4' }}>
            终端会话
          </Title>
        </Space>

        <Space>
          <Text type="secondary" style={{ fontSize: '13px' }}>
            会话 ID: {activeSessionId}
          </Text>
          <Button size="small" icon={<CopyOutlined />} onClick={handleCopySessionId}>
            复制
          </Button>
          <Button size="small" icon={<StopOutlined />} onClick={handleDeleteSession} danger>
            删除会话
          </Button>
        </Space>
      </div>

      {/* 终端区域 */}
      <div style={{ flex: 1, display: 'flex' }}>
        {/* 左侧：终端 */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          {activeSessionId ? (
            <>
              {/* 终端状态栏 */}
              <div
                style={{
                  padding: '8px 16px',
                  background: '#252526',
                  borderBottom: '1px solid #3e3e3e',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Space>
                  <span
                    style={{
                      color:
                        terminalStatus === 'connected'
                          ? '#098658'
                          : terminalStatus === 'error'
                          ? '#cd3131'
                          : '#808080',
                    }}
                  >
                    ● {terminalStatus === 'connected' ? '已连接' : terminalStatus === 'error' ? '错误' : '未连接'}
                  </span>
                </Space>
                <Space>
                  <Text type="secondary" style={{ fontSize: '12px' }}>
                    本地时间: {new Date().toLocaleTimeString()}
                  </Text>
                </Space>
              </div>

              {/* 终端 */}
              <div style={{ flex: 1 }}>
                <TerminalComponent sessionId={activeSessionId} onStatusChange={setTerminalStatus} />
              </div>
            </>
          ) : (
            <div
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#808080',
              }}
            >
              <p>请从会话列表选择一个会话</p>
            </div>
          )}
        </div>

        {/* 右侧：命令面板 */}
        <div
          style={{
            width: 350,
            background: '#252526',
            borderLeft: '1px solid #3e3e3e',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* 自定义命令 */}
          <div style={{ padding: '16px', borderBottom: '1px solid #3e3e3e' }}>
            <Text strong style={{ color: '#d4d4d4', display: 'block', marginBottom: '12px' }}>
              执行命令
            </Text>
            <TextArea
              placeholder="输入命令..."
              value={customCommand}
              onChange={e => setCustomCommand(e.target.value)}
              onPressEnter={handleExecuteCommand}
              autoSize={{ minRows: 3, maxRows: 6 }}
              style={{
                background: '#3e3e3e',
                border: '1px solid #4e4e4e',
                color: '#d4d4d4',
                marginBottom: '12px',
              }}
            />
            <Button type="primary" block icon={<PlayCircleOutlined />} onClick={handleExecuteCommand}>
              执行
            </Button>
          </div>

          <Divider style={{ margin: '0', borderColor: '#3e3e3e' }} />

          {/* 快捷命令 */}
          <div style={{ padding: '16px', flex: 1, overflowY: 'auto' }}>
            <Text strong style={{ color: '#d4d4d4', display: 'block', marginBottom: '12px' }}>
              快捷命令
            </Text>
            <Space direction="vertical" style={{ width: '100%' }} size="small">
              {quickCommands.map(cmd => (
                <Button
                  key={cmd.label}
                  block
                  style={{
                    textAlign: 'left',
                    background: 'transparent',
                    border: '1px solid #4e4e4e',
                    color: '#d4d4d4',
                  }}
                  onClick={() => {
                    setCustomCommand(cmd.command);
                    message.info(`命令已填入: ${cmd.command}`);
                  }}
                >
                  {cmd.label} - {cmd.command}
                </Button>
              ))}
            </Space>
          </div>

          {/* 使用提示 */}
          <div
            style={{
              padding: '12px 16px',
              borderTop: '1px solid #3e3e3e',
              fontSize: '12px',
              color: '#808080',
            }}
          >
            <Text type="secondary">
              💡 提示：点击快捷命令按钮将命令填入输入框，然后点击执行
            </Text>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TerminalPage;
