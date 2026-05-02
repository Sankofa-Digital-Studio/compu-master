export function isExamUxBundleEnabled() {
  if (typeof window === "undefined") {
    return (process.env.NEXT_PUBLIC_FEATURE_EXAM_UX_BUNDLE ?? "true") !== "false";
  }
  return (window as Window & { __EXAM_UX_BUNDLE__?: boolean }).__EXAM_UX_BUNDLE__ ?? true;
}

