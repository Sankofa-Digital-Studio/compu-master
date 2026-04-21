function parseCsv(raw) {
  return String(raw ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
}

const enforced = String(process.env.PILOT_COHORT_ENFORCED ?? "")
  .trim()
  .toLowerCase();
const allowedCodes = parseCsv(process.env.PILOT_ALLOWED_STUDENT_CODES);
const allowedAllocated = parseCsv(process.env.PILOT_ALLOWED_ALLOCATED_NUMBERS);

if (!["true", "1", "yes", "on"].includes(enforced)) {
  console.error("Pilot rollout validation failed: PILOT_COHORT_ENFORCED must be true.");
  process.exit(1);
}

if (allowedCodes.length === 0 && allowedAllocated.length === 0) {
  console.error(
    "Pilot rollout validation failed: provide PILOT_ALLOWED_STUDENT_CODES or PILOT_ALLOWED_ALLOCATED_NUMBERS."
  );
  process.exit(1);
}

console.log(
  `Pilot rollout validation passed. Allowed student codes: ${allowedCodes.length}, allowed allocated numbers: ${allowedAllocated.length}.`
);

