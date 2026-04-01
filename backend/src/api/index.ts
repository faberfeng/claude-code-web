import { Router } from 'express';
import * as modelConfigRoutes from './modelConfig';
import * as sessionRoutes from './session';
import * as fileRoutes from './file';
import * as commandRoutes from './command';

const router = Router();

// 模型配置路由
router.use('/models', modelConfigRoutes.router);

// 会话路由
router.use('/sessions', sessionRoutes.router);

// 文件路由
router.use('/files', fileRoutes.router);

// 命令路由
router.use('/commands', commandRoutes.router);

export { router as apiRoutes };
