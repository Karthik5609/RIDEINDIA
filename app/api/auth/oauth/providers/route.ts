import { NextResponse } from "next/server"

function isConfigured(value?: string) {
  return Boolean(value && value.trim().length > 0)
}

export async function GET() {
  const google =
    isConfigured(process.env.GOOGLE_CLIENT_ID) &&
    isConfigured(process.env.GOOGLE_CLIENT_SECRET)
  const github =
    isConfigured(process.env.GITHUB_CLIENT_ID) &&
    isConfigured(process.env.GITHUB_CLIENT_SECRET)

  return NextResponse.json(
    {
      providers: {
        google,
        github,
      },
    },
    { status: 200 }
  )
}
