import { Server as SocketIOServer, Socket } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';
import { ClaudeCLI } from '../cli';
import { Session } from '../db/models';

export class SocketManager {
  private io: SocketIOServer;
  private sessions: Map<string, ClaudeCLI> = new Map();

  constructor(io: SocketIOServer) {
    this.io = io;
    this.setupHandlers();
  }

  private setupHandlers() {
    this.io.on('connection', (socket: Socket) => {
      console.log(`📡 Client connected: ${socket.id}`);

      // 创建新会话
      socket.on('session:create', async (data: { modelId?: string } = {}) => {
        try {
          const sessionId = uuidv4();
          const cli = new ClaudeCLI(sessionId, socket);

          this.sessions.set(sessionId, cli);

          // 保存到数据库
          const { modelId } = data;
          await Session.create({
            id: sessionId,
            socketId: socket.id,
            modelId: modelId || null,
            status: 'active',
            commands: [],
          });

          socket.emit('session:created', { sessionId });
          console.log(`✅ Session created: ${sessionId}`);
        } catch (error) {
          console.error('Error creating session:', error);
          socket.emit('error', { message: 'Failed to create session' });
        }
      });

      // 执行命令
      socket.on('session:execute', async (data: { sessionId: string; command: string }) => {
        try {
          const { sessionId, command } = data;
          const cli = this.sessions.get(sessionId);

          if (!cli) {
            socket.emit('error', { message: 'Session not found' });
            return;
          }

          // 更新数据库中的命令历史
          await Session.update(
            { commands: Sequelize.col('commands').concat(command) },
            { where: { id: sessionId } }
          );

          // 执行命令
          await cli.execute(command);
        } catch (error) {
          console.error('Error executing command:', error);
          socket.emit('error', { message: 'Failed to execute command' });
        }
      });

      // 发送输入到 CLI
      socket.on('session:input', (data: { sessionId: string; input: string }) => {
        try {
          const { sessionId, input } = data;
          const cli = this.sessions.get(sessionId);

          if (cli) {
            cli.write(input);
          }
        } catch (error) {
          console.error('Error sending input:', error);
        }
      });

      // 关闭会话
      socket.on('session:close', async (data: { sessionId: string }) => {
        try {
          const { sessionId } = data;
          const cli = this.sessions.get(sessionId);

          if (cli) {
            await cli.destroy();
            this.sessions.delete(sessionId);
          }

          // 更新数据库
          await Session.update(
            { status: 'closed' },
            { where: { id: sessionId } }
          );

          socket.emit('session:closed', { sessionId });
          console.log(`✅ Session closed: ${sessionId}`);
        } catch (error) {
          console.error('Error closing session:', error);
        }
      });

      // 调整终端大小
      socket.on('session:resize', (data: { sessionId: string; cols: number; rows: number }) => {
        try {
          const { sessionId, cols, rows } = data;
          const cli = this.sessions.get(sessionId);

          if (cli) {
            cli.resize(cols, rows);
          }
        } catch (error) {
          console.error('Error resizing terminal:', error);
        }
      });

      // 断开连接
      socket.on('disconnect', async () => {
        console.log(`📡 Client disconnected: ${socket.id}`);

        // 关闭所有相关会话
        const sessionsToClose: string[] = [];
        this.sessions.forEach((cli, sessionId) => {
          sessionsToClose.push(sessionId);
        });

        for (const sessionId of sessionsToClose) {
          const cli = this.sessions.get(sessionId);
          if (cli) {
            await cli.destroy();
            this.sessions.delete(sessionId);
          }

          await Session.update(
            { status: 'disconnected' },
            { where: { id: sessionId } }
          );
        }

        console.log(`✅ Closed ${sessionsToClose.length} sessions`);
      });
    });
  }
}

let socketManager: SocketManager | null = null;

export function socketHandler(io: SocketIOServer) {
  if (!socketManager) {
    socketManager = new SocketManager(io);
  }
  return socketManager;
}
