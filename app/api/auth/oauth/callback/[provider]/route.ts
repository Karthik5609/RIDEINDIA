import { NextRequest, NextResponse } from "next/server"
import bcryptjs from "bcryptjs"

import connectDB from "@/lib/mongodb"
import User from "@/models/User"
import { signAuthToken } from "@/lib/auth"

type OAuthProvider = "google" | "github"

type OAuthUserProfile = {
  providerId: string
  email: string
  firstName: string
  lastName: string
}

function resolveProvider(value: string): OAuthProvider | null {
  if (value === "google" || value === "github") return value
  return null
}

function getConfiguredBaseUrl() {
  const envBaseUrl = process.env.APP_BASE_URL || process.env.NEXT_PUBLIC_APP_URL
  if (!envBaseUrl) return null
  return envBaseUrl.trim().replace(/\/+$/, "")
}

function getBaseUrl(request: NextRequest) {
  const configuredBaseUrl = getConfiguredBaseUrl()
  if (configuredBaseUrl) return configuredBaseUrl

  const forwardedProto = request.headers.get("x-forwarded-proto")
  const forwardedHost = request.headers.get("x-forwarded-host")
  const host = forwardedHost || request.headers.get("host")
  const protocol = forwardedProto || (host?.includes("localhost") ? "http" : "https")
  return `${protocol}://${host}`
}

function redirectToLogin(request: NextRequest, errorCode: string) {
  const baseUrl = getBaseUrl(request)
  return NextResponse.redirect(`${baseUrl}/auth/login?oauth_error=${encodeURIComponent(errorCode)}`)
}

function splitName(fullName: string) {
  const normalized = fullName.trim()
  if (!normalized) return { firstName: "Rider", lastName: "India" }
  const parts = normalized.split(/\s+/)
  if (parts.length === 1) return { firstName: parts[0], lastName: "Rider" }
  return { firstName: parts[0], lastName: parts.slice(1).join(" ") }
}

async function exchangeGoogleCode(
  request: NextRequest,
  code: string
): Promise<OAuthUserProfile> {
  const clientId = process.env.GOOGLE_CLIENT_ID || ""
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET || ""
  if (!clientId || !clientSecret) {
    throw new Error("google_not_configured")
  }

  const redirectUri = `${getBaseUrl(request)}/api/auth/oauth/callback/google`

  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  })

  const tokenData = (await tokenResponse.json()) as { access_token?: string }
  if (!tokenResponse.ok || !tokenData.access_token) {
    throw new Error("google_token_exchange_failed")
  }

  const profileResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  })
  const profile = (await profileResponse.json()) as {
    id?: string
    email?: string
    given_name?: string
    family_name?: string
    name?: string
  }

  if (!profileResponse.ok || !profile.email) {
    throw new Error("google_profile_fetch_failed")
  }

  const fallbackName = splitName(profile.name || "")
  return {
    providerId: profile.id || profile.email,
    email: profile.email.toLowerCase(),
    firstName: profile.given_name || fallbackName.firstName,
    lastName: profile.family_name || fallbackName.lastName,
  }
}

async function exchangeGitHubCode(
  request: NextRequest,
  code: string
): Promise<OAuthUserProfile> {
  const clientId = process.env.GITHUB_CLIENT_ID || ""
  const clientSecret = process.env.GITHUB_CLIENT_SECRET || ""
  if (!clientId || !clientSecret) {
    throw new Error("github_not_configured")
  }

  const redirectUri = `${getBaseUrl(request)}/api/auth/oauth/callback/github`

  const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: redirectUri,
    }),
  })

  const tokenData = (await tokenResponse.json()) as { access_token?: string }
  if (!tokenResponse.ok || !tokenData.access_token) {
    throw new Error("github_token_exchange_failed")
  }

  const userResponse = await fetch("https://api.github.com/user", {
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
      Accept: "application/vnd.github+json",
    },
  })
  const userData = (await userResponse.json()) as {
    id?: number
    name?: string
    login?: string
    email?: string | null
  }
  if (!userResponse.ok || !userData.id) {
    throw new Error("github_profile_fetch_failed")
  }

  let email = userData.email || ""
  if (!email) {
    const emailResponse = await fetch("https://api.github.com/user/emails", {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        Accept: "application/vnd.github+json",
      },
    })
    const emailData = (await emailResponse.json()) as Array<{
      email: string
      primary: boolean
      verified: boolean
    }>
    if (!emailResponse.ok) {
      throw new Error("github_email_fetch_failed")
    }
    const bestEmail =
      emailData.find((item) => item.primary && item.verified) ||
      emailData.find((item) => item.verified) ||
      emailData[0]
    email = bestEmail?.email || ""
  }

  if (!email) {
    throw new Error("github_email_missing")
  }

  const fallbackName = splitName(userData.name || userData.login || "")
  return {
    providerId: String(userData.id),
    email: email.toLowerCase(),
    firstName: fallbackName.firstName,
    lastName: fallbackName.lastName,
  }
}

async function resolveOAuthProfile(
  provider: OAuthProvider,
  request: NextRequest,
  code: string
) {
  if (provider === "google") {
    return exchangeGoogleCode(request, code)
  }
  return exchangeGitHubCode(request, code)
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  try {
    const { provider: rawProvider } = await params
    const provider = resolveProvider(rawProvider)
    if (!provider) {
      return redirectToLogin(request, "invalid_provider")
    }

    const code = request.nextUrl.searchParams.get("code")
    const state = request.nextUrl.searchParams.get("state")
    if (!code || !state) {
      return redirectToLogin(request, "missing_oauth_params")
    }

    const expectedState = request.cookies.get(`oauth_state_${provider}`)?.value
    if (!expectedState || expectedState !== state) {
      return redirectToLogin(request, "invalid_oauth_state")
    }

    const profile = await resolveOAuthProfile(provider, request, code)
    await connectDB()

    let user = await User.findOne({ email: profile.email })

    if (!user) {
      const randomPassword = `${provider}:${profile.providerId}:${crypto.randomUUID()}`
      const hashedPassword = await bcryptjs.hash(randomPassword, 10)
      user = await User.create({
        firstName: profile.firstName,
        lastName: profile.lastName,
        email: profile.email,
        phone: "0000000000",
        password: hashedPassword,
      })
    } else {
      const updates: Record<string, string> = {}
      if (!user.firstName && profile.firstName) updates.firstName = profile.firstName
      if (!user.lastName && profile.lastName) updates.lastName = profile.lastName
      if (Object.keys(updates).length > 0) {
        user = await User.findByIdAndUpdate(user._id, updates, { new: true })
      }
    }

    if (!user) {
      return redirectToLogin(request, "oauth_user_creation_failed")
    }

    const token = signAuthToken({
      userId: user._id.toString(),
      email: user.email,
    })

    const baseUrl = getBaseUrl(request)
    const redirectUrl = new URL("/auth/oauth-callback", baseUrl)
    redirectUrl.searchParams.set("token", token)

    const response = NextResponse.redirect(redirectUrl.toString())
    response.cookies.set(`oauth_state_${provider}`, "", {
      httpOnly: true,
      secure: baseUrl.startsWith("https://"),
      sameSite: "lax",
      maxAge: 0,
      path: "/",
    })

    return response
  } catch (error) {
    console.error("OAuth callback error:", error)
    if (error instanceof Error) {
      return redirectToLogin(request, error.message)
    }
    return redirectToLogin(request, "oauth_callback_failed")
  }
}
