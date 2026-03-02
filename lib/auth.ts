import jwt, { JwtPayload } from "jsonwebtoken"

export interface AuthTokenPayload {
  userId: string
  email: string
}

const jwtSecret = process.env.JWT_SECRET

if (!jwtSecret) {
  throw new Error(
    "Please define the JWT_SECRET environment variable inside .env.local"
  )
}

const JWT_SECRET = jwtSecret

export function signAuthToken(payload: AuthTokenPayload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "30d" })
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload | string

  if (typeof decoded === "string" || !decoded.userId || !decoded.email) {
    throw new Error("Invalid token payload")
  }

  return {
    userId: String(decoded.userId),
    email: String(decoded.email),
  }
}

export function readBearerToken(authHeader: string | null): string | null {
  if (!authHeader) return null

  const [scheme, token] = authHeader.split(" ")
  if (scheme !== "Bearer" || !token) return null

  return token
}
