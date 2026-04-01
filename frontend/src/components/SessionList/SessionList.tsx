import React, { useState, useEffect } from 'react';
import { Card, List, Button, Tag, Space, Tooltip, Input, Empty, message } from 'antd';
import {
  PlusOutlined,
  PlayCircleOutlined,
  DeleteOutlined,
  StarOutlined,
  StarFilled,
} from '@ant-design/icons';
import { getSessions, deleteSession, type Session as SessionType } from '@/services/api';

interface SessionListProps {
  onSelectSession: (sessionId: string) => void;
  activeSessionId?: string;
}

export const SessionList: React.FC<SessionListProps> = ({
  onSelectSession,
  activeSessionId,
}) => {
  const [sessions, setSessions] = useState<SessionType[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');

  // 加载会话列表
  const loadSessions = async () => {
    setLoading(true);
    try {
      const response = await getSessions();
      setSessions(response.sessions || []);
    } catch (error) {
      message.error('加载会话列表失败');
      console.error('Failed to load sessions:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  // 创建新会话（实际上由父组件处理）
  const handleCreateSession = () => {
    // 发送事件给父组件
    onSelectSession('new');
  };

  // 恢复会话
  const handleResumeSession = (sessionId: string) => {
    onSelectSession(sessionId);
  };

  // 删除会话
  const handleDeleteSession = async (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await deleteSession(sessionId);
      message.success('会话已删除');
      loadSessions();
    } catch (error) {
      message.error('删除失败');
    }
  };

  // 格式化时间
  const formatTime = (date: string) => {
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return '刚刚';
    if (minutes < 60) return `${minutes}分钟前`;
    if (hours < 24) return `${hours}小时前`;
    if (days < 7) return `${days}天前`;
    return d.toLocaleDateString('zh-CN');
  };

  // 过滤会话
  const filteredSessions = sessions.filter(session => {
    if (!searchText) return true;
    const searchLower = searchText.toLowerCase();
    return session.id.toLowerCase().includes(searchLower);
  });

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
          <Button
            type="primary"
            icon={<PlusOutlined />}
            block
            onClick={handleCreateSession}
            style={{
              background: '#007acc',
              borderColor: '#007acc',
            }}
          >
            新建会话
          </Button>
          <Input
            placeholder="搜索会话..."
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

      {/* 会话列表 */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
        }}
      >
        {loading ? (
          <div style={{ padding: '24px', textAlign: 'center' }}>加载中...</div>
        ) : filteredSessions.length === 0 ? (
          <Empty
            description={searchText ? '未找到会话' : '暂无会话'}
            style={{ padding: '48px 0' }}
          />
        ) : (
          <List
            dataSource={filteredSessions}
            renderItem={session => (
              <List.Item
                style={{
                  padding: '12px 16px',
                  borderBottom: '1px solid #2d2d2d',
                  cursor: 'pointer',
                  background:
                    session.id === activeSessionId ? '#2d2d30' : 'transparent',
                }}
                onClick={() => handleResumeSession(session.id)}
              >
                <List.Item.Meta
                  avatar={<PlayCircleOutlined style={{ fontSize: '20px', color: '#007acc' }} />}
                  title={
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ color: '#d4d4d4' }}>
                        {session.id.slice(0, 8)}
                      </span>
                      <Tag color={session.status === 'active' ? 'green' : 'default'}>
                        {session.status}
                      </Tag>
                    </div>
                  }
                  description={
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <div style={{ fontSize: '12px', color: '#808080' }}>
                        创建于 {formatTime(session.createdAt)}
                      </div>
                      {session.commands && session.commands.length > 0 && (
                        <div style={{ fontSize: '12px', color: '#808080' }}>
                          {session.commands[session.commands.length - 1].slice(0, 50)}
                        </div>
                      )}
                    </div>
                  }
                />
                <Tooltip title="删除">
                  <Button
                    type="text"
                    icon={<DeleteOutlined />}
                    onClick={e => handleDeleteSession(session.id, e)}
                    style={{ color: '#cd3131' }}
                  />
                </Tooltip>
              </List.Item>
            )}
          />
        )}
      </div>
    </div>
  );
};

export default SessionList;
