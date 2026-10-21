"use client";

type ChevronIconProps = {
  className?: string;
  direction?: "up" | "down" | "left" | "right";
  ariaHidden?: boolean;
};

export default function ChevronIcon({
  className = "h-4 w-4",
  direction = "down",
  ariaHidden = true,
}: ChevronIconProps) {
  const rotation = {
    down: "",
    up: "rotate-180",
    left: "-rotate-90",
    right: "rotate-90",
  }[direction];

  return (
    <svg
      className={`inline-block transition-transform duration-200 ${rotation} ${className}`}
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden={ariaHidden}
    >
      <path
        fillRule="evenodd"
        d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
        clipRule="evenodd"
      />
    </svg>
  );
}

