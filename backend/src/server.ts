import express from 'express';
import cors from 'cors';
import compression from 'compression';
import helmet from 'helmet';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

// 加载环境变量
dotenv.config();

// 导入模块
import { initDatabase, initModels } from './db';
import { apiRoutes } from './api';
import { socketHandler } from './socket';

// 创建 Express 应用
const app = express();
const httpServer = createServer(app);

// 配置 Socket.IO
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175', /^http:\/\/localhost:51\d+$/],
    credentials: true,
  },
});

// 中间件
app.use(helmet());
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175', /^http:\/\/localhost:51\d+$/],
  credentials: true,
}));
app.use(compression());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API 路由
app.use('/api', apiRoutes);

// 静态文件（如果需要）
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// 错误处理中间件
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: {
      message: err.message || 'Internal Server Error',
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    },
  });
});

// Socket.IO 处理
socketHandler(io);

// 确保必要的目录存在
function ensureDirectories() {
  const dirs = [
    path.join(__dirname, '../data'),
    path.join(__dirname, '../uploads'),
    process.env.WORK_DIR || '/tmp',
  ];

  dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      console.log(`✅ Created directory: ${dir}`);
    }
  });
}

// 启动服务器
async function start() {
  try {
    // 确保目录存在
    ensureDirectories();

    // 初始化数据库
    await initDatabase();
    console.log('✅ Database initialized');

    // 初始化模型
    initModels();
    console.log('✅ Models initialized');

    // 启动 HTTP 服务器
    const PORT = parseInt(process.env.PORT || '3000', 10);
    httpServer.listen(PORT, () => {
      console.log('═════════════════════════════════════════════════════');
      console.log(`🚀 Claude Code Web Server running on port ${PORT}`);
      console.log(`📁 Working directory: ${process.env.WORK_DIR}`);
      console.log(`🔌 Environment: ${process.env.NODE_ENV}`);
      console.log('═════════════════════════════════════════════════════');
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// 优雅关闭
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  httpServer.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received: closing HTTP server');
  httpServer.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});

// 启动
start();

export { app, io };
