import React, { useState, useEffect } from 'react';
import { Layout, Button, Space, message, Spin } from 'antd';
import {
  PlusOutlined,
  SettingOutlined,
  FolderOutlined,
  InfoCircleOutlined,
  PoweroffOutlined,
} from '@ant-design/icons';
import { TerminalComponent } from '@/components/Terminal/TerminalComponent';
import { SessionList } from '@/components/SessionList/SessionList';
import { CommandPalette } from '@/components/CommandPalette/CommandPalette';
import { createSession } from '@/services/api';
import { useNavigate } from 'react-router-dom';

const { Sider, Content } = Layout;

interface HomePageProps {}

export const HomePage: React.FC<HomePageProps> = () => {
  const navigate = useNavigate();
  const [activeSessionId, setActiveSessionId] = useState<string | undefined>();
  const [selectedCommand, setSelectedCommand] = useState<string>('');
  const [terminalStatus, setTerminalStatus] = useState<'connected' | 'disconnected' | 'error'>('disconnected');
  const [loading, setLoading] = useState(false);

  // 创建会话
  const handleCreateSession = async () => {
    setLoading(true);
    try {
      const response = await createSession({
        modelId: undefined,
      });
      const sessionId = response.session.id;
      setActiveSessionId(sessionId);
      message.success('会话已创建');
    } catch (error) {
      message.error('创建会话失败');
      console.error('Failed to create session:', error);
    } finally {
      setLoading(false);
    }
  };

  // 选择会话
  const handleSelectSession = (sessionId: string) => {
    if (sessionId === 'new') {
      handleCreateSession();
    } else {
      setActiveSessionId(sessionId);
    }
  };

  // 执行命令
  const handleCommandExecute = (command: string) => {
    setSelectedCommand(command);
    message.info(`准备执行: ${command}`);
    // 这里可以通过 WebSocket 发送命令
  };

  // 导航到设置页面
  const navigateToSettings = () => {
    navigate('/settings');
  };

  // 导航到文件页面
  const navigateToFileExplorer = () => {
    navigate('/files');
  };

  return (
    <Layout style={{ height: '100vh', background: '#1e1e1e' }}>
      {/* 左侧边栏 */}
      <Sider
        width={280}
        style={{
          background: '#252526',
          borderRight: '1px solid #3e3e3e',
        }}
      >
        <div
          style={{
            padding: '16px',
            borderBottom: '1px solid #3e3e3e',
          }}
        >
          <Space direction="vertical" style={{ width: '100%' }} size="small">
            <Button
              type="primary"
              icon={<PlusOutlined />}
              block
              loading={loading}
              onClick={handleCreateSession}
            >
              新建会话
            </Button>
            <Button
              icon={<SettingOutlined />}
              block
              onClick={navigateToSettings}
              style={{
                background: 'transparent',
                borderColor: '#4e4e4e',
                color: '#d4d4d4',
              }}
            >
              设置
            </Button>
          </Space>
        </div>

        {/* 会话列表 */}
        <SessionList
          onSelectSession={handleSelectSession}
          activeSessionId={activeSessionId}
        />

        {/* 底部工具栏 */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            padding: '12px 16px',
            borderTop: '1px solid #3e3e3e',
            background: '#252526',
          }}
        >
          <Space direction="vertical" style={{ width: '100%' }} size="small">
            <Button
              icon={<FolderOutlined />}
              block
              onClick={navigateToFileExplorer}
              style={{
                background: 'transparent',
                borderColor: '#4e4e4e',
                color: '#d4d4d4',
                textAlign: 'left',
              }}
            >
              文件浏览器
            </Button>
            <Button
              icon={<InfoCircleOutlined />}
              block
              style={{
                background: 'transparent',
                borderColor: '#4e4e4e',
                color: '#d4d4d4',
                textAlign: 'left',
              }}
            >
              关于
            </Button>
          </Space>
        </div>
      </Sider>

      {/* 中间：终端 */}
      <Content style={{ background: '#1e1e1e', display: 'flex', flexDirection: 'column' }}>
        {activeSessionId ? (
          <>
            {/* 终端标题栏 */}
            <div
              style={{
                padding: '8px 16px',
                background: '#2d2d30',
                borderBottom: '1px solid #3e3e3e',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Space>
                <span style={{ color: '#808080', fontSize: '13px' }}>
                  会话 ID: {activeSessionId.slice(0, 8)}
                </span>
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
                <Button
                  size="small"
                  icon={<PoweroffOutlined />}
                  onClick={() => setActiveSessionId(undefined)}
                  danger
                >
                  关闭会话
                </Button>
              </Space>
            </div>

            {/* 终端 */}
            <div style={{ flex: 1 }}>
              <TerminalComponent
                sessionId={activeSessionId}
                onStatusChange={setTerminalStatus}
              />
            </div>
          </>
        ) : (
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#1e1e1e',
            }}
          >
            <Spin size="large" spinning={false} />
            <div style={{ marginTop: '24px' }}>
              <Button
                type="primary"
                size="large"
                icon={<PlusOutlined />}
                onClick={handleCreateSession}
                disabled={loading}
              >
                创建新会话开始使用
              </Button>
            </div>
            <p style={{ marginTop: '16px', color: '#808080' }}>
              或从左侧选择历史会话
            </p>
          </div>
        )}
      </Content>

      {/* 右侧：指令面板 */}
      <Sider
        width={320}
        style={{
          background: '#252526',
          borderLeft: '1px solid #3e3e3e',
        }}
        theme="dark"
      >
        {activeSessionId ? (
          <CommandPalette
            sessionId={activeSessionId}
            onCommandExecute={handleCommandExecute}
          />
        ) : (
          <div
            style={{
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#808080',
            }}
          >
            <p style={{ textAlign: 'center', padding: '24px' }}>
              请先创建或选择一个会话
            </p>
          </div>
        )}
      </Sider>
    </Layout>
  );
};

export default HomePage;
