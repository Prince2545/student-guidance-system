import { spawn } from "node:child_process";
import net from "node:net";
import process from "node:process";
import { setTimeout as delay } from "node:timers/promises";
import open from "open";

const root = process.cwd();
const clientDir = `${root}\\client`;
const serverDir = `${root}\\server`;

function checkPort(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => resolve(false));
    server.once("listening", () => server.close(() => resolve(true)));
    server.listen(port);
  });
}

async function findOpenPort(startPort, maxJumps = 20) {
  let p = startPort;
  for (let i = 0; i <= maxJumps; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    if (await checkPort(p)) return p;
    p += 1;
  }
  throw new Error(`No open port found near ${startPort}`);
}

function run(cmd, args, opts = {}) {
  return spawn(cmd, args, {
    shell: true,
    stdio: "inherit",
    ...opts
  });
}

function runAndWait(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = run(cmd, args, opts);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} ${args.join(" ")} failed with code ${code}`));
    });
    child.on("error", reject);
  });
}

async function waitForHttp(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      // eslint-disable-next-line no-await-in-loop
      const r = await fetch(url);
      if (r.ok) return true;
    } catch {
      // no-op
    }
    // eslint-disable-next-line no-await-in-loop
    await delay(500);
  }
  return false;
}

async function main() {
  // Zero-manual setup: install dependencies before starting services.
  await runAndWait("npm", ["install"], { cwd: serverDir });
  await runAndWait("npm", ["install"], { cwd: clientDir });

  // Ensure real career images exist for Phase 1 rendering.
  // Copies from `<repo>/../Career images` (or CAREER_IMAGES_DIR) into `client/public/career-images`
  // and regenerates `client/src/generated/careerImagesManifest.json`.
  await runAndWait("npm", ["run", "sync:career-images"], { cwd: root });

  const apiPort = await findOpenPort(4000);
  const webPort = await findOpenPort(5300);

  const server = run("npm", ["run", "dev"], {
    cwd: serverDir,
    env: { ...process.env, PORT: String(apiPort) }
  });

  const client = run("npm", ["run", "dev", "--", "--host", "127.0.0.1", "--port", String(webPort)], {
    cwd: clientDir,
    env: { ...process.env, VITE_API_BASE_URL: `http://127.0.0.1:${apiPort}` }
  });

  const webUrl = `http://127.0.0.1:${webPort}`;
  const ready = await waitForHttp(webUrl);
  if (ready) {
    await open(webUrl);
    // eslint-disable-next-line no-console
    console.log(`[orchestrator] Opened browser at ${webUrl}`);
  } else {
    // eslint-disable-next-line no-console
    console.log(`[orchestrator] Frontend not ready yet. Visit ${webUrl}`);
  }

  const shutdown = () => {
    server.kill();
    client.kill();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error("[orchestrator] Fatal:", err.message);
  process.exit(1);
});
