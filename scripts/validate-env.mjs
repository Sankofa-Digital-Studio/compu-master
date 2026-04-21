const REQUIRED_FOR_RELEASE = ["TEACHER_ACCESS_PIN_HASH_SHA256"];

const OPTIONAL_RUNTIME = [
  "INTERVENTION_DATA_DIR",
  "ALLOWED_ORIGINS",
  "IDEMPOTENCY_TTL_SECONDS",
  "STUDENT_ATTEMPT_MAX_SECONDS",
  "LOG_LEVEL",
];

const missing = REQUIRED_FOR_RELEASE.filter(
  (key) => !String(process.env[key] ?? "").trim()
);

if (missing.length > 0) {
  console.error("Missing required release environment variables:");
  for (const key of missing) {
    console.error(`- ${key}`);
  }
  process.exit(1);
}

console.log("Required release environment variables are set.");
console.log("Optional runtime variables detected:");
for (const key of OPTIONAL_RUNTIME) {
  const value = String(process.env[key] ?? "").trim();
  console.log(`- ${key}: ${value ? "set" : "not set (using defaults)"}`);
}
