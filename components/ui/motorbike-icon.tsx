import * as React from "react"

import { cn } from "@/lib/utils"

export function MotorbikeIcon({
  className,
}: {
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("h-5 w-5", className)}
      aria-hidden="true"
    >
      <circle cx="6" cy="17" r="3" />
      <circle cx="18" cy="17" r="3" />
      <path d="M9 17h6l-2.5-4H9.8" />
      <path d="M7.5 14h2.3l1.2-2.5h2.2" />
      <path d="M17.8 14H20l1-2" />
    </svg>
  )
}
