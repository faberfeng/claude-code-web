import { Router, Request, Response } from 'express';
import fs from 'fs/promises';
import path from 'path';
import { File } from '../db/models';

const router = Router();
const WORK_DIR = process.env.WORK_DIR || '/tmp';

// 读取文件
router.get('/read', async (req: Request, res: Response) => {
  try {
    const { filePath } = req.query;
    if (!filePath || typeof filePath !== 'string') {
      return res.status(400).json({ error: 'File path is required' });
    }

    // 安全检查：确保文件路径在工作目录内
    const resolvedPath = path.resolve(WORK_DIR, filePath);
    if (!resolvedPath.startsWith(WORK_DIR)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const content = await fs.readFile(resolvedPath, 'utf-8');
    const stats = await fs.stat(resolvedPath);

    res.json({
      path: filePath,
      content,
      size: stats.size,
      modified: stats.mtime,
    });
  } catch (error) {
    console.error('Error reading file:', error);
    res.status(500).json({ error: 'Failed to read file' });
  }
});

// 写入文件
router.post('/write', async (req: Request, res: Response) => {
  try {
    const { filePath, content } = req.body;
    if (!filePath || content === undefined) {
      return res.status(400).json({ error: 'File path and content are required' });
    }

    // 安全检查
    const resolvedPath = path.resolve(WORK_DIR, filePath);
    if (!resolvedPath.startsWith(WORK_DIR)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // 确保目录存在
    const dir = path.dirname(resolvedPath);
    await fs.mkdir(dir, { recursive: true });

    // 写入文件
    await fs.writeFile(resolvedPath, content, 'utf-8');

    res.json({
      message: 'File written successfully',
      path: filePath,
    });
  } catch (error) {
    console.error('Error writing file:', error);
    res.status(500).json({ error: 'Failed to write file' });
  }
});

// 删除文件
router.delete('/delete', async (req: Request, res: Response) => {
  try {
    const { filePath } = req.body;
    if (!filePath) {
      return res.status(400).json({ error: 'File path is required' });
    }

    // 安全检查
    const resolvedPath = path.resolve(WORK_DIR, filePath);
    if (!resolvedPath.startsWith(WORK_DIR)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // 检查文件是否存在
    const stats = await fs.stat(resolvedPath);
    if (stats.isDirectory()) {
      return res.status(400).json({ error: 'Cannot delete directories' });
    }

    // 删除文件
    await fs.unlink(resolvedPath);

    res.json({
      message: 'File deleted successfully',
      path: filePath,
    });
  } catch (error) {
    console.error('Error deleting file:', error);
    res.status(500).json({ error: 'Failed to delete file' });
  }
});

// 列出目录
router.get('/list', async (req: Request, res: Response) => {
  try {
    const { dirPath = '.' } = req.query;
    if (typeof dirPath !== 'string') {
      return res.status(400).json({ error: 'Directory path must be a string' });
    }

    // 安全检查
    const resolvedPath = path.resolve(WORK_DIR, dirPath);
    if (!resolvedPath.startsWith(WORK_DIR)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const entries = await fs.readdir(resolvedPath, { withFileTypes: true });
    const files = entries.map(entry => ({
      name: entry.name,
      type: entry.isDirectory() ? 'directory' : 'file',
      path: path.join(dirPath, entry.name),
    }));

    res.json({
      path: dirPath,
      files,
    });
  } catch (error) {
    console.error('Error listing directory:', error);
    res.status(500).json({ error: 'Failed to list directory' });
  }
});

// 获取文件统计信息
router.get('/stat', async (req: Request, res: Response) => {
  try {
    const { filePath } = req.query;
    if (!filePath || typeof filePath !== 'string') {
      return res.status(400).json({ error: 'File path is required' });
    }

    // 安全检查
    const resolvedPath = path.resolve(WORK_DIR, filePath);
    if (!resolvedPath.startsWith(WORK_DIR)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const stats = await fs.stat(resolvedPath);
    res.json({
      path: filePath,
      size: stats.size,
      created: stats.birthtime,
      modified: stats.mtime,
      type: stats.isDirectory() ? 'directory' : 'file',
    });
  } catch (error) {
    console.error('Error getting file stats:', error);
    res.status(500).json({ error: 'Failed to get file stats' });
  }
});

// 上传文件（暂未实现 multipart）
// router.post('/upload', /* TODO */);

export { router };
