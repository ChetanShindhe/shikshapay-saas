import { spawn } from "node:child_process";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const backendDir = path.join(rootDir, "backend");
const nextBin = path.join(rootDir, "node_modules", "next", "dist", "bin", "next");
const BACKEND_PORT = Number(process.env.BACKEND_PORT || 5000);

function isPortListening(port) {
  return new Promise((resolve) => {
    const hosts = ["127.0.0.1", "::1"];
    let index = 0;

    function tryNext() {
      if (index >= hosts.length) {
        resolve(false);
        return;
      }
      const socket = net.createConnection({ port, host: hosts[index++] });
      socket.setTimeout(350);
      socket.once("connect", () => {
        socket.destroy();
        resolve(true);
      });
      socket.once("timeout", () => {
        socket.destroy();
        tryNext();
      });
      socket.once("error", () => {
        socket.destroy();
        tryNext();
      });
    }

    tryNext();
  });
}

async function waitForPort(port, timeoutMs = 4000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await isPortListening(port)) return true;
    await new Promise((r) => setTimeout(r, 200));
  }
  return false;
}

const children = [];
let shuttingDown = false;

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed) {
      child.kill("SIGTERM");
    }
  }
  process.exit(exitCode);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

async function main() {
  const backendAlreadyRunning = await isPortListening(BACKEND_PORT);

  if (backendAlreadyRunning) {
    console.log(
      `[ShikshaPay] Backend already listening on http://localhost:${BACKEND_PORT}; starting frontend...`
    );
  } else {
    console.log("[ShikshaPay] Starting Express + MongoDB backend on http://localhost:5000...");
    const backendChild = spawn(process.execPath, ["--watch", "src/index.js"], {
      cwd: backendDir,
      stdio: "inherit",
    });
    children.push(backendChild);

    backendChild.on("exit", (code) => {
      if (!shuttingDown && code && code !== 0) {
        console.error(`[ShikshaPay] Backend exited with code ${code}.`);
      }
    });

    await waitForPort(BACKEND_PORT, 4000);
  }

  console.log("[ShikshaPay] Starting Next.js frontend on http://localhost:3000...");
  const frontendChild = spawn(process.execPath, [nextBin, "dev"], {
    cwd: rootDir,
    stdio: "inherit",
  });
  children.push(frontendChild);

  frontendChild.on("exit", (code) => {
    shutdown(code ?? 0);
  });
}

main().catch((err) => {
  console.error("[ShikshaPay] Failed to start dev environment:", err);
  shutdown(1);
});
