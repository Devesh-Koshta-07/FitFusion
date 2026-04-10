import { spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

dotenv.config({ path: path.join(projectRoot, '.env') });

const backendPort = Number.parseInt(process.env.PORT || '5000', 10);
const clientPort = 3001;

const endpoints = {
  server: {
    port: backendPort,
    url: `http://127.0.0.1:${backendPort}/api/health`,
    async isReusable(response) {
      const data = await response.json();
      return data?.status === 'ok';
    },
    reuseMessage: `[dev] Reusing existing backend on http://localhost:${backendPort}`,
    blockedMessage:
      `Port ${backendPort} is already in use by another process. Stop it or change PORT in .env before running npm run dev.`,
  },
  client: {
    port: clientPort,
    url: `http://127.0.0.1:${clientPort}/`,
    async isReusable(response) {
      const html = await response.text();
      return html.includes('FiTusion') && html.includes('/src/main.tsx');
    },
    reuseMessage: `[dev] Reusing existing frontend on http://localhost:${clientPort}`,
    blockedMessage:
      `Port ${clientPort} is already in use by another process. Stop it or free port ${clientPort} before running npm run dev.`,
  },
};

const baseTasks = [
  {
    name: 'client',
    command: process.execPath,
    args: [path.join(projectRoot, 'node_modules', 'vite', 'bin', 'vite.js'), '--host'],
  },
  {
    name: 'server',
    command: process.execPath,
    args: [path.join(projectRoot, 'node_modules', 'tsx', 'dist', 'cli.mjs'), 'server/index.ts'],
  },
];

let shuttingDown = false;
const children = [];

function canListenOnPort(port) {
  return new Promise((resolve) => {
    const tester = net.createServer();

    tester.once('error', () => {
      resolve(false);
    });

    tester.once('listening', () => {
      tester.close(() => resolve(true));
    });

    tester.listen(port);
  });
}

async function getServiceState(service) {
  const portAvailable = await canListenOnPort(service.port);
  if (portAvailable) {
    return 'available';
  }

  try {
    const response = await fetch(service.url);
    if (!response.ok) {
      return 'blocked';
    }

    return (await service.isReusable(response)) ? 'reusable' : 'blocked';
  } catch {
    return 'blocked';
  }
}

async function getTasks() {
  const nextTasks = [...baseTasks];

  for (const task of baseTasks) {
    const service = endpoints[task.name];
    const state = await getServiceState(service);

    if (state === 'reusable') {
      console.log(service.reuseMessage);
      const index = nextTasks.findIndex((candidate) => candidate.name === task.name);
      if (index >= 0) {
        nextTasks.splice(index, 1);
      }
      continue;
    }

    if (state === 'blocked') {
      throw new Error(service.blockedMessage);
    }
  }

  return nextTasks;
}

function shutdown(exitCode = 0) {
  shuttingDown = true;

  for (const child of children) {
    if (!child.killed) {
      child.kill('SIGTERM');
    }
  }

  setTimeout(() => {
    for (const child of children) {
      if (!child.killed) {
        child.kill('SIGKILL');
      }
    }

    process.exit(exitCode);
  }, 500);
}

async function main() {
  const tasks = await getTasks();

  if (tasks.length === 0) {
    console.log('[dev] Frontend and backend are already running.');
    return;
  }

  for (const task of tasks) {
    const child = spawn(task.command, task.args, {
      cwd: projectRoot,
      stdio: 'inherit',
      env: process.env,
    });

    child.on('exit', (code, signal) => {
      if (!shuttingDown) {
        shuttingDown = true;
        const reason = signal ? `signal ${signal}` : `code ${code ?? 0}`;
        console.error(`[dev] ${task.name} exited with ${reason}`);
        shutdown(code ?? 1);
      }
    });

    child.on('error', (error) => {
      if (!shuttingDown) {
        shuttingDown = true;
        console.error(`[dev] failed to start ${task.name}:`, error);
        shutdown(1);
      }
    });

    children.push(child);
  }
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

void main().catch((error) => {
  console.error('[dev] failed to start development servers:', error);
  process.exit(1);
});
