"use client";

import { useId } from "react";

type SankofaLoaderProps = {
  label?: string;
  detail?: string;
  compact?: boolean;
};

export default function SankofaLoader({
  label = "Opening your Sankofa learning space",
  detail = "Preparing your personalised learning space…",
  compact = false,
}: SankofaLoaderProps) {
  const fillId = useId();

  return (
    <div
      className={compact ? "sankofa-loader sankofa-loader--compact" : "sankofa-loader"}
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <svg
        className="sankofa-loader__mark"
        viewBox="0 0 512 512"
        aria-hidden="true"
      >
        <defs>
          <clipPath id={fillId}>
            <rect x="58" y="58" width="396" height="396" rx="74" />
          </clipPath>
        </defs>
        <rect width="512" height="512" rx="96" fill="#0F172A" />
        <g clipPath={`url(#${fillId})`}>
          <rect className="sankofa-loader__fill" x="58" y="454" width="396" height="396" fill="#F59E0B" />
        </g>
        <rect x="58" y="58" width="396" height="396" rx="74" fill="none" stroke="#F6C35F" strokeOpacity="0.55" strokeWidth="10" />
        <path d="M138 305C138 243.144 188.144 193 250 193H376V246H250C217.968 246 192 271.968 192 304V374H138V305Z" fill="#0F172A" />
        <path d="M376 138H192V191H376V138Z" fill="#0F172A" />
      </svg>
      <div className="sankofa-loader__copy">
        <p className="sankofa-loader__label">{label}</p>
        {!compact ? <p className="sankofa-loader__detail">{detail}</p> : null}
      </div>
      <div className="sankofa-loader__track" aria-hidden="true">
        <div className="sankofa-loader__bar" />
      </div>
    </div>
  );
}
