import { startDevServer, stopDevServer, waitForReady, assert } from "./test-helpers.mjs";

const port = Number(
  process.env.LOAD_PORT ?? String(4933 + Math.floor(Math.random() * 200))
);
const concurrency = Number(process.env.LOAD_CONCURRENCY ?? "20");
const requestsPerWorker = Number(process.env.LOAD_REQUESTS_PER_WORKER ?? "15");
const baseUrl = `http://127.0.0.1:${port}`;
const child = startDevServer({ port });

const latencies = [];
let failures = 0;

try {
  await waitForReady(baseUrl);
  const start = Date.now();

  const workers = Array.from({ length: concurrency }, async (_, workerIndex) => {
    for (let index = 0; index < requestsPerWorker; index += 1) {
      const t0 = performance.now();
      const response = await fetch(
        `${baseUrl}/api/intervention/catalog?subjectCode=${workerIndex % 2 === 0 ? "n5" : "n6"}`,
        { cache: "no-store" }
      ).catch(() => null);
      const t1 = performance.now();
      latencies.push(t1 - t0);

      if (!response || !response.ok) {
        failures += 1;
      }
    }
  });

  await Promise.all(workers);
  const elapsed = Date.now() - start;
  const sorted = [...latencies].sort((a, b) => a - b);
  const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
  const totalRequests = concurrency * requestsPerWorker;
  const failureRate = totalRequests === 0 ? 0 : (failures / totalRequests) * 100;

  console.log(
    JSON.stringify(
      {
        totalRequests,
        elapsedMs: elapsed,
        failures,
        failureRate: Number(failureRate.toFixed(2)),
        p95Ms: Number(p95.toFixed(2)),
      },
      null,
      2
    )
  );

  assert(failureRate < 1, "Failure rate exceeded 1% threshold.");
  assert(p95 < 1200, "P95 latency exceeded 1200ms threshold.");
} finally {
  await stopDevServer(child);
}
