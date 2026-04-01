import { Router, Request, Response } from 'express';

const router = Router();

// CLI 命令定义和说明
interface CommandInfo {
  id: string;
  name: string;
  description: string;
  command: string;
  category: string;
  icon?: string;
 常用?: boolean;
}

const COMMANDS: CommandInfo[] = [
  // 基础命令
  {
    id: 'help',
    name: '帮助',
    description: '显示 Claude Code 帮助信息',
    command: '--help',
    category: '基础',
    常用: true,
  },
  {
    id: 'version',
    name: '查看版本',
    description: '显示 Claude Code 版本号',
    command: '--version',
    category: '基础',
    常用: true,
  },

  // 会话管理
  {
    id: 'continue',
    name: '继续上次对话',
    description: '恢复当前目录的上一次对话',
    command: '-c',
    category: '会话管理',
    常用: true,
  },
  {
    id: 'resume',
    name: '恢复会话',
    description: '通过会话 ID 或搜索恢复历史会话',
    command: '-r',
    category: '会话管理',
  },
  {
    id: 'session',
    name: '会话信息',
    description: '显示当前会话的详细信息',
    command: '/session',
    category: '会话管理',
  },

  // 模型选择
  {
    id: 'model',
    name: '选择模型',
    description: '指定本次会话使用的模型',
    command: '--model',
    category: '模型选择',
    常用: true,
  },
  {
    id: 'list-models',
    name: '查看可用模型',
    description: '列出所有可用的模型',
    command: '/model',
    category: '模型选择',
  },

  // 权限管理
  {
    id: 'permissions',
    name: '权限设置',
    description: '管理工具执行权限',
    command: '/permissions',
    category: '权限管理',
  },
  {
    id: 'bypass',
    name: '跳过权限检查',
    description: '跳过所有权限检查（仅限可信环境）',
    command: '--dangerously-skip-permissions',
    category: '权限管理',
  },

  // 工具管理
  {
    id: 'tools',
    name: '可用工具',
    description: '列出所有可用的工具',
    command: '/tools',
    category: '工具管理',
  },
  {
    id: 'add-dir',
    name: '添加目录',
    description: '允许工具访问额外的目录',
    command: '/add-dir',
    category: '工具管理',
  },

  // 文件操作
  {
    id: 'files',
    name: '已跟踪文件',
    description: '列出当前会话跟踪的文件',
    command: '/files',
    category: '文件操作',
  },

  // 编辑相关
  {
    id: 'diff',
    name: '显示差异',
    description: '显示文件的修改差异',
    command: '/diff',
    category: '编辑相关',
    常用: true,
  },
  {
    id: 'review',
    name: '代码审查',
    description: '对当前目录的代码进行审查',
    command: '/review',
    category: '编辑相关',
    常用: true,
  },

  // 计划模式
  {
    id: 'plan',
    name: '进入计划模式',
    description: '先规划再执行，避免误操作',
    command: '/plan',
    category: '工作模式',
  },
  {
    id: 'effort',
    name: '设置工作强度',
    description: '设置当前任务的工作强度（low/medium/high/max）',
    command: '/effort',
    category: '工作模式',
  },

  // AI 功能
  {
    id: 'ask',
    name: '提问',
    description: '向 AI 提出问题',
    command: '/ask',
    category: 'AI 功能',
  },
  {
    id: 'agents',
    name: 'AI 代理',
    description: '管理 AI 子代理',
    command: '/agents',
    category: 'AI 功能',
  },

  // 导出和备份
  {
    id: 'export',
    name: '导出对话',
    description: '导出当前对话内容',
    command: '/export',
    category: '导出和备份',
  },
  {
    id: 'compact',
    name: '压缩对话',
    description: '压缩对话历史以节省 tokens',
    command: '/compact',
    category: '导出和备份',
  },

  // 诊断和调试
  {
    id: 'doctor',
    name: '健康检查',
    description: '检查 Claude Code 的健康状态',
    command: '/doctor',
    category: '诊断和调试',
    常用: true,
  },
  {
    id: 'status',
    name: '状态信息',
    description: '显示当前状态信息',
    command: '/status',
    category: '诊断和调试',
  },

  // 其他
  {
    id: 'clear',
    name: '清屏',
    description: '清空终端屏幕',
    command: '/clear',
    category: '基础',
    常用: true,
  },
  {
    id: 'exit',
    name: '退出',
    description: '退出 Claude Code',
    command: '/exit',
    category: '基础',
  },
];

// 获取所有命令
router.get('/', async (req: Request, res: Response) => {
  try {
    const { category, 常用 } = req.query;

    let filteredCommands = COMMANDS;

    // 按类别筛选
    if (category && typeof category === 'string') {
      filteredCommands = filteredCommands.filter(cmd => cmd.category === category);
    }

    // 按常用筛选
    if (常用 === 'true') {
      filteredCommands = filteredCommands.filter(cmd => cmd.常用);
    }

    // 按类别分组
    const grouped = filteredCommands.reduce((acc, cmd) => {
      if (!acc[cmd.category]) {
        acc[cmd.category] = [];
      }
      acc[cmd.category].push(cmd);
      return acc;
    }, {} as Record<string, CommandInfo[]>);

    res.json({
      commands: filteredCommands,
      grouped,
      categories: Array.from(new Set(COMMANDS.map(cmd => cmd.category))),
    });
  } catch (error) {
    console.error('Error fetching commands:', error);
    res.status(500).json({ error: 'Failed to fetch commands' });
  }
});

// 获取单个命令详情
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const command = COMMANDS.find(cmd => cmd.id === id);

    if (!command) {
      return res.status(404).json({ error: 'Command not found' });
    }

    res.json({ command });
  } catch (error) {
    console.error('Error fetching command:', error);
    res.status(500).json({ error: 'Failed to fetch command' });
  }
});

// 执行命令建议（根据用户输入推荐相关命令）
router.post('/suggest', async (req: Request, res: Response) => {
  try {
    const { input } = req.body;
    if (!input) {
      return res.status(400).json({ error: 'Input is required' });
    }

    // 简单的关键词匹配
    const suggestions = COMMANDS.filter(cmd => {
      const lowerInput = input.toLowerCase();
      const lowerName = cmd.name.toLowerCase();
      const lowerDesc = cmd.description.toLowerCase();
      const lowerCommand = cmd.command.toLowerCase();

      return (
        lowerName.includes(lowerInput) ||
        lowerDesc.includes(lowerInput) ||
        lowerCommand.includes(lowerInput)
      );
    }).slice(0, 5); // 最多返回5个建议

    res.json({ suggestions });
  } catch (error) {
    console.error('Error getting command suggestions:', error);
    res.status(500).json({ error: 'Failed to get command suggestions' });
  }
});

export { COMMANDS, router };
