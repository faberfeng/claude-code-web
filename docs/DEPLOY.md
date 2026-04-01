# Claude Code Web GUI - 部署指南

本文档详细介绍如何在不同环境中部署 Claude Code Web GUI。

---

## 📋 部署前准备

### 系统要求

**最低配置**:
- CPU: 2 核心
- 内存: 4 GB RAM
- 磁盘: 20 GB 可用空间

**推荐配置**:
- CPU: 4 核心
- 内存: 8 GB RAM
- 磁盘: 50 GB 可用空间
+ SSD

### 软件要求

- Docker >= 20.10
- Docker Compose >= 2.0
- (可选) Nginx >= 1.20

---

## 🐳 Docker 部署（推荐）

### 快速开始

1. **克隆项目**
```bash
git clone <your-repo-url> claude-code-web
cd claude-code-web
```

2. **配置环境变量**
```bash
# 复制示例配置
cp .env.example backend/.env

# 编辑配置
vi backend/.env
```

3. **构建并启动**
```bash
# 构建镜像
docker-compose build

# 启动服务
docker-compose up -d

# 查看日志
docker-compose logs -f claude-web
```

4. **访问应用**
```
http://your-server-ip:3000
```

### 配置说明

在 `docker-compose.yml` 中配置卷挂载：

```yaml
volumes:
  # 工作目录（需要访问的本地文件）
  - ./workspace:/app/workspace
  # 数据持久化
  - ./data:/app/data
  # 上传文件
  - ./uploads:/app/uploads
```

**重要事项**:
- `workspace` 目录必须包含你需要访问的文件
- 确保 Docker 容器有读写权限
- 可以挂载多个工作目录

### 使用外部数据库

#### MySQL 配置
```yaml
services:
  claude-web:
    environment:
      - DB_TYPE=mysql
      - DB_HOST=mysql
      - DB_PORT=3306
      - DB_NAME=claude_web
      - DB_USER=root
      - DB_PASSWORD=password

  mysql:
    image: mysql:8.0
    environment:
      - MYSQL_ROOT_PASSWORD=password
      - MYSQL_DATABASE=claude_web
    volumes:
      - mysql-data:/var/lib/mysql
```

#### PostgreSQL 配置
```yaml
services:
  claude-web:
    environment:
      - DB_TYPE=postgres
      - DB_HOST=postgres
      - DB_PORT=5432
      - DB_NAME=claude_web
      - DB_USER=postgres
      - DB_PASSWORD=password

  postgres:
    image: postgres:15
    environment:
      - POSTGRES_PASSWORD=password
      - POSTGRES_DB=claude_web
```

### 健康检查

```bash
# 检查容器状态
docker-compose ps

# 查看健康检查日志
docker inspect claude-web | grep -A 10 Health

# 进入容器调试
docker-compose exec claude-web sh
```

---

## 🔧 手动部署

### 后端部署

1. **安装依赖**
```bash
cd backend
npm install
```

2. **配置环境变量**
```bash
cp .env.example .env
vi .env
```

3. **构建**
```bash
npm run build
```

4. **启动**
```bash
npm start
# 或使用 PM2
pm2 start dist/server.js --name claude-web
```

### 前端部署

1. **安装依赖**
```bash
cd frontend
npm install
```

2. **构建**
```bash
npm run build
```

3. **部署到 Nginx**
```bash
# 复制 dist 目录到 Nginx 根目录
cp -r dist/* /var/www/claude-web/
```

---

## 🌐 Nginx 反向代理配置

### 基础配置

创建 `/etc/nginx/sites-available/claude-web`:

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # 前端静态文件
    location / {
        root /var/www/claude-web;
        try_files $uri $uri/ /index.html;
    }

    # API 代理
    location /api {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # WebSocket 代理
    location /socket.io {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # 上传文件大小限制
    client_max_body_size 10M;
}
```

### 启用配置

```bash
# 创建软链接
sudo ln -s /etc/nginx/sites-available/claude-web /etc/nginx/sites-enabled/

# 测试配置
sudo nginx -t

# 重载 Nginx
sudo systemctl reload nginx
```

---

## 🔒 HTTPS 配置（Let's Encrypt）

### 安装 Certbot

```bash
# Ubuntu/Debian
sudo apt install certbot python3-certbot-nginx

# CentOS/RHEL
sudo yum install certbot python3-certbot-nginx
```

### 获取证书

```bash
sudo certbot --nginx -d your-domain.com
```

### 自动续期

```bash
# 测试续期
sudo certbot renew --dry-run

# 自动续期已配置
# /etc/cron.d/certbot
```

---

## 📊 部署后验证

### 健康检查

```bash
# 检查服务状态
curl http://localhost:3000/health

# 检查数据库连接
curl http://localhost:3000/api/models
```

### 功能测试

1. **测试会话创建**
   - 点击"新建会话"
   - 验证终端能正常启动

2. **测试命令执行**
   - 使用快捷按钮执行 `--help`
   - 验证输出正常显示

3. **测试文件访问**
   - 浏览文件列表
   - 读取文件内容

4. **测试配置管理**
   - 添加新模型配置
   - 设置默认模型

---

## 🔍 故障排查

### 常见问题

#### 1. 容器无法启动

```bash
# 查看日志
docker-compose logs claude-web

# 检查端口占用
sudo netstat -tulnp | grep 3000

# 重建容器
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

#### 2. 文件访问失败

**问题**: 权限不足

**解决**:
```bash
# 检查目录权限
ls -la ./workspace

# 修改权限
sudo chown -R $(id -u):$(id -g) ./workspace

# 或在 docker-compose.yml 中设置用户
user: "1000:1000"
```

#### 3. WebSocket 连接失败

**问题**: Nginx 配置错误

**解决**: 确保正确配置了 WebSocket 升级头

```nginx
proxy_set_header Upgrade $http_upgrade;
proxy_set_header Connection "upgrade";
```

#### 4. 数据库连接失败

```bash
# 检查数据库容器状态
docker-compose ps mysql

# 进入数据库容器
docker-compose exec mysql mysql -uroot -p

# 检查数据库配置
cat backend/.env | grep DB_
```

### 日志查看

```bash
# 查看所有日志
docker-compose logs

# 查看特定服务日志
docker-compose logs claude-web

# 实时跟踪日志
docker-compose logs -f claude-web

# 查看最近 100 行
docker-compose logs --tail=100 claude-web
```

---

## 📈 性能优化

### 1. 资源限制

在 `docker-compose.yml` 中添加:

```yaml
services:
  claude-web:
    deploy:
      resources:
        limits:
          cpus: '2'
          memory: 4G
        reservations:
          cpus: '1'
          memory: 2G
```

### 2. 缓存配置

```nginx
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
```

### 3. 压缩

```nginx
gzip on;
gzip_vary on;
gzip_min_length 1024;
gzip_types text/plain text/css text/xml text/javascript
           application/x-javascript application/xml+rss
           application/json application/javascript;
```

---

## 🔄 更新部署

### 更新流程

```bash
# 1. 备份数据
cp -r data data.backup.$(date +%Y%m%d)

# 2. 拉取最新代码
git pull

# 3. 重新构建
docker-compose build

# 4. 停止服务
docker-compose down

# 5. 启动新版本
docker-compose up -d

# 6. 验证
docker-compose logs -f claude-web
```

### 回滚

```bash
# 停止服务
docker-compose down

# 恢复备份
rm -rf data
mv data.backup.YYYYMMDD data

# 重启服务
docker-compose up -d
```

---

## 📞 技术支持

遇到问题？请查看：
- [故障排查文档](TROUBLESHOOTING.md)
- [运维文档](OPS.md)
- GitHub Issues

---

**文档版本**: v1.0
**更新日期**: 2026-04-01
