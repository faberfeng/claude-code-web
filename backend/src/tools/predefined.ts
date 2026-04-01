import { Tool, ExecutionContext, ToolResult } from '../core/ToolRegistry';
import fs from 'fs/promises';
import path from 'path';

// 文件：读取
export const fileReadTool: Tool = {
  id: 'file.read',
  name: '读取文件',
  description: '读取文件内容',
  category: 'file',
  permissions: ['file.read'],
  schema: {
    input: {
      filePath: { type: 'string', required: true },
    },
    output: {
      content: { type: 'string' },
    },
  },
  executor: async ({ filePath }: { filePath: string }, context: ExecutionContext) => {
    try {
      const resolvedPath = path.resolve(context.workDir, filePath);

      // 安全检查
      if (!resolvedPath.startsWith(context.workDir)) {
        throw new Error('Access denied: path outside working directory');
      }

      const content = await fs.readFile(resolvedPath, 'utf-8');
      const stats = await fs.stat(resolvedPath);

      return {
        success: true,
        data: {
          content,
          size: stats.size,
          modified: stats.mtime,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
};

// 文件：写入
export const fileWriteTool: Tool = {
  id: 'file.write',
  name: '写入文件',
  description: '写入内容到文件',
  category: 'file',
  permissions: ['file.write'],
  schema: {
    input: {
      filePath: { type: 'string', required: true },
      content: { type: 'string', required: true },
    },
    output: {
      path: { type: 'string' },
    },
  },
  executor: async (
    { filePath, content }: { filePath: string; content: string },
    context: ExecutionContext
  ) => {
    try {
      const resolvedPath = path.resolve(context.workDir, filePath);

      // 安全检查
      if (!resolvedPath.startsWith(context.workDir)) {
        throw new Error('Access denied: path outside working directory');
      }

      // 确保目录存在
      const dir = path.dirname(resolvedPath);
      await fs.mkdir(dir, { recursive: true });

      // 写入文件
      await fs.writeFile(resolvedPath, content, 'utf-8');

      return {
        success: true,
        data: {
          path: filePath,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
};

// 文件：列表
export const fileListTool: Tool = {
  id: 'file.list',
  name: '列出目录',
  description: '列出目录内容',
  category: 'file',
  permissions: ['file.list'],
  schema: {
    input: {
      dirPath: { type: 'string' },
    },
    output: {
      files: { type: 'array' },
    },
  },
  executor: async (
    { dirPath = '.' }: { dirPath?: string },
    context: ExecutionContext
  ) => {
    try {
      const resolvedPath = path.resolve(context.workDir, dirPath);

      // 安全检查
      if (!resolvedPath.startsWith(context.workDir)) {
        throw new Error('Access denied: path outside working directory');
      }

      const entries = await fs.readdir(resolvedPath, { withFileTypes: true });
      const files = entries
        .map(entry => ({
          name: entry.name,
          type: entry.isDirectory() ? 'directory' : 'file',
          path: path.join(dirPath, entry.name),
        }))
        .sort((a, b) => {
          // 目录排在前面
          if (a.type === 'directory' && b.type !== 'directory') return -1;
          if (a.type !== 'directory' && b.type === 'directory') return 1;
          return a.name.localeCompare(b.name);
        });

      return {
        success: true,
        data: {
          path: dirPath,
          files,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
};

// 终端：执行命令
export const terminalExecuteTool: Tool = {
  id: 'terminal.execute',
  name: '执行命令',
  description: '在终端执行命令',
  category: 'terminal',
  permissions: ['terminal.execute'],
  schema: {
    input: {
      command: { type: 'string', required: true },
    },
    output: {
      output: { type: 'string' },
    },
  },
  executor: async (
    { command }: { command: string },
    context: ExecutionContext
  ) => {
    // 这个工具实际上由 WebSocket 处理
    // 这里只是一个占位符
    return {
      success: true,
      data: {
        message: 'Command execution is handled by WebSocket',
      },
    };
  },
};

// 系统：健康检查
export const systemHealthTool: Tool = {
  id: 'system.health',
  name: '健康检查',
  description: '检查系统健康状态',
  category: 'system',
  permissions: ['system.health'],
  schema: {
    input: {},
    output: {
      status: { type: 'string' },
      timestamp: { type: 'string' },
    },
  },
  executor: async (_: any, context: ExecutionContext) => {
    return {
      success: true,
      data: {
        status: 'ok',
        timestamp: new Date().toISOString(),
      },
    };
  },
};

// 导出所有预定义工具
export const predefinedTools: Tool[] = [
  fileReadTool,
  fileWriteTool,
  fileListTool,
  terminalExecuteTool,
  systemHealthTool,
];

// 注册预定义工具的函数
export function registerPredefinedTools() {
  const { getToolRegistry } = require('../core/ToolRegistry');
  const registry = getToolRegistry();

  predefinedTools.forEach(tool => {
    try {
      registry.register(tool);
    } catch (error) {
      console.error(`Failed to register tool ${tool.id}:`, error);
    }
  });

  console.log(`✅ Registered ${predefinedTools.length} predefined tools`);
}
