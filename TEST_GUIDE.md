# 快速启动测试指南

> 2026-04-01

---

## 🔧 自动启动（推荐）

使用我创建的启动脚本：

```bash
cd /Volumes/KINGSTON/faber_mac/claude-code-web
./start-dev.sh
```

这个脚本会自动：
1. ✅ 安装后端依赖
2. ✅ 安装前端依赖
3. ✅ 创建 .env 文件
4. ✅ 初始化数据库
5. ✅ 启动后端服务
6. ✅ 启动前端服务

---

## 🧪 手动启动

### 方式一：分别启动

**后端**：
```bash
cd /Volumes/KINGSTON/faber_mac/claude-code-web/backend
npm run dev
# 监听端口: 3000
```

**前端**（新终端）：
```bash
cd /Volumes/KINGSTON/faber_mac/claude-code-web/frontend
npm run dev
# 监听端口: 5173
```

### 方式二：并行启动（后台运行）

```bash
# 启动后端（后台）
cd /Volumes/KINGSTON/faber_mac/claude-code-web/backend
npm run dev &

# 启动前端（后台）
cd /Volumes/KINGSTON/faber_mac/claude-code-web/frontend
npm run dev &
```

### 方式三：使用 Docker（推荐生产环境）

```bash
cd /Volumes/KINGSTON/faber_mac/claude-code-web
docker-compose up
```

---

## 📍 访问地址

- **前端应用**: http://localhost:5173
- **后端 API**: http://localhost:3000
- **WebSocket**: ws://localhost:3000

---

## 🧪 测试清单

启动后，请测试以下功能：

### 1. 首页测试
- [ ] 页面正常加载
- [ ] 会话列表显示
- [ ] "新建会话"按钮可用
- [ ] 左侧会话列表交互
- [ ] 中间终端显示
- [ ] 右侧指令面板

### 2. 终端测试
- [ ] 点击"新建会话"
- [ ] 终端正常显示
- [ ] WebSocket 连接成功（状态：已连接）
- [ ] 终端输入框可输入
- [ ] 快捷指令按钮有效

### 3. 文件浏览器测试
- [ ] 点击"文件浏览器"
- [ ] 文件树正常显示
- [ ] 搜索功能工作
- [ ] 创建文件/文件夹
- [ ] 打开文件编辑
- [ ] 保存文件

### 4. 设置页面测试
- [ ] 点击"设置"
- [ ] 模型配置标签页正常
- [ ] 添加模型配置
- [ ] 编辑模型配置
- [ ] 删除模型配置
- [ ] 设置默认模型
- [ ] 通用设置
- [ ] 通知设置
- [ ] 性能优化设置

### 5. API 测试
- [ ] 后端健康检查：http://localhost:3000/health
- [ ] API 响应正常
- [ ] WebSocket 连接正常

---

## 🐛 常见问题

### 1. 端口被占用
```bash
# 查找占用端口的进程
lsof -ti:3000  # 后端端口
lsof -ti:5173  # 前端端口

# 杀死进程
kill -9 <PID>
```

### 2. 依赖安装失败
```bash
# 清理缓存重装
rm -rf node_modules package-lock.json
npm install
```

### 3. WebSocket 连接失败
- 检查后端服务是否运行
- 检查防火墙设置
- 检查浏览器控制台错误

### 4. TypeScript 错误
```bash
# 重新编译
cd backend
npm run build
```

---

## 📊 预期效果

启动成功后，你应该看到：

**后端输出**：
```
✅ Backend running on http://localhost:3000
✅ WebSocket server ready
✅ Database connected
```

**前端输出**：
```
  VITE v5.0.11  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
  ➜  press h to show help
```

---

## 🎯 下一步

测试通过后，你可以：

1. **优化功能** - 根据测试结果改进
2. **部署上线** - 使用 Docker 部署到服务器
3. **添加功能** - 实现待办事项中的功能
4. **用户认证** - 添加登录和权限管理

---

老板，依赖安装完成后，告诉我，我会帮你启动服务！🚀
