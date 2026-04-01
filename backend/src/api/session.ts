import { Router, Request, Response } from 'express';
import { Session, ModelConfig } from '../db/models';
import { v4 as uuidv4 } from 'uuid';
import { Op } from 'sequelize';

const router = Router();

// 创建新会话
router.post('/', async (req: Request, res: Response) => {
  try {
    const { modelId } = req.body;

    // 如果指定了 modelId，验证模型是否存在
    if (modelId) {
      const model = await ModelConfig.findByPk(modelId);
      if (!model) {
        return res.status(404).json({ error: 'Model not found' });
      }
    }

    // 创建新会话
    const session = await Session.create({
      id: uuidv4(),
      socketId: 'pending', // 将在 WebSocket 连接时更新
      modelId: modelId || null,
      status: 'active',
      commands: [],
    });

    res.status(201).json({ session });
  } catch (error) {
    console.error('Error creating session:', error);
    res.status(500).json({ error: 'Failed to create session' });
  }
});

// 获取所有会话
router.get('/', async (req: Request, res: Response) => {
  try {
    const sessions = await Session.findAll({
      order: [['createdAt', 'DESC']],
      limit: 100,
    });
    res.json({ sessions });
  } catch (error) {
    console.error('Error fetching sessions:', error);
    res.status(500).json({ error: 'Failed to fetch sessions' });
  }
});

// 获取特定会话
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const session = await Session.findByPk(id);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }
    res.json({ session });
  } catch (error) {
    console.error('Error fetching session:', error);
    res.status(500).json({ error: 'Failed to fetch session' });
  }
});

// 删除会话
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const session = await Session.findByPk(id);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    await session.destroy();
    res.json({ message: 'Session deleted successfully' });
  } catch (error) {
    console.error('Error deleting session:', error);
    res.status(500).json({ error: 'Failed to delete session' });
  }
});

// 清理过期会话
router.post('/cleanup', async (req: Request, res: Response) => {
  try {
    const { days = 7 } = req.body;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const deletedCount = await Session.destroy({
      where: {
        status: ['closed', 'disconnected'],
        updatedAt: {
          [Op.lt]: cutoffDate,
        },
      },
    });

    res.json({ message: `Cleaned up ${deletedCount} sessions` });
  } catch (error) {
    console.error('Error cleaning up sessions:', error);
    res.status(500).json({ error: 'Failed to clean up sessions' });
  }
});

export { router };
