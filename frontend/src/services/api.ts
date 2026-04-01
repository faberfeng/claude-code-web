import axios, { AxiosInstance } from 'axios';
import { message } from 'antd';

// 创建 axios 实例
const api: AxiosInstance = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 请求拦截器
api.interceptors.request.use(
  (config) => {
    // 可以在这里添加 token
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 响应拦截器
api.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    const errorMessage = error.response?.data?.error || error.message || '请求失败';
    message.error(errorMessage);
    return Promise.reject(error);
  }
);

// ==================== 类型定义 ====================

export interface Agent {
  id: string;
  name: string;
  description?: string;
  status: 'idle' | 'busy' | 'error';
  config: {
    model: {
      provider: string;
      apiKey: string;
      baseUrl?: string;
      modelName: string;
    };
    permissions: {
      tools: string[];
      paths: string[];
      commands: string[];
      bypassSafety: boolean;
    };
    preferences: {
      effort: 'low' | 'medium' | 'high' | 'max';
      temperature?: number;
      maxTokens?: number;
    };
  };
  state: {
    currentTask?: string;
    lastActivity: Date;
    metrics: {
      totalRequests: number;
      totalTokens: number;
      errors: number;
    };
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface Session {
  id: string;
  socketId: string;
  modelId?: string;
  status: 'active' | 'closed' | 'disconnected';
  commands: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ModelConfig {
  id: string;
  name: string;
  apiKey: string;
  baseUrl: string;
  model: string;
  isDefault: boolean;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Command {
  id: string;
  name: string;
  description: string;
  command: string;
  category: string;
  icon?: string;
  常用?: boolean;
}

// ==================== Agent API ====================

export const agentApi = {
  // 获取所有 Agent
  getAll: async (): Promise<{ agents: Agent[] }> => {
    return api.get('/agents');
  },

  // 获取 Agent
  get: async (id: string): Promise<{ agent: Agent }> => {
    return api.get(`/agents/${id}`);
  },

  // 创建 Agent
  create: async (data: Partial<Agent>): Promise<{ agent: Agent }> => {
    return api.post('/agents', data);
  },

  // 更新 Agent
  update: async (id: string, data: Partial<Agent>): Promise<{ agent: Agent }> => {
    return api.put(`/agents/${id}`, data);
  },

  // 删除 Agent
  delete: async (id: string): Promise<{ message: string }> => {
    return api.delete(`/agents/${id}`);
  },
};

// ==================== Session API ====================

export const sessionApi = {
  // 创建会话
  create: async (data: { modelId?: string } = {}): Promise<{ session: Session }> => {
    return api.post('/sessions', data);
  },

  // 获取所有会话
  getAll: async (): Promise<{ sessions: Session[] }> => {
    return api.get('/sessions');
  },

  // 获取会话
  get: async (id: string): Promise<{ session: Session }> => {
    return api.get(`/sessions/${id}`);
  },

  // 删除会话
  delete: async (id: string): Promise<{ message: string }> => {
    return api.delete(`/sessions/${id}`);
  },

  // 清理过期会话
  cleanup: async (days: number = 7): Promise<{ message: string }> => {
    return api.post('/sessions/cleanup', { days });
  },
};

// ==================== Model Config API ====================

export interface GetModelsResponse {
  models: ModelConfig[];
}
export interface GetModelResponse {
  model: ModelConfig | null;
}

export const modelApi = {
  // 获取所有模型配置
  getAll: async (): Promise<GetModelsResponse> => {
    return api.get('/models');
  },

  // 获取默认模型配置
  getDefault: async (): Promise<GetModelResponse> => {
    return api.get('/models/default');
  },

  // 创建模型配置
  create: async (data: {
    name: string;
    apiKey: string;
    baseUrl: string;
    model: string;
    isDefault?: boolean;
    description?: string;
  }): Promise<{ model: ModelConfig }> => {
    return api.post('/models', data);
  },

  // 更新模型配置
  update: async (
    id: string,
    data: {
      name?: string;
      apiKey?: string;
      baseUrl?: string;
      model?: string;
      isDefault?: boolean;
      description?: string;
    }
  ): Promise<{ model: ModelConfig }> => {
    return api.put(`/models/${id}`, data);
  },

  // 删除模型配置
  delete: async (id: string): Promise<{ message: string }> => {
    return api.delete(`/models/${id}`);
  },

  // 设置默认模型
  setDefault: async (id: string): Promise<{ model: ModelConfig }> => {
    return api.post(`/models/${id}/set-default`);
  },
};

// ==================== File API ====================

export const fileApi = {
  // 读取文件
  read: async (filePath: string): Promise<{
    path: string;
    content: string;
    size: number;
    modified: Date;
  }> => {
    return api.get('/files/read', { params: { filePath } });
  },

  // 写入文件
  write: async (filePath: string, content: string): Promise<{
    message: string;
    path: string;
  }> => {
    return api.post('/files/write', { filePath, content });
  },

  // 删除文件
  delete: async (filePath: string): Promise<{
    message: string;
    path: string;
  }> => {
    return api.delete('/files/delete', { data: { filePath } });
  },

  // 列出目录
  list: async (dirPath?: string): Promise<{
    path: string;
    files: Array<{
      name: string;
      type: 'directory' | 'file';
      path: string;
    }>;
  }> => {
    return api.get('/files/list', { params: { dirPath } });
  },

  // 获取文件统计
  stat: async (filePath: string): Promise<{
    path: string;
    size: number;
    created: Date;
    modified: Date;
    type: 'directory' | 'file';
  }> => {
    return api.get('/files/stat', { params: { filePath } });
  },
};

// ==================== Command API ====================

export interface GetCommandsResponse {
  commands: Command[];
  grouped: Record<string, Command[]>;
  categories: string[];
}
export interface GetCommandResponse {
  command: Command;
}
export interface SuggestCommandsResponse {
  suggestions: Command[];
}

export const commandApi = {
  // 获取所有命令
  getAll: async (params?: {
    category?: string;
    常用?: string;
  }): Promise<GetCommandsResponse> => {
    return api.get('/commands', { params });
  },

  // 获取单个命令
  get: async (id: string): Promise<GetCommandResponse> => {
    return api.get(`/commands/${id}`);
  },

  // 命令建议
  suggest: async (input: string): Promise<SuggestCommandsResponse> => {
    return api.post('/commands/suggest', { input });
  },
};

// ==================== 便捷导出 ====================

export const getSessions = sessionApi.getAll;
export const deleteSession = sessionApi.delete;
export const createSession = sessionApi.create;
export const getCommands = commandApi.getAll;
export const getModels = modelApi.getAll;
export const createModel = modelApi.create;
export const updateModel = modelApi.update;
export const deleteModel = modelApi.delete;
export const setDefaultModel = modelApi.setDefault;

export default api;
