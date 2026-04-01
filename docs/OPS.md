# Claude Code Web GUI - 运维文档

本文档介绍 Claude Code Web GUI 的日常运维、监控和最佳实践。

---

## 📊 系统监控

### 健康检查

**端点**: `/health`

```bash
curl http://localhost:3000/health
```

**响应**:
```json
{
  "status": "ok",
  "timestamp": "2026-04-01T12:00:00.000Z"
}
```

### Docker 容器监控

```bash
# 查看容器状态
docker-compose ps

# 查看资源使用
docker stats claude-web

# 查看容器日志
docker-compose logs -f claude-web

# 查看最近的日志
docker-compose logs --tail=100 claude-web
```

### 系统资源监控

```bash
# CPU 使用率
top -i -b | head -n 5

# 内存使用
free -h

# 磁盘使用
df -h

# 网络连接
netstat -an | grep 3000
```

---

## 📈 性能指标

### 关键指标

| 指标 | 正常范围 | 警告阈值 | 严重阈值 |
|------|----------|----------|----------|
| CPU 使用率 | < 50% | 50-80% | > 80% |
| 内存使用 | < 70% | 70-85% | > 85% |
| 磁盘使用 | < 70% | 70-85% | > 85% |
| 响应时间 | < 200ms | 200-500ms | > 500ms |
| 错误率 | < 1% | 1-5% | > 5% |

### 日志分析

```bash
# 分析访问日志
tail -f nginx/access.log

# 分析错误日志
tail -f nginx/error.log

# 查看特定时间段的日志
grep "2026-04-01 10:" nginx/access.log

# 统计错误数量
grep -c "ERROR" logs/app.log
```

---

## 🔧 日常维护

### 数据库维护

#### 自动备份

创建备份脚本 `scripts/backup.sh`:

```bash
#!/bin/bash
BACKUP_DIR="/backup"
DATABASE_PATH="./data/claude.db"
DATE=$(date +%Y%m%d_%H%M%S)

# 创建备份目录
mkdir -p $BACKUP_DIR

# 备份数据库
cp $DATABASE_PATH $BACKUP_DIR/claude_${DATE}.db

# 压缩备份
gzip $BACKUP_DIR/claude_${DATE}.db

# 删除 7 天前的备份
find $BACKUP_DIR -name "claude_*.db.gz" -mtime +7 -delete

echo "Backup completed: claude_${DATE}.db.gz"
```

设置定时任务:
```bash
# 每天凌晨 2 点备份
0 2 * * * /path/to/scripts/backup.sh >> /var/log/backup.log 2>&1
```

#### 数据库优化

```bash
# 进入数据库容器
docker-compose exec claude-web sh

# 使用 SQLite 的 PRAGMA 命令
sqlite3 /app/data/claude.db "PRAGMA optimize;"

# 清理过期数据
sqlite3 /app/data/claude.db "DELETE FROM sessions WHERE status = 'closed' AND updated_at < datetime('now', '-7 days');"
```

### 日志管理

#### 配置日志轮转

创建 `/etc/logrotate.d/claude-web`:

```
/path/to/logs/*.log {
    daily
    rotate 30
    compress
    delaycompress
    missingok
    notifempty
    create 644 www-data www-data
    sharedscripts
    postrotate
        docker-compose --file /path/to/docker-compose.yml exec claude-web pkill -USR1 node
    endscript
}
```

#### 清理过期日志

```bash
# 清理 30 天前的日志
find logs/ -name "*.log" -mtime +30 -delete

# 清理 Docker 日志
docker system prune -a
```

### 磁盘空间管理

```bash
# 查看磁盘使用
df -h

# 查找大文件
find /app -type f -size +100M -exec ls -lh {} \;

# 清理 Docker 资源
docker system prune -a --volumes -f

# 清理未使用的 npm 包
npm cache clean --force
```

---

## 🔒 安全管理

### 1. 密钥管理

#### 定期更换 JWT 密钥

```bash
# 生成新密钥
NEW_SECRET=$(openssl rand -base64 32)

# 更新环境变量
sed -i "s/JWT_SECRET=.*/JWT_SECRET=${NEW_SECRET}/" backend/.env

# 重启服务
docker-compose restart claude-web
```

#### 存储 API 密钥

使用环境变量或密钥管理服务:
```bash
# 环境变量方式
ANTHROPIC_API_KEY=your-api-key

# Docker Secrets 方式
echo "your-api-key" | docker secret create anthropic_api_key -
```

### 2. 防火墙配置

```bash
# 只允许必要端口
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 22/tcp
sudo ufw deny 3000/tcp  # 内部端口不对外开放

# 启用防火墙
sudo ufw enable
```

### 3. 访问控制

#### Nginx IP 白名单

```nginx
location /api {
    allow 192.168.1.0/24;
    deny all;
    proxy_pass http://localhost:3000;
}
```

#### 基本认证

```nginx
location / {
    auth_basic "Restricted Access";
    auth_basic_user_file /etc/nginx/.htpasswd;
    proxy_pass http://localhost:3000;
}
```

生成密码文件:
```bash
sudo htpasswd -c /etc/nginx/.htpasswd username
```

### 4. 安全审计

```bash
# 检查失败的登录尝试
grep -i "failed" /var/log/auth.log

# 检查异常请求
tail -f nginx/access.log | grep -E "GET|POST" | awk '{print $7}' | sort | uniq -c | sort -rn | head -20

# 检查系统更新
sudo apt update && sudo apt list --upgradable
```

---

## 🔄 更新和回滚

### 更新流程

1. **备份数据**
```bash
cp -r data data.backup.$(date +%Y%m%d)
```

2. **拉取更新**
```bash
git pull origin main
```

3. **重新构建**
```bash
docker-compose build
```

4. **更新数据库**（如果需要）
```bash
docker-compose run claude-web npx sequelize-cli db:migrate
```

5. **重启服务**
```bash
docker-compose up -d
```

6. **验证**
```bash
curl http://localhost:3000/health
```

### 回滚流程

1. **停止服务**
```bash
docker-compose down
```

2. **恢复数据**
```bash
rm -rf data
mv data.backup.YYYYMMDD data
```

3. **回滚代码**
```bash
git checkout <previous-commit-hash>
```

4. **重启服务**
```bash
docker-compose up -d
```

---

## 🚨 故障处理

### 紧急故障清单

| 故障 | 等级 | 响应时间 | 解决时间 |
|------|------|----------|----------|
| 服务宕机 | P0 | 5 分钟 | 30 分钟 |
| 数据丢失 | P0 | 立即 | 1 小时 |
| 性能严重下降 | P1 | 15 分钟 | 2 小时 |
| 功能异常 | P2 | 1 小时 | 4 小时 |
| 次要问题 | P3 | 4 小时 | 24 小时 |

### 故障排查步骤

1. **确认故障范围**
```bash
# 检查服务状态
docker-compose ps

# 检查系统资源
htop
```

2. **查看日志**
```bash
# 应用日志
docker-compose logs --tail=100

# 系统日志
journalctl -xe
```

3. **定位问题**
```bash
# 检查数据库连接
docker-compose exec claude-web sh
sqlite3 /app/data/claude.db ".tables"

# 检查网络连接
curl -v http://localhost:3000/health
```

4. **执行修复**
```bash
# 重启服务
docker-compose restart claude-web

# 恢复备份（如果必要）
cp data.backup.YYYYMMDD/claude.db data/claude.db
```

5. **验证修复**
```bash
# 健康检查
curl http://localhost:3000/health

# 功能测试
# (手动测试关键功能)
```

---

## 📊 监控告警

### Prometheus 配置

```yaml
scrape_configs:
  - job_name: 'claude-web'
    static_configs:
      - targets: ['localhost:3000']
    metrics_path: '/metrics'
```

### Grafana Dashboard

创建监控面板:
- CPU 使用率
- 内存使用
- 磁盘 IO
- 请求响应时间
- 错误率
- 活跃会话数

### 告警规则

```yaml
groups:
  - name: claude-web-alerts
    rules:
      - alert: HighCPUUsage
        expr: cpu_usage > 80
        for: 5m
        annotations:
          summary: "High CPU usage detected"

      - alert: ServiceDown
        expr: up == 0
        for: 1m
        annotations:
          summary: "Claude Web service is down"
```

---

## 📝 运维最佳实践

### 1. 版本管理
- 使用 Git 管理代码
- 使用语义化版本号
- 维护 CHANGELOG.md

### 2. 文档维护
- 及时更新文档
- 记录重要变更
- 维护故障知识库

### 3. 数据保护
- 定期备份数据
- 测试恢复流程
- 加密敏感数据

### 4. 性能优化
- 监控资源使用
- 定期清理临时文件
- 优化数据库查询

### 5. 安全加固
- 定期更新依赖
- 及时应用安全补丁
- 定期安全审计

---

**文档版本**: v1.0
**更新日期**: 2026-04-01
