import { Router, Request, Response } from 'express';
import { ModelConfig } from '../db/models';

const router = Router();

// 获取所有模型配置
router.get('/', async (req: Request, res: Response) => {
  try {
    const models = await ModelConfig.findAll({
      order: [['createdAt', 'DESC']],
    });
    res.json({ models });
  } catch (error) {
    console.error('Error fetching models:', error);
    res.status(500).json({ error: 'Failed to fetch models' });
  }
});

// 获取默认模型配置
router.get('/default', async (req: Request, res: Response) => {
  try {
    const defaultModel = await ModelConfig.findOne({
      where: { isDefault: true },
    });
    res.json({ model: defaultModel });
  } catch (error) {
    console.error('Error fetching default model:', error);
    res.status(500).json({ error: 'Failed to fetch default model' });
  }
});

// 创建新模型配置
router.post('/', async (req: Request, res: Response) => {
  try {
    const { name, apiKey, baseUrl, model, isDefault, description } = req.body;

    if (!name || !apiKey || !baseUrl || !model) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const newModel = await ModelConfig.create({
      name,
      apiKey,
      baseUrl,
      model,
      isDefault: isDefault || false,
      description,
    });

    res.status(201).json({ model: newModel });
  } catch (error) {
    console.error('Error creating model:', error);
    res.status(500).json({ error: 'Failed to create model' });
  }
});

// 更新模型配置
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, apiKey, baseUrl, model, isDefault, description } = req.body;

    const modelConfig = await ModelConfig.findByPk(id);
    if (!modelConfig) {
      return res.status(404).json({ error: 'Model not found' });
    }

    await modelConfig.update({
      name,
      apiKey,
      baseUrl,
      model,
      isDefault,
      description,
    });

    res.json({ model: modelConfig });
  } catch (error) {
    console.error('Error updating model:', error);
    res.status(500).json({ error: 'Failed to update model' });
  }
});

// 删除模型配置
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const modelConfig = await ModelConfig.findByPk(id);
    if (!modelConfig) {
      return res.status(404).json({ error: 'Model not found' });
    }

    await modelConfig.destroy();
    res.json({ message: 'Model deleted successfully' });
  } catch (error) {
    console.error('Error deleting model:', error);
    res.status(500).json({ error: 'Failed to delete model' });
  }
});

// 设置默认模型
router.post('/:id/set-default', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // 取消所有默认设置
    await ModelConfig.update({ isDefault: false }, { where: {} });

    // 设置新的默认模型
    const modelConfig = await ModelConfig.findByPk(id);
    if (!modelConfig) {
      return res.status(404).json({ error: 'Model not found' });
    }

    await modelConfig.update({ isDefault: true });
    res.json({ model: modelConfig });
  } catch (error) {
    console.error('Error setting default model:', error);
    res.status(500).json({ error: 'Failed to set default model' });
  }
});

export { router };
