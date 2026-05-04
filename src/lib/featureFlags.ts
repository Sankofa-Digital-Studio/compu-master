import "server-only";

function parseBoolean(value: string | undefined, defaultValue: boolean) {
  if (!value) {
    return defaultValue;
  }

  const normalized = value.trim().toLowerCase();
  if (["1", "true", "yes", "on"].includes(normalized)) {
    return true;
  }
  if (["0", "false", "no", "off"].includes(normalized)) {
    return false;
  }
  return defaultValue;
}

export function getFeatureFlags() {
  return {
    riskyRecoveryEnabled: parseBoolean(process.env.FEATURE_RISKY_RECOVERY_ENABLED, true),
    supportAssignmentsEnabled: parseBoolean(
      process.env.FEATURE_SUPPORT_ASSIGNMENTS_ENABLED,
      true
    ),
    topic1BundleEnabled: parseBoolean(process.env.FEATURE_TOPIC1_BUNDLE_ENABLED, true),
    issueReportingEnabled: parseBoolean(process.env.FEATURE_ISSUE_REPORTING_ENABLED, true),
    pilotCohortEnforced: parseBoolean(process.env.PILOT_COHORT_ENFORCED, false),
  };
}

