import { getSequelize } from '../index';
import { DataTypes } from 'sequelize';

// 导入模型类
import { Session as SessionClass } from './Session';
import { ModelConfig as ModelConfigClass } from './ModelConfig';
import { File as FileClass } from './File';

// 初始化模型的函数
export function initModels() {
  const sequelize = getSequelize();
  const { DataTypes, UUIDV4, NOW, ENUM } = sequelize.Sequelize;

  // 初始化 Session
  SessionClass.init(
    {
      id: {
        type: DataTypes.STRING(36),
        primaryKey: true,
        defaultValue: UUIDV4,
      },
      socketId: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      modelId: {
        type: DataTypes.STRING(36),
        allowNull: true,
      },
      status: {
        type: ENUM('active', 'closed', 'disconnected'),
        defaultValue: 'active',
      },
      commands: {
        type: DataTypes.JSON,
        defaultValue: [],
      },
    },
    {
      sequelize,
      tableName: 'sessions',
      modelName: 'Session',
      timestamps: true,
    }
  );

  // 初始化 ModelConfig
  ModelConfigClass.init(
    {
      id: {
        type: DataTypes.STRING(36),
        primaryKey: true,
        defaultValue: UUIDV4,
      },
      name: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
      },
      apiKey: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      baseUrl: {
        type: DataTypes.STRING(500),
        allowNull: false,
      },
      model: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      isDefault: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      sequelize,
      tableName: 'model_configs',
      modelName: 'ModelConfig',
      timestamps: true,
    }
  );

  // 初始化 File
  FileClass.init(
    {
      path: {
        type: DataTypes.STRING(500),
        allowNull: false,
        primaryKey: true,
      },
      content: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      size: {
        type: DataTypes.BIGINT,
        defaultValue: 0,
      },
      created: {
        type: DataTypes.DATE,
        defaultValue: NOW,
      },
      modified: {
        type: DataTypes.DATE,
        defaultValue: NOW,
      },
    },
    {
      sequelize,
      tableName: 'files',
      modelName: 'File',
      timestamps: false,
    }
  );

  // 建立关联
  ModelConfigClass.hasMany(SessionClass, {
    foreignKey: 'modelId',
    as: 'sessions',
  });

  SessionClass.belongsTo(ModelConfigClass, {
    foreignKey: 'modelId',
    as: 'model',
  });

  // 导出初始化后的模型
  return {
    Session: SessionClass,
    ModelConfig: ModelConfigClass,
    File: FileClass,
  };
}

// 导出类型和类
export * from './Session';
export * from './ModelConfig';
export * from './File';
