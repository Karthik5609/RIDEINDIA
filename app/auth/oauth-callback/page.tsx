"use client"

import React from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { toast } from "sonner"

import { useAuth } from "@/contexts/AuthContext"

function OAuthCallbackContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { loginWithToken } = useAuth()

  React.useEffect(() => {
    const token = searchParams.get("token")
    if (!token) {
      toast.error("OAuth login failed")
      router.replace("/auth/login?oauth_error=missing_token")
      return
    }

    const completeLogin = async () => {
      try {
        await loginWithToken(token)
        toast.success("Login successful")
        router.replace("/dashboard")
      } catch (error) {
        const message = error instanceof Error ? error.message : "OAuth login failed"
        toast.error(message)
        router.replace(`/auth/login?oauth_error=${encodeURIComponent(message)}`)
      }
    }

    completeLogin()
  }, [loginWithToken, router, searchParams])

  return (
    <div className="flex min-h-screen items-center justify-center">
      <p className="text-muted-foreground">Completing OAuth login...</p>
    </div>
  )
}

export default function OAuthCallbackPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <p className="text-muted-foreground">Completing OAuth login...</p>
        </div>
      }
    >
      <OAuthCallbackContent />
    </React.Suspense>
  )
}
