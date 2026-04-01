#!/bin/bash

# 修复依赖并启动服务

echo "🔧 修复依赖问题..."
echo ""

# 后端：安装缺失的依赖
echo "📦 修复后端依赖..."
cd /Volumes/KINGSTON/faber_mac/claude-code-web/backend
npm install @sequelize/core @sequelize/sqlite3 2>&1 | tail -5

cd ..

# 前端：安装缺失的依赖
echo ""
echo "📦 修复前端依赖..."
cd frontend
npm install vite @vitejs/plugin-react typescript --save-dev 2>&1 | tail -5

cd ..

echo ""
echo "✅ 依赖修复完成！"
echo ""
echo "🚀 启动服务..."

# 启动后端
echo ""
echo "🔧 启动后端..."
cd backend
npm run dev &
BACKEND_PID=$!
BACKEND_STARTED=true
cd ..

# 等待后端启动
echo "等待后端启动..."
sleep 5

# 启动前端
echo ""
echo "🎨 启动前端..."
cd frontend
npm run dev &
FRONTEND_PID=$!
FRONTEND_STARTED=true
cd ..

echo ""
echo "✅ 服务启动完成！"
echo ""
echo "📍 后端: http://localhost:3000 (PID: $BACKEND_PID)"
echo "📍 前端: http://localhost:5173 (PID: $FRONTEND_PID)"
echo ""
echo "按 Ctrl+C 停止所有服务"
echo ""

# 保存 PID
echo $BACKEND_PID > /tmp/claude-code-backend.pid
echo $FRONTEND_PID > /tmp/claude-code-frontend.pid

# 等待进程
wait $BACKEND_PID $FRONTEND_PID

# 清理 PID 文件
rm -f /tmp/claude-code-backend.pid
rm -f /tmp/claude-code-frontend.pid
