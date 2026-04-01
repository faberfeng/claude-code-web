import { getEventEmitter } from './EventEmitter';

export type ToolCategory =
  | 'file'
  | 'terminal'
  | 'git'
  | 'system'
  | 'custom';

export interface ToolExecutor {
  execute(input: any, context: ExecutionContext): Promise<ToolResult>;
}

export interface Tool {
  id: string;
  name: string;
  description: string;
  category: ToolCategory;
  executor: ToolExecutor;
  schema: {
    input?: any;
    output?: any;
  };
  permissions: string[];
  metadata?: {
    icon?: string;
    tags?: string[];
    examples?: any[];
  };
}

export interface ToolResult {
  success: boolean;
  data?: any;
  error?: string;
  metadata?: {
    tokensUsed?: number;
    executionTime?: number;
    [key: string]: any;
  };
}

export interface ExecutionContext {
  agentId: string;
  sessionId: string;
  workDir: string;
  environment: Record<string, string>;
}

export class ToolRegistry {
  private tools: Map<string, Tool> = new Map();

  register(tool: Tool) {
    if (this.tools.has(tool.id)) {
      throw new Error(`Tool with id ${tool.id} already exists`);
    }
    this.tools.set(tool.id, tool);

    // 触发事件
    getEventEmitter().emit('tool.executed.tool_created', {
      toolId: tool.id,
      toolName: tool.name,
    });
  }

  unregister(toolId: string) {
    this.tools.delete(toolId);
  }

  get(toolId: string): Tool | undefined {
    return this.tools.get(toolId);
  }

  has(toolId: string): boolean {
    return this.tools.has(toolId);
  }

  list(category?: ToolCategory): Tool[] {
    if (category) {
      return Array.from(this.tools.values()).filter(
        t => t.category === category
      );
    }
    return Array.from(this.tools.values());
  }

  search(query: string): Tool[] {
    const lowerQuery = query.toLowerCase();
    return Array.from(this.tools.values()).filter(tool => {
      const nameMatch = tool.name.toLowerCase().includes(lowerQuery);
      const descMatch = tool.description.toLowerCase().includes(lowerQuery);
      const tagMatch = tool.metadata?.tags?.some(tag =>
        tag.toLowerCase().includes(lowerQuery)
      );
      return nameMatch || descMatch || tagMatch;
    });
  }

  async execute(
    toolId: string,
    input: any,
    context: ExecutionContext
  ): Promise<ToolResult> {
    const tool = this.get(toolId);
    if (!tool) {
      throw new Error(`Tool ${toolId} not found`);
    }

    const startTime = Date.now();

    try {
      // 触发执行前事件
      getEventEmitter().emit('tool.executed.before', {
        toolId,
        input,
        context,
      });

      // 执行工具
      const result = await tool.executor.execute(input, context);

      // 记录执行时间
      const executionTime = Date.now() - startTime;
      result.metadata = {
        ...result.metadata,
        executionTime,
      };

      // 触发执行后事件
      getEventEmitter().emit('tool.executed.after', {
        toolId,
        result,
        context,
      });

      return result;
    } catch (error) {
      const executionTime = Date.now() - startTime;

      const errorResult: ToolResult = {
        success: false,
        error: error instanceof Error ? error.message : String(error),
        metadata: {
          executionTime,
        },
      };

      // 触发工具错误事件
      getEventEmitter().emit('tool.error', {
        toolId,
        error: error instanceof Error ? error.message : String(error),
        input,
        context,
      });

      return errorResult;
    }
  }
}

// 单例实例
let toolRegistryInstance: ToolRegistry | null = null;

export function getToolRegistry(): ToolRegistry {
  if (!toolRegistryInstance) {
    toolRegistryInstance = new ToolRegistry();
  }
  return toolRegistryInstance;
}
