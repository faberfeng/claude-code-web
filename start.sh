#!/bin/bash

# Claude Code Web GUI - 快速启动脚本

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 打印带颜色的消息
print_message() {
    echo -e "${2}${1}${NC}"
}

# 检查 Docker 是否安装
check_docker() {
    if ! command -v docker &> /dev/null; then
        print_message "❌ Docker 未安装，请先安装 Docker" "$RED"
        exit 1
    fi
    print_message "✅ Docker 已安装" "$GREEN"
}

# 检查 Docker Compose 是否安装
check_docker_compose() {
    if ! command -v docker-compose &> /dev/null; then
        print_message "❌ Docker Compose 未安装，请先安装 Docker Compose" "$RED"
        exit 1
    fi
    print_message "✅ Docker Compose 已安装" "$GREEN"
}

# 创建必要的目录
create_directories() {
    print_message "📁 创建必要的目录..." "$YELLOW"
    mkdir -p workspace
    mkdir -p data
    mkdir -p uploads
    mkdir -p backend/data
    mkdir -p backend/uploads
    print_message "✅ 目录创建完成" "$GREEN"
}

# 配置环境变量
setup_environment() {
    print_message "⚙️  配置环境变量..." "$YELLOW"

    if [ ! -f backend/.env ]; then
        cp backend/.env.example backend/.env
        print_message "✅ 环境变量配置文件已创建" "$GREEN"
    else
        print_message "✅ 环境变量配置文件已存在" "$GREEN"
    fi
}

# 构建镜像
build_image() {
    print_message "🔨 构建 Docker 镜像..." "$YELLOW"
    docker-compose build
    if [ $? -eq 0 ]; then
        print_message "✅ 镜像构建成功" "$GREEN"
    else
        print_message "❌ 镜像构建失败" "$RED"
        exit 1
    fi
}

# 启动服务
start_services() {
    print_message "🚀 启动服务..." "$YELLOW"
    docker-compose up -d
    if [ $? -eq 0 ]; then
        print_message "✅ 服务启动成功" "$GREEN"
    else
        print_message "❌ 服务启动失败" "$RED"
        exit 1
    fi
}

# 检查服务状态
check_services() {
    print_message "🔍 检查服务状态..." "$YELLOW"
    sleep 3
    docker-compose ps
}

# 显示访问信息
show_access_info() {
    print_message "\n═════════════════════════════════════════════════════" "$BLUE"
    print_message "🎉 Claude Code Web GUI 启动成功！" "$GREEN"
    print_message "═════════════════════════════════════════════════════" "$BLUE"
    print_message "\n📱 访问地址：" "$YELLOW"
    print_message "   http://localhost:3000" "$GREEN"
    print_message "\n📚 常用命令：" "$YELLOW"
    print_message "   查看日志：docker-compose logs -f claude-web" "$NC"
    print_message "   停止服务：docker-compose down" "$NC"
    print_message "   重启服务：docker-compose restart" "$NC"
    print_message "\n📖 文档：" "$YELLOW"
    print_message "   快速入门：QUICKSTART.md" "$NC"
    print_message "   部署指南：docs/DEPLOY.md" "$NC"
    print_message "   运维文档：docs/OPS.md" "$NC"
    print_message "\n═════════════════════════════════════════════════════\n" "$BLUE"
}

# 主函数
main() {
    print_message "\n🚀 Claude Code Web GUI - 快速启动" "$BLUE"
    print_message "═════════════════════════════════════════════════════\n" "$BLUE"

    check_docker
    check_docker_compose
    create_directories
    setup_environment

    # 询问是否构建镜像
    read -p "是否需要构建镜像？(y/n): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        build_image
    fi

    start_services
    check_services
    show_access_info
}

# 运行主函数
main
