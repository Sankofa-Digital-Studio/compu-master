import "server-only";

type LogLevel = "info" | "error";

function getLogLevel() {
  const level = (process.env.LOG_LEVEL ?? "info").trim().toLowerCase();
  return level === "error" ? "error" : "info";
}

export function logRequest(
  level: LogLevel,
  payload: Record<string, unknown>
) {
  if (level === "info" && getLogLevel() === "error") {
    return;
  }

  const entry = {
    ts: new Date().toISOString(),
    level,
    ...payload,
  };

  const serialized = JSON.stringify(entry);
  if (level === "error") {
    console.error(serialized);
    return;
  }

  console.log(serialized);
}

