"use client";

type LockedLearnerBadgeProps = {
  studentCode?: string;
  studentName?: string;
  className?: string;
};

export default function LockedLearnerBadge({
  studentCode,
  studentName,
  className = "mt-4 text-sm text-amber-100/70",
}: LockedLearnerBadgeProps) {
  if (!studentCode) return null;

  return (
    <div className={className}>
      Current locked learner:{" "}
      <span className="font-semibold text-amber-50">
        {studentName || studentCode}
      </span>
    </div>
  );
}

