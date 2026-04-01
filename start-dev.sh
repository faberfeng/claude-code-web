#!/bin/bash

# Claude Code Web GUI 启动脚本

echo "🚀 启动 Claude Code Web GUI..."
echo ""

# 检查后端
if [ ! -d "./backend/node_modules" ]; then
    echo "📦 安装后端依赖..."
    cd backend && npm install && cd ..
fi

# 检查前端
if [ ! -d "./frontend/node_modules" ]; then
    echo "📦 安装前端依赖..."
    cd frontend && npm install && cd ..
fi

echo "✅ 依赖安装完成"
echo ""

# 检查后端 .env
if [ ! -f "./backend/.env" ]; then
    echo "⚙️  创建后端 .env 文件..."
    cp ./backend/.env.example ./backend/.env
fi

# 检查数据库
if [ ! -f "./backend/database.sqlite" ]; then
    echo "🗄️  初始化数据库..."
    cd backend && npm run build && node dist/server.js &
else
    echo "🗄️  数据库已存在"
fi

echo ""
echo "🌐 启动服务..."
echo ""

# 启动后端
echo "🔧 启动后端服务 (端口 3000)..."
cd backend && npm run dev &
BACKEND_PID=$!

# 等待后端启动
sleep 5

# 启动前端
echo "🎨 启动前端服务 (端口 5173)..."
cd ../frontend && npm run dev &
FRONTEND_PID=$!

echo ""
echo "✅ 服务启动完成！"
echo ""
echo "📍 后端: http://localhost:3000"
echo "📍 前端: http://localhost:5173"
echo ""
echo "按 Ctrl+C 停止所有服务"
echo ""

# 等待进程
wait $BACKEND_PID $FRONTEND_PID
