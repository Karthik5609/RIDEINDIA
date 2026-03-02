import { NextRequest } from "next/server"

import { readBearerToken, verifyAuthToken } from "@/lib/auth"

export function getAuthPayload(request: NextRequest) {
  const token = readBearerToken(request.headers.get("authorization"))
  if (!token) {
    throw new Error("Unauthorized")
  }

  return verifyAuthToken(token)
}
