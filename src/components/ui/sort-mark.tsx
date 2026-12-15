import { cn } from "@/utils/cn";

/**
 * The SortingAlgo mark: three bars in ascending order, a sorted array.
 * The same strokes as the favicon (public/icon.svg), in the current text color.
 */
export const SortMark = ({ className }: { className?: string }) => (
  <svg
    aria-hidden
    viewBox="112 112 288 288"
    className={cn("h-[62%] w-[62%]", className)}
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
  >
    <path d="M160 364 V 300" strokeWidth={56} />
    <path d="M256 364 V 228" strokeWidth={56} />
    <path d="M352 364 V 148" strokeWidth={56} />
  </svg>
);
