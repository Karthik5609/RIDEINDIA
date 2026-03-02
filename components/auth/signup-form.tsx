"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/contexts/AuthContext"
import { OAuthButtons } from "@/components/auth/oauth-buttons"
import { PasswordInput } from "@/components/auth/password-input"
import { PasswordStrength } from "@/components/auth/password-strength"
import { PasswordMatch } from "@/components/auth/password-match"
import { PhoneInput } from "@/components/auth/phone-input"
import { toast } from "sonner"

function getOAuthErrorMessage(code: string) {
  if (code === "provider_not_configured") return "OAuth provider is not configured yet."
  if (code === "invalid_oauth_state") return "OAuth verification failed. Please try again."
  if (code === "missing_oauth_params") return "OAuth response missing required fields."
  if (code === "google_not_configured") return "Google login is not configured. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.local."
  if (code === "github_not_configured") return "GitHub login is not configured. Add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in .env.local."
  if (code === "github_email_missing") return "GitHub account has no accessible email."
  if (code === "invalid_provider") return "Unsupported OAuth provider."
  if (code) return `OAuth error: ${code}`
  return ""
}

export function SignUpForm() {
  const router = useRouter()
  const { signup, isLoading, isAuthenticated } = useAuth()
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [password, setPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [phone, setPhone] = React.useState("")

  const errorSummaryRef = React.useRef<HTMLDivElement>(null)
  const firstErrorRef = React.useRef<HTMLInputElement>(null)

  const errorList = Object.entries(errors)

  React.useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace("/dashboard")
    }
  }, [isAuthenticated, isLoading, router])

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const oauthError = params.get("oauth_error")
    if (!oauthError) return
    const message = getOAuthErrorMessage(oauthError)
    if (message) {
      setErrors((prev) => ({ ...prev, form: message }))
      toast.error(message)
    }

    params.delete("oauth_error")
    const nextQuery = params.toString()
    const cleanUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ""}${window.location.hash}`
    window.history.replaceState({}, "", cleanUrl)
  }, [])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErrors({})

    const formData = new FormData(e.currentTarget)
    const firstName = formData.get("firstName") as string
    const lastName = formData.get("lastName") as string
    const email = formData.get("email") as string

    // Client-side validation
    const newErrors: Record<string, string> = {}

    if (!firstName.trim()) newErrors.firstName = "First name is required"
    if (!lastName.trim()) newErrors.lastName = "Last name is required"
    if (!email.trim()) newErrors.email = "Email is required"
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) newErrors.email = "Invalid email address"
    if (phone.length < 10) newErrors.phone = "Please enter a valid phone number"
    if (!password) newErrors.password = "Password is required"
    else if (password.length < 8) newErrors.password = "Password must be at least 8 characters"
    if (password !== confirmPassword) newErrors.confirmPassword = "Passwords do not match"

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      setTimeout(() => {
        errorSummaryRef.current?.focus()
      }, 100)
      return
    }

    try {
      await signup(firstName, lastName, email, phone, password)
      toast.success("Account created successfully!")
      router.replace("/auth/thank-you")
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Signup failed. Please try again."
      console.error("Signup error:", error)
      setErrors({ form: errorMessage })
      toast.error(errorMessage)
    }
  }

  return (
    <>
      <OAuthButtons isLoading={isLoading} />

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background px-2 text-muted-foreground">
            Or continue with email
          </span>
        </div>
      </div>

      {errorList.length > 0 && (
        <div
          ref={errorSummaryRef}
          tabIndex={-1}
          role="alert"
          aria-labelledby="error-summary-title"
          className="p-4 rounded-lg border border-destructive/50 bg-destructive/10 animate-in fade-in slide-in-from-top-2"
        >
          <div className="flex gap-3">
            <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p id="error-summary-title" className="font-medium text-destructive">
                Please fix the following errors:
              </p>
              <ul className="text-sm text-destructive/90 space-y-1">
                {errorList.map(([field, message]) => (
                  <li key={field}>
                    <a
                      href={`#${field}`}
                      className="underline underline-offset-2 hover:text-destructive"
                    >
                      {message}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="firstName">First name</Label>
            <Input
              ref={errors.firstName ? firstErrorRef : undefined}
              id="firstName"
              name="firstName"
              placeholder="John"
              autoComplete="given-name"
              className="h-12 bg-input border-border transition-all duration-200 focus:scale-[1.01]"
              disabled={isLoading}
              aria-invalid={!!errors.firstName}
              aria-describedby={errors.firstName ? "firstName-error" : undefined}
            />
            {errors.firstName && (
              <p id="firstName-error" className="text-sm text-destructive animate-in fade-in slide-in-from-top-1">
                {errors.firstName}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="lastName">Last name</Label>
            <Input
              id="lastName"
              name="lastName"
              placeholder="Doe"
              autoComplete="family-name"
              className="h-12 bg-input border-border transition-all duration-200 focus:scale-[1.01]"
              disabled={isLoading}
              aria-invalid={!!errors.lastName}
              aria-describedby={errors.lastName ? "lastName-error" : undefined}
            />
            {errors.lastName && (
              <p id="lastName-error" className="text-sm text-destructive animate-in fade-in slide-in-from-top-1">
                {errors.lastName}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            placeholder="rider@example.com"
            autoComplete="email"
            className="h-12 bg-input border-border transition-all duration-200 focus:scale-[1.01]"
            disabled={isLoading}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "email-error" : undefined}
          />
          {errors.email && (
            <p id="email-error" className="text-sm text-destructive animate-in fade-in slide-in-from-top-1">
              {errors.email}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="phone">Phone number</Label>
          <PhoneInput
            id="phone"
            name="phone"
            placeholder="+91 98765 43210"
            className="transition-all duration-200 focus:scale-[1.01]"
            disabled={isLoading}
            value={phone}
            onChange={setPhone}
            aria-invalid={!!errors.phone}
            aria-describedby={errors.phone ? "phone-error" : undefined}
          />
          {errors.phone && (
            <p id="phone-error" className="text-sm text-destructive animate-in fade-in slide-in-from-top-1">
              {errors.phone}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <PasswordInput
            id="password"
            name="password"
            placeholder="Create a password"
            autoComplete="new-password"
            disabled={isLoading}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={!!errors.password}
            aria-describedby="password-strength password-error"
          />
          <PasswordStrength password={password} />
          {errors.password && (
            <p id="password-error" className="text-sm text-destructive animate-in fade-in slide-in-from-top-1">
              {errors.password}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Confirm password</Label>
          <PasswordInput
            id="confirmPassword"
            name="confirmPassword"
            placeholder="Confirm your password"
            autoComplete="new-password"
            disabled={isLoading}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            aria-invalid={!!errors.confirmPassword}
            aria-describedby="password-match confirmPassword-error"
          />
          <PasswordMatch
            password={password}
            confirmPassword={confirmPassword}
          />
          {errors.confirmPassword && (
            <p id="confirmPassword-error" className="text-sm text-destructive animate-in fade-in slide-in-from-top-1">
              {errors.confirmPassword}
            </p>
          )}
        </div>

        <Button
          type="submit"
          className="w-full h-12 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
          disabled={isLoading}
        >
          {isLoading ? "Creating account..." : "Create account"}
        </Button>

        <p className="text-xs text-center text-muted-foreground">
          By creating an account, you agree to our{" "}
          <Link href="/terms" className="underline underline-offset-4 hover:text-foreground">
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline underline-offset-4 hover:text-foreground">
            Privacy Policy
          </Link>
        </p>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/auth/login" className="text-foreground underline underline-offset-4 hover:text-primary">
          Sign in
        </Link>
      </p>
    </>
  )
}
