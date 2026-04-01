import { DataTypes, Model } from 'sequelize';
import { getSequelize } from '../index';

export class Agent extends Model {
  declare id: string;
  declare name: string;
  declare description?: string;
  declare status: 'idle' | 'busy' | 'error';
  declare config: {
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
  declare state: {
    currentTask?: string;
    lastActivity: Date;
    metrics: {
      totalRequests: number;
      totalTokens: number;
      errors: number;
    };
  };
  declare createdAt: Date;
  declare updatedAt: Date;
}

Agent.init(
  {
    id: {
      type: DataTypes.STRING(36),
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM('idle', 'busy', 'error'),
      defaultValue: 'idle',
    },
    config: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: {
        model: {
          provider: 'anthropic',
          apiKey: '',
          modelName: 'claude-3-opus-20240229',
        },
        permissions: {
          tools: ['*'],
          paths: ['/'],
          commands: ['*'],
          bypassSafety: false,
        },
        preferences: {
          effort: 'medium',
        },
      },
    },
    state: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: {
        lastActivity: new Date(),
        metrics: {
          totalRequests: 0,
          totalTokens: 0,
          errors: 0,
        },
      },
    },
  },
  {
    sequelize: getSequelize(),
    tableName: 'agents',
    modelName: 'Agent',
    timestamps: true,
    indexes: [
      {
        fields: ['status'],
      },
      {
        fields: ['name'],
      },
    ],
  }
);
