import { spawn } from 'child_process';
import * as pty from 'node-pty';
import { Socket } from 'socket.io';

interface CLIOutput {
  type: 'stdout' | 'stderr' | 'exit';
  data: string;
  code?: number;
}

export class ClaudeCLI {
  private sessionId: string;
  private socket: Socket;
  private ptyProcess: pty.IPty | null = null;
  private cliPath: string;
  private workDir: string;

  constructor(sessionId: string, socket: Socket) {
    this.sessionId = sessionId;
    this.socket = socket;
    this.cliPath = process.env.CLAUDE_CODE_CLI_PATH || '/Volumes/KINGSTON/faber_mac/claude-code/dist/cli.js';
    this.workDir = process.env.WORK_DIR || '/tmp';
  }

  async execute(command: string): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        console.log(`[${this.sessionId}] Executing: ${command}`);

        // 设置环境变量
        const env = {
          ...process.env,
          // 这里可以注入特定模型的环境变量
        };

        // 创建伪终端
        this.ptyProcess = pty.spawn('bun', [this.cliPath, command], {
          name: 'xterm-256color',
          cols: 80,
          rows: 24,
          cwd: this.workDir,
          env: env,
        });

        // 监听输出
        this.ptyProcess.onData((data: string) => {
          this.sendOutput({ type: 'stdout', data });
        });

        // 监听进程退出
        this.ptyProcess.onExit(({ exitCode, signal }) => {
          this.sendOutput({
            type: 'exit',
            data: `Process exited with code ${exitCode} (signal: ${signal})`,
            code: exitCode,
          });
          console.log(`[${this.sessionId}] Exited: ${exitCode} (${signal})`);
          resolve();
        });

        // 处理错误
        this.ptyProcess.onData((data) => {
          if (data.includes('Error:')) {
            this.sendOutput({ type: 'stderr', data });
          }
        });

      } catch (error) {
        console.error(`[${this.sessionId}] Error executing command:`, error);
        this.sendOutput({
          type: 'stderr',
          data: `Error: ${error instanceof Error ? error.message : String(error)}`,
        });
        reject(error);
      }
    });
  }

  write(input: string): void {
    if (this.ptyProcess) {
      this.ptyProcess.write(input);
    }
  }

  resize(cols: number, rows: number): void {
    if (this.ptyProcess) {
      this.ptyProcess.resize(cols, rows);
    }
  }

  async destroy(): Promise<void> {
    if (this.ptyProcess) {
      this.ptyProcess.kill();
      this.ptyProcess = null;
    }
  }

  private sendOutput(output: CLIOutput): void {
    this.socket.emit(`session:${this.sessionId}:output`, output);
  }

  async executeQuickCommand(command: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const env = {
        ...process.env,
      };

      const child = spawn('bun', [this.cliPath, command], {
        cwd: this.workDir,
        env: env,
      });

      let stdout = '';
      let stderr = '';

      child.stdout?.on('data', (data: Buffer) => {
        stdout += data.toString();
        this.sendOutput({ type: 'stdout', data: data.toString() });
      });

      child.stderr?.on('data', (data: Buffer) => {
        stderr += data.toString();
        this.sendOutput({ type: 'stderr', data: data.toString() });
      });

      child.on('close', (code) => {
        if (code === 0) {
          resolve(stdout);
        } else {
          reject(new Error(stderr || `Process exited with code ${code}`));
        }
      });

      child.on('error', (error) => {
        reject(error);
      });
    });
  }
}
