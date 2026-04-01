FROM node:18-alpine

# 设置工作目录
WORKDIR /app

# 克隆或复制 claude-code 项目
RUN apk add --no-cache git
RUN git clone https://github.com/claude-code-best/claude-code.git /tmp/claude-code

# 安装 Bun
RUN curl -fsSL https://bun.sh/install | bash
ENV PATH="/root/.bun/bin:${PATH}"

# 构建 Claude Code CLI
WORKDIR /tmp/claude-code
RUN bun install
RUN bun build src/entrypoints/cli.tsx --outdir dist --target bun

# 复制到工作目录
RUN mkdir -p /app/claude-code
RUN cp -r /tmp/claude-code/dist /app/claude-code/

# 设置工作目录并复制后端代码
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm install

COPY backend/tsconfig.json ./
COPY backend/src ./src
RUN npm run build

# 设置工作目录并复制前端代码
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install

COPY frontend/src ./src
COPY frontend/index.html .
COPY frontend/vite.config.ts .
RUN npm run build

# 创建数据目录
RUN mkdir -p /app/data /app/uploads

# 设置环境变量
ENV CLAUDE_CODE_CLI_PATH=/app/claude-code/dist/cli.js
ENV WORK_DIR=/app/workspace
ENV NODE_ENV=production

# 暴露端口
EXPOSE 3000

# 启动命令
CMD ["node", "backend/dist/server.js"]
