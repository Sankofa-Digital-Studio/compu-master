"use client";

import { useEffect, useId, useState } from "react";

type SankofaLoaderProps = {
  label?: string;
  detail?: string;
  details?: readonly string[];
  rotationMs?: number;
  compact?: boolean;
};

export default function SankofaLoader({
  label = "Opening your Sankofa learning space",
  detail = "Preparing your personalised learning space…",
  details,
  rotationMs = 1200,
  compact = false,
}: SankofaLoaderProps) {
  const fillId = useId();
  const [detailIndex, setDetailIndex] = useState(0);

  useEffect(() => {
    if (!details || details.length < 2) {
      return;
    }

    const timer = window.setInterval(() => {
      setDetailIndex((current) => (current + 1) % details.length);
    }, rotationMs);

    return () => window.clearInterval(timer);
  }, [details, rotationMs]);

  const activeDetail = details?.[detailIndex % details.length] ?? detail;
  const showDetail = !compact || Boolean(details?.length);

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
          <linearGradient id={`${fillId}-gold`} x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#D97706" />
            <stop offset="45%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#FEF3C7" />
          </linearGradient>
          <radialGradient id={`${fillId}-glow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FEF3C7" stopOpacity="0.9" />
            <stop offset="40%" stopColor="#F59E0B" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#B45309" stopOpacity="0" />
          </radialGradient>
          <clipPath id={fillId}>
            <path d="M 256 424 C 220 384 140 314 120 230 C 102 152 162 96 232 124 C 262 136 272 172 256 196 C 240 214 212 210 206 188 C 202 174 214 158 228 158 C 200 158 158 184 168 242 C 182 304 238 358 256 380 C 274 358 330 304 344 242 C 354 184 312 158 284 158 C 298 158 310 174 306 188 C 300 210 272 214 256 196 C 240 172 250 136 280 124 C 350 96 410 152 392 230 C 372 314 292 384 256 424 Z" />
            <polygon points="256,236 284,272 256,308 228,272" />
          </clipPath>
        </defs>

        {/* Outer Shield Badge */}
        <rect width="512" height="512" rx="96" fill="#0A0E1A" />
        <rect x="14" y="14" width="484" height="484" rx="84" fill="none" stroke="#F59E0B" strokeWidth="4" strokeOpacity="0.25" />

        {/* Subtle Base Silhouette (The Unfilled State) */}
        <path
          d="M 256 424 C 220 384 140 314 120 230 C 102 152 162 96 232 124 C 262 136 272 172 256 196 C 240 214 212 210 206 188 C 202 174 214 158 228 158 C 200 158 158 184 168 242 C 182 304 238 358 256 380 C 274 358 330 304 344 242 C 354 184 312 158 284 158 C 298 158 310 174 306 188 C 300 210 272 214 256 196 C 240 172 250 136 280 124 C 350 96 410 152 392 230 C 372 314 292 384 256 424 Z"
          fill="#151D2F"
          stroke="#F59E0B"
          strokeWidth="3"
          strokeOpacity="0.2"
        />
        <polygon points="256,236 284,272 256,308 228,272" fill="#151D2F" stroke="#F59E0B" strokeWidth="2" strokeOpacity="0.3" />

        {/* Rising Golden Illumination Fill */}
        <g clipPath={`url(#${fillId})`}>
          <rect
            className="sankofa-loader__fill"
            x="0"
            y="440"
            width="512"
            height="460"
            fill={`url(#${fillId}-gold)`}
          />
        </g>

        {/* Ambient Mastery Core Glow & Node */}
        <circle cx="256" cy="272" r="42" fill={`url(#${fillId}-glow)`} />
        <circle cx="256" cy="272" r="5" fill="#FFFFFF" />

        {/* High-Precision Gold Stroke Outline */}
        <path
          d="M 256 424 C 220 384 140 314 120 230 C 102 152 162 96 232 124 C 262 136 272 172 256 196 C 240 214 212 210 206 188 C 202 174 214 158 228 158 C 200 158 158 184 168 242 C 182 304 238 358 256 380 C 274 358 330 304 344 242 C 354 184 312 158 284 158 C 298 158 310 174 306 188 C 300 210 272 214 256 196 C 240 172 250 136 280 124 C 350 96 410 152 392 230 C 372 314 292 384 256 424 Z"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="6"
          strokeOpacity="0.45"
          strokeLinejoin="round"
        />
      </svg>
      <div className="sankofa-loader__copy">
        <p className="sankofa-loader__label">{label}</p>
        {showDetail ? <p className="sankofa-loader__detail">{activeDetail}</p> : null}
      </div>
      <div className="sankofa-loader__track" aria-hidden="true">
        <div className="sankofa-loader__bar" />
      </div>
    </div>
  );
}
