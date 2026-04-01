import Sequelize from 'sequelize';
import path from 'path';
import fs from 'fs';

let sequelize: Sequelize.Sequelize | null = null;

export function initDatabase(): Promise<Sequelize.Sequelize> {
  if (sequelize) {
    return Promise.resolve(sequelize);
  }

  const dbType = process.env.DB_TYPE || 'sqlite';

  // 根据环境变量配置数据库连接
  switch (dbType) {
    case 'mysql':
      sequelize = new Sequelize.Sequelize(
        process.env.DB_NAME || 'claude_web',
        process.env.DB_USER || 'root',
        process.env.DB_PASSWORD || '',
        {
          host: process.env.DB_HOST || 'localhost',
          port: parseInt(process.env.DB_PORT || '3306', 10),
          dialect: 'mysql',
          logging: process.env.NODE_ENV === 'development' ? console.log : false,
        }
      );
      break;

    case 'postgres':
      sequelize = new Sequelize.Sequelize(
        process.env.DB_NAME || 'claude_web',
        process.env.DB_USER || 'postgres',
        process.env.DB_PASSWORD || '',
        {
          host: process.env.DB_HOST || 'localhost',
          port: parseInt(process.env.DB_PORT || '5432', 10),
          dialect: 'postgres',
          logging: process.env.NODE_ENV === 'development' ? console.log : false,
        }
      );
      break;

    case 'sqlite':
    default:
      // 确保数据库目录存在
      const dbDir = path.join(process.cwd(), 'data');
      if (!fs.existsSync(dbDir)) {
        fs.mkdirSync(dbDir, { recursive: true });
      }
      
      const dbPath = process.env.DB_PATH || path.join(dbDir, 'claude.db');
      sequelize = new Sequelize.Sequelize({
        dialect: 'sqlite',
        storage: dbPath,
        logging: process.env.NODE_ENV === 'development' ? console.log : false,
      });
      break;
  }

  // 测试连接
  return sequelize
    .authenticate()
    .then(() => {
      console.log('✅ Database connection established successfully');
      return sequelize!;
    })
    .catch((error) => {
      console.error('❌ Unable to connect to the database:', error);
      throw error;
    });
}

export async function initModels(): Promise<void> {
  if (!sequelize) {
    throw new Error('Database not initialized');
  }

  // 导入并初始化模型
  const { initModels: initModelClasses } = await import('./models');
  initModelClasses();

  // 同步数据库
  return sequelize
    .sync({ alter: true })
    .then(() => {
      console.log('✅ Database synchronized');
    })
    .catch((error) => {
      console.error('❌ Error synchronizing database:', error);
      throw error;
    });
}

export function getSequelize(): Sequelize.Sequelize {
  if (!sequelize) {
    throw new Error('Database not initialized');
  }
  return sequelize;
}

export { sequelize };
