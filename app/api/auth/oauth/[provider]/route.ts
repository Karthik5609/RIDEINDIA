import { NextRequest, NextResponse } from "next/server"

type OAuthProvider = "google" | "github"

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

function getProviderClientId(provider: OAuthProvider) {
  if (provider === "google") return process.env.GOOGLE_CLIENT_ID || ""
  return process.env.GITHUB_CLIENT_ID || ""
}

function buildOAuthUrl(
  provider: OAuthProvider,
  clientId: string,
  redirectUri: string,
  state: string
) {
  if (provider === "google") {
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      access_type: "offline",
      prompt: "consent",
      state,
    })
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: "read:user user:email",
    state,
  })
  return `https://github.com/login/oauth/authorize?${params.toString()}`
}

function redirectToLogin(request: NextRequest, errorCode: string) {
  const baseUrl = getBaseUrl(request)
  return NextResponse.redirect(`${baseUrl}/auth/login?oauth_error=${encodeURIComponent(errorCode)}`)
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  const { provider: rawProvider } = await params
  const provider = resolveProvider(rawProvider)

  if (!provider) {
    return redirectToLogin(request, "invalid_provider")
  }

  const clientId = getProviderClientId(provider)
  if (!clientId) {
    return redirectToLogin(request, `${provider}_not_configured`)
  }

  const baseUrl = getBaseUrl(request)
  const redirectUri = `${baseUrl}/api/auth/oauth/callback/${provider}`
  const state = crypto.randomUUID()
  const oauthUrl = buildOAuthUrl(provider, clientId, redirectUri, state)

  const response = NextResponse.redirect(oauthUrl)
  response.cookies.set(`oauth_state_${provider}`, state, {
    httpOnly: true,
    secure: baseUrl.startsWith("https://"),
    sameSite: "lax",
    maxAge: 10 * 60,
    path: "/",
  })
  return response
}
