"use client"

import * as React from "react"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

interface PhoneInputProps extends Omit<React.ComponentProps<"input">, "onChange"> {
  className?: string
  value?: string
  onChange?: (value: string) => void
}

function formatPhoneNumber(value: string): string {
  // Remove all non-digits
  let digits = value.replace(/\D/g, "")

  // If it starts with 91, keep it, otherwise ensure it's just 10 digits
  if (digits.startsWith("91")) {
    digits = digits.slice(0, 12) // 91 + 10 digits
  } else {
    digits = digits.slice(0, 10) // Just 10 digits
  }

  // Format as Indian phone number
  if (digits.length === 0) return ""
  if (digits.startsWith("91")) {
    const countryCode = digits.slice(0, 2)
    const rest = digits.slice(2)
    if (rest.length === 0) return `+${countryCode}`
    if (rest.length <= 5) return `+${countryCode} ${rest}`
    return `+${countryCode} ${rest.slice(0, 5)} ${rest.slice(5)}`
  } else {
    if (digits.length <= 5) return digits
    return `${digits.slice(0, 5)} ${digits.slice(5)}`
  }
}

export function PhoneInput({ className, value = "", onChange, ...props }: PhoneInputProps) {
  const [displayValue, setDisplayValue] = React.useState(() => formatPhoneNumber(value))
  
  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const formatted = formatPhoneNumber(e.target.value)
    setDisplayValue(formatted)
    
    // Pass raw digits to parent
    const rawDigits = formatted.replace(/\D/g, "")
    onChange?.(rawDigits)
  }
  
  return (
    <Input
      type="tel"
      value={displayValue}
      onChange={handleChange}
      className={cn("h-12 bg-input border-border", className)}
      {...props}
    />
  )
}
