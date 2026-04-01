# Claude Code Web GUI - 优化设计方案

> 基于 Anthropic Agent SDK 设计理念优化

---

## 🔄 设计优化点

### 1. 引入 Agent 架构

**原始设计**：简单会话管理
**优化设计**：完整的 Agent 系统

#### Agent 系统架构

```typescript
// Agent 定义
interface Agent {
  id: string;
  name: string;
  description?: string;
  config: AgentConfig;
  state: AgentState;
  tools: Tool[];
  sessions: Session[];
}

// Agent 配置
interface AgentConfig {
  model: {
    provider: string;  // anthropic, openai, custom
    apiKey: string;
    baseUrl?: string;
    modelName: string;
  };
  permissions: {
    tools: string[];      // 允许的工具
    paths: string[];      // 允许的路径
    commands: string[];   // 允许的命令
    bypassSafety: boolean;
  };
  preferences: {
    effort: 'low' | 'medium' | 'high' | 'max';
    temperature?: number;
    maxTokens?: number;
  };
}

// Agent 状态
interface AgentState {
  status: 'idle' | 'busy' | 'error';
  currentTask?: string;
  lastActivity: Date;
  metrics: {
    totalRequests: number;
    totalTokens: number;
    errors: number;
  };
}
```

**优势**：
- 每个 Agent 有独立的配置和状态
- 支持多个 Agent 并发运行
- 更好的隔离性和管理性

---

### 2. 工具系统抽象

**原始设计**：直接 CLI 命令执行
**优化设计**：工具注册和发现系统

#### 工具系统设计

```typescript
// 工具定义
interface Tool {
  id: string;
  name: string;
  description: string;
  category: 'file' | 'terminal' | 'git' | 'system' | 'custom';
  executor: ToolExecutor;
  schema: ToolSchema;
  permissions: string[];
}

// 工具执行器
interface ToolExecutor {
  execute(input: any, context: ExecutionContext): Promise<ToolResult>;
}

// 工具结果
interface ToolResult {
  success: boolean;
  data?: any;
  error?: string;
  metadata?: {
    tokensUsed?: number;
    executionTime?: number;
  };
}

// 工具上下文
interface ExecutionContext {
  agentId: string;
  sessionId: string;
  workDir: string;
  environment: Record<string, string>;
}

// 工具注册表
class ToolRegistry {
  private tools: Map<string, Tool> = new Map();

  register(tool: Tool) {
    this.tools.set(tool.id, tool);
  }

  get(toolId: string): Tool | undefined {
    return this.tools.get(toolId);
  }

  list(category?: string): Tool[] {
    if (category) {
      return Array.from(this.tools.values()).filter(
        t => t.category === category
      );
    }
    return Array.from(this.tools.values());
  }

  search(query: string): Tool[] {
    const lowerQuery = query.toLowerCase();
    return Array.from(this.tools.values()).filter(
      t => t.name.toLowerCase().includes(lowerQuery) ||
           t.description.toLowerCase().includes(lowerQuery)
    );
  }
}
```

**预定义工具**：

1. **文件工具**
   - `file.read` - 读取文件
   - `file.write` - 写入文件
   - `file.list` - 列出目录
   - `file.delete` - 删除文件

2. **终端工具**
   - `terminal.create_session` - 创建终端会话
   - `terminal.execute` - 执行命令
   - `terminal.send_input` - 发送输入
   - `terminal.resize` - 调整大小

3. **Git 工具**
   - `git.status` - Git 状态
   - `git.commit` - 提交变更
   - `git.push` - 推送代码
   - `git.pull` - 拉取代码

4. **系统工具**
   - `system.health` - 健康检查
   - `system.info` - 系统信息
   - `system.env` - 环境变量

---

### 3. 事件系统

**原始设计**：简单的 WebSocket 事件
**优化设计**：完整的事件系统

#### 事件系统设计

```typescript
// 事件类型
type EventType =
  | 'agent.created'
  | 'agent.updated'
  | 'agent.deleted'
  | 'agent.state_changed'
  | 'session.created'
  | 'session.started'
  | 'session.ended'
  | 'tool.executed'
  | 'tool.error'
  | 'message.received'
  | 'message.sent';

// 事件处理器
type EventHandler<T = any> = (event: T) => void | Promise<void>;

// 事件系统
class EventEmitter {
  private handlers: Map<EventType, EventHandler[]> = new Map();

  on(event: EventType, handler: EventHandler) {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, []);
    }
    this.handlers.get(event)!.push(handler);
  }

  off(event: EventType, handler: EventHandler) {
    const handlers = this.handlers.get(event);
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
  }

  async emit<T = any>(event: EventType, data: T) {
    const handlers = this.handlers.get(event) || [];
    for (const handler of handlers) {
      try {
        await handler(data);
      } catch (error) {
        console.error(`Error in event handler for ${event}:`, error);
      }
    }
  }
}

// 使用示例
eventEmitter.on('session.created', async (data) => {
  // 记录到数据库
  await Session.create(data);

  // 发送通知
  notifyUsers(`New session ${data.sessionId} created`);
});

eventEmitter.on('tool.error', async (data) => {
  // 记录错误
  await ErrorLog.create(data);

  // 发送告警
  sendAlert(data);
});
```

---

### 4. 可观测性增强

**原始设计**：基础日志
**优化设计**：完整的可观测性系统

#### 可观测性设计

```typescript
// 日志记录器
class Logger {
  private level: LogLevel = 'info';
  private transports: LogTransport[] = [];

  info(message: string, context?: any) {
    this.log('info', message, context);
  }

  error(message: string, error?: any, context?: any) {
    this.log('error', message, { error, ...context });
  }

  warn(message: string, context?: any) {
    this.log('warn', message, context);
  }

  debug(message: string, context?: any) {
    this.log('debug', message, context);
  }

  private log(level: LogLevel, message: string, context?: any) {
    const logEntry: LogEntry = {
      timestamp: new Date(),
      level,
      message,
      context,
    };

    this.transports.forEach(transport => {
      transport.write(logEntry);
    });
  }
}

// 指标收集器
class Metrics {
  private counters: Map<string, number> = new Map();
  private gauges: Map<string, number> = new Map();
  private histograms: Map<string, number[]> = new Map();

  increment(key: string, value: number = 1) {
    const current = this.counters.get(key) || 0;
    this.counters.set(key, current + value);
  }

  set(key: string, value: number) {
    this.gauges.set(key, value);
  }

  record(key: string, value: number) {
    if (!this.histograms.has(key)) {
      this.histograms.set(key, []);
    }
    this.histograms.get(key)!.push(value);
  }

  getMetrics(): MetricsSnapshot {
    return {
      counters: Object.fromEntries(this.counters),
      gauges: Object.fromEntries(this.gauges),
      histograms: Object.fromEntries(
        Array.from(this.histograms.entries()).map(([k, v]) => [
          k,
          { count: v.length, sum: v.reduce((a, b) => a + b, 0) }
        ])
      ),
    };
  }
}

// 追踪系统
class Tracer {
  private activeSpans: Map<string, Span> = new Map();

  startSpan(name: string, parentSpanId?: string): Span {
    const spanId = generateSpanId();
    const span: Span = {
      id: spanId,
      name,
      parentSpanId,
      startTime: Date.now(),
      tags: {},
      logs: [],
    };

    this.activeSpans.set(spanId, span);
    return span;
  }

  endSpan(spanId: string) {
    const span = this.activeSpans.get(spanId);
    if (span) {
      span.endTime = Date.now();
      span.duration = span.endTime - span.startTime;
      this.activeSpans.delete(spanId);

      // 保存到追踪存储
      this.saveSpan(span);
    }
  }

  private saveSpan(span: Span) {
    // 保存到数据库或发送到追踪服务
    TraceStorage.save(span);
  }
}
```

---

### 5. 插件系统

**新增功能**：支持插件扩展

#### 插件系统设计

```typescript
// 插件定义
interface Plugin {
  name: string;
  version: string;
  description?: string;
  onLoad: (context: PluginContext) => void | Promise<void>;
  onUnload: (context: PluginContext) => void | Promise<void>;
  tools?: Tool[];
  routes?: Route[];
  middlewares?: Middleware[];
}

// 插件上下文
interface PluginContext {
  toolRegistry: ToolRegistry;
  eventEmitter: EventEmitter;
  logger: Logger;
  api: typeof api;
}

// 插件管理器
class PluginManager {
  private plugins: Map<string, Plugin> = new Map();

  async load(plugin: Plugin) {
    // 初始化插件
    const context = this.createContext();
    await plugin.onLoad(context);

    // 注册工具
    if (plugin.tools) {
      plugin.tools.forEach(tool => {
        toolRegistry.register(tool);
      });
    }

    // 注册路由
    if (plugin.routes) {
      plugin.routes.forEach(route => {
        api.registerRoute(route);
      });
    }

    this.plugins.set(plugin.name, plugin);
  }

  async unload(pluginName: string) {
    const plugin = this.plugins.get(pluginName);
    if (plugin) {
      const context = this.createContext();
      await plugin.onUnload(context);
      this.plugins.delete(pluginName);
    }
  }
}

// 示例插件：自定义工具
const customToolsPlugin: Plugin = {
  name: 'custom-tools',
  version: '1.0.0',
  description: 'Custom tools for specific use case',

  async onLoad(context) {
    const { toolRegistry } = context;

    // 注册自定义工具
    toolRegistry.register({
      id: 'custom.my_tool',
      name: 'My Custom Tool',
      description: 'A custom tool for my needs',
      category: 'custom',
      executor: async (input, ctx) => {
        // 执行逻辑
        return { success: true, data: 'Done' };
      },
      schema: {
        input: {},
        output: {},
      },
      permissions: [],
    });
  },

  async onUnload(context) {
    // 清理逻辑
  },
};
```

---

## 📊 优化后的架构图

```
┌──────────────────────────────────────────────────────────┐
│                      Frontend (React)                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │   Agent UI   │  │   Tool UI    │  │ Terminal UI  │   │
│  └──────────────┘  └──────────────┘  └──────────────┘   │
└────────────────────────┬─────────────────────────────────┘
                         │ WebSocket + HTTP
                         ▼
┌──────────────────────────────────────────────────────────┐
│                      Backend (Node.js)                    │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │   Agent      │  │   Tool       │  │  Session     │   │
│  │  Manager     │  │  Registry    │  │  Manager     │   │
│  └──────────────┘  └──────────────┘  └──────────────┘   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │   Event      │  │   Plugin     │  │  Metrics     │   │
│  │  Emitter     │  │  Manager     │  │  Collector   │   │
│  └──────────────┘  └──────────────┘  └──────────────┘   │
└────────────────────────┬─────────────────────────────────┘
                         │
                         ▼
┌──────────────────────────────────────────────────────────┐
│                  Claude Code CLI (node-pty)               │
└──────────────────────────────────────────────────────────┘
```

---

## 🎯 优化后的优势

### 1. 可扩展性
- 插件系统支持第三方扩展
- 工具系统可以注册新工具
- Agent 可以有不同配置

### 2. 可维护性
- 清晰的模块划分
- 事件驱动的架构
- 完整的类型定义

### 3. 可观测性
- 日志、指标、追踪三位一体
- 完善的错误处理
- 详细的性能监控

### 4. 灵活性
- 多模型支持
- 自定义工具
- 事件钩子

---

## 📝 实现优先级

### Phase 1: 核心优化（2-3 天）
- [ ] 实现 Agent 系统
- [ ] 实现工具注册表
- [ ] 重构数据库模型

### Phase 2: 事件系统（1-2 天）
- [ ] 实现事件发射器
- [ ] 添加事件处理
- [ ] 集成到 WebSocket

### Phase 3: 可观测性（2-3 天）
- [ ] 实现日志系统
- [ ] 实现指标收集
- [ ] 实现追踪系统

### Phase 4: 插件系统（2-3 天）
- [ ] 实现插件管理器
- [ ] 创建插件接口
- [ ] 实现示例插件

---

## 🚀 下一步

基于这些优化，我们现在可以：
1. 更新数据库模型以支持 Agent
2. 重构 CLI 包装器以支持工具系统
3. 添加事件系统到后端
4. 实现可观测性系统
5. 开发插件系统基础

老板，你觉得这个优化方案如何？我们可以立即开始实现，或者你想先讨论一下某些具体的设计细节？

---

**文档版本**: v2.0
**创建日期**: 2026-04-01
**状态**: 优化方案草案
