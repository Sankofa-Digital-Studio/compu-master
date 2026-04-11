import net from "node:net";
import { spawn } from "node:child_process";

const DEFAULT_HOST = process.env.HOST ?? "127.0.0.1";
const DEFAULT_PORT = Number(process.env.PORT ?? "3000");
const MAX_PORT_ATTEMPTS = 20;

function checkPort(host, port) {
  return new Promise((resolve) => {
    const server = net.createServer();

    server.unref();
    server.on("error", () => resolve(false));
    server.listen({ host, port }, () => {
      server.close(() => resolve(true));
    });
  });
}

async function findOpenPort(host, startPort) {
  for (let offset = 0; offset < MAX_PORT_ATTEMPTS; offset += 1) {
    const port = startPort + offset;
    // Probe the port before starting Next so dev startup does not die on a stale listener.
    const isOpen = await checkPort(host, port);
    if (isOpen) {
      return port;
    }
  }

  throw new Error(
    `Could not find an open port between ${startPort} and ${startPort + MAX_PORT_ATTEMPTS - 1}.`
  );
}

const forwardedArgs = process.argv.slice(2);
const requestedPort = Number(process.env.PORT ?? DEFAULT_PORT);
const resolvedPort = await findOpenPort(DEFAULT_HOST, requestedPort);

if (resolvedPort !== requestedPort) {
  console.log(
    `[dev] Port ${requestedPort} is busy. Starting Next.js on ${DEFAULT_HOST}:${resolvedPort} instead.`
  );
}

const child = spawn(
  process.execPath,
  [
    "./node_modules/next/dist/bin/next",
    "dev",
    "--webpack",
    "--hostname",
    DEFAULT_HOST,
    "--port",
    String(resolvedPort),
    ...forwardedArgs,
  ],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      PORT: String(resolvedPort),
      HOST: DEFAULT_HOST,
    },
  }
);

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }

  process.exit(code ?? 0);
});
