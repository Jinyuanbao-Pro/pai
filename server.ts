import { createServer } from 'http';
import { parse } from 'url';
import next from 'next';
import dotenv from 'dotenv';
import { spawn } from 'child_process';

dotenv.config();

// 1. 強制讀取命令行參數中的 --port
const args = process.argv.slice(2);
const portArgIndex = args.indexOf('--port');
const portArg = portArgIndex !== -1 ? args[portArgIndex + 1] : null;

// 2. 優先順序：命令行參數 > 環境變量 > 預設 3000
const port = parseInt(portArg || process.env.PORT || '3000', 10);

// 3. 重要：同步更新 process.env.PORT，確保 Next.js 內部使用正確的端口
process.env.PORT = port.toString();

console.log(`> Initializing server on port: ${port}`);

const dev = process.env.NODE_ENV !== 'production';
const app = next({ dev });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const server = createServer((req, res) => {
    const parsedUrl = parse(req.url!, true);
    handle(req, res, parsedUrl);
  });

  server.listen(port, () => {
    console.log(`> Server ready on http://localhost:${port}`);
    
    // 4. 自動啟動協作服務器，傳遞同樣的端口邏輯（如果需要）
    // 這裡協作服務器固定在 1234，但我們可以透過 proxy 訪問
    console.log('> Starting collaboration server...');
    const collab = spawn('npx', ['tsx', 'collaboration-server.ts'], {
      stdio: 'inherit',
      shell: true
    });
    
    collab.on('error', (err) => {
      console.error('Failed to start collaboration server:', err);
    });
  });
});
