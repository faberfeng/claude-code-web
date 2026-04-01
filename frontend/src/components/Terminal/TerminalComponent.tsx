import React, { useEffect, useRef, useState } from 'react';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { WebLinksAddon } from 'xterm-addon-web-links';
import { SearchAddon } from 'xterm-addon-search';
import 'xterm/css/xterm.css';
import { io, Socket } from 'socket.io-client';
import { message, Input } from 'antd';
import { SendOutlined, ClearOutlined } from '@ant-design/icons';

interface TerminalComponentProps {
  sessionId: string;
  onStatusChange?: (status: 'connected' | 'disconnected' | 'error') => void;
}

export const TerminalComponent: React.FC<TerminalComponentProps> = ({
  sessionId,
  onStatusChange,
}) => {
  const terminalRef = useRef<HTMLDivElement>(null);
  const terminalInstanceRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const [input, setInput] = useState('');
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!terminalRef.current || !sessionId) return;

    // 创建终端实例
    const terminal = new Terminal({
      theme: {
        background: '#1e1e1e',
        foreground: '#d4d4d4',
        cursor: '#ffffff',
        cursorAccent: '#000000',
        selection: 'rgba(255, 255, 255, 0.3)',
        black: '#000000',
        red: '#cd3131',
        green: '#098658',
        yellow: '#dcdcaa',
        blue: '#569cd6',
        magenta: '#c586c0',
        cyan: '#569cd6',
        white: '#d4d4d4',
        brightBlack: '#808080',
        brightRed: '#f14c4c',
        brightGreen: '#098658',
        brightYellow: '#dcdcaa',
        brightBlue: '#569cd6',
        brightMagenta: '#c586c0',
        brightCyan: '#569cd6',
        brightWhite: '#ffffff',
      },
      fontFamily: '"Fira Code", "Cascadia Code", monospace',
      fontSize: 14,
      lineHeight: 1.5,
      cursorBlink: true,
      cursorStyle: 'block',
      scrollback: 10000,
      tabStopWidth: 4,
    });

    // 创建插件
    const fitAddon = new FitAddon();
    const webLinksAddon = new WebLinksAddon();
    const searchAddon = new SearchAddon();

    terminal.loadAddon(fitAddon);
    terminal.loadAddon(webLinksAddon);
    terminal.loadAddon(searchAddon);

    // 打开终端
    terminal.open(terminalRef.current);

    // 保存引用
    terminalInstanceRef.current = terminal;
    fitAddonRef.current = fitAddon;

    // 稍微延迟后拟合终端大小，确保 DOM 已渲染
    setTimeout(() => {
      try {
        fitAddon.fit();
      } catch (error) {
        console.error('Error fitting terminal:', error);
      }
    }, 100);

    // 连接 WebSocket
    const socket = io('ws://localhost:3000', {
      path: '/socket.io/',
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('✅ WebSocket connected');
      setIsConnected(true);
      onStatusChange?.('connected');

      // 调整终端大小
      fitAddon.fit();
      resizeTerminal(terminal, fitAddon);
    });

    socket.on('disconnect', () => {
      console.log('❌ WebSocket disconnected');
      setIsConnected(false);
      onStatusChange?.('disconnected');
    });

    socket.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error);
      setIsConnected(false);
      onStatusChange?.('error');
      message.error('连接失败');
    });

    // 接收终端输出
    socket.on(`session:${sessionId}:output`, (data: { type: string; data: string }) => {
      if (data.type === 'stdout') {
        terminal.write(data.data);
      } else if (data.type === 'stderr') {
        terminal.write(`\x1b[31m${data.data}\x1b[0m`);
      } else if (data.type === 'exit') {
        terminal.write(`\x1b[33m${data.data}\x1b[0m\n`);
      }
    });

    // 处理终端输入
    const handleInput = (data: string) => {
      socket.emit('session:input', {
        sessionId,
        input: data,
      });
    };

    terminal.onData(handleInput);

    // 监听窗口大小变化
    const handleResize = () => {
      try {
        fitAddon.fit();
        resizeTerminal(terminal, fitAddon);
      } catch (error) {
        // 忽略错误
      }
    };

    window.addEventListener('resize', handleResize);

    // 清理
    return () => {
      window.removeEventListener('resize', handleResize);

      terminal.dispose();
      socket.disconnect();

      terminalInstanceRef.current = null;
      fitAddonRef.current = null;
      socketRef.current = null;
    };
  }, [sessionId, onStatusChange]);

  // 调整终端大小
  const resizeTerminal = (terminal: Terminal, fitAddon: FitAddon) => {
    try {
      const dims = fitAddon.proposeDimensions();
      if (dims && dims.cols && dims.rows) {
        terminal.resize(dims.cols, dims.rows);
        socketRef.current?.emit('session:resize', {
          sessionId,
          cols: dims.cols,
          rows: dims.rows,
        });
      }
    } catch (error) {
      console.error('Error resizing terminal:', error);
    }
  };

  // 发送命令
  const handleSend = () => {
    if (!input.trim()) {
      return;
    }

    if (socketRef.current?.connected) {
      setTimeout(() => {
        setInput('');
      }, 100);
    } else {
      message.error('未连接到服务器');
    }
  };

  // 清空终端
  const handleClear = () => {
    terminalInstanceRef.current?.clear();
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* 工具栏 */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          padding: '8px 12px',
          background: '#2d2d2d',
          borderBottom: '1px solid #3e3e3e',
        }}
      >
        <span
          style={{
            flex: 1,
            fontSize: '12px',
            color: '#808080',
          }}
        >
          {isConnected ? (
            <span style={{ color: '#098658' }}>● 已连接</span>
          ) : (
            <span style={{ color: '#cd3131' }}>● 未连接</span>
          )}
        </span>
        <button
          onClick={handleClear}
          style={{
            padding: '4px 12px',
            background: '#3e3e3e',
            border: 'none',
            borderRadius: '4px',
            color: '#d4d4d4',
            cursor: 'pointer',
            fontSize: '12px',
          }}
        >
          <ClearOutlined /> 清屏
        </button>
      </div>

      {/* 终端 */}
      <div
        ref={terminalRef}
        style={{
          flex: 1,
          overflow: 'hidden',
          background: '#1e1e1e',
        }}
      />

      {/* 输入框 */}
      <div
        style={{
          padding: '12px',
          background: '#2d2d2d',
          borderTop: '1px solid #3e3e3e',
        }}
      >
        <Input
          placeholder="输入命令..."
          value={input}
          onChange={e => setInput(e.target.value)}
          onPressEnter={handleSend}
          suffix={
            <SendOutlined
              onClick={handleSend}
              style={{
                cursor: 'pointer',
                color: input ? '#007acc' : '#808080',
              }}
            />
          }
          style={{
            background: '#3e3e3e',
            border: '1px solid #4e4e4e',
            borderRadius: '4px',
            color: '#d4d4d4',
          }}
        />
      </div>
    </div>
  );
};

export default TerminalComponent;
