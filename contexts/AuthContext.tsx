"use client"

import React, { createContext, useContext, useState, useEffect } from "react"

interface User {
  id: string
  firstName: string
  lastName: string
  email: string
  phone?: string
  city?: string
  bio?: string
  ridingYears?: number
  experience: "beginner" | "intermediate" | "advanced" | "expert"
  isMentor?: boolean
  menteeCount?: number
  mentorRating?: number
  preferredLanguage?: "en" | "hi" | "ta" | "te" | "kn"
  womenSafetyMode?: boolean
}

interface AuthContextType {
  user: User | null
  token: string | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  signup: (
    firstName: string,
    lastName: string,
    email: string,
    phone: string,
    password: string
  ) => Promise<void>
  loginWithToken: (token: string) => Promise<void>
  logout: () => void
  updateUser: (user: User) => void
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const TOKEN_STORAGE_KEY = "authToken"
const USER_STORAGE_KEY = "authUser"

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const clearSession = React.useCallback(() => {
    setUser(null)
    setToken(null)
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    localStorage.removeItem(USER_STORAGE_KEY)
  }, [])

  // Load token from localStorage on mount
  useEffect(() => {
    let isMounted = true

    const loadSession = async () => {
      const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY)
      if (!savedToken) {
        if (isMounted) setIsLoading(false)
        return
      }

      try {
        const response = await fetch("/api/auth/me", {
          headers: {
            Authorization: `Bearer ${savedToken}`,
          },
        })

        if (!response.ok) {
          throw new Error("Session is invalid")
        }

        const data: { user: User } = await response.json()
        if (!isMounted) return

        setToken(savedToken)
        setUser(data.user)
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user))
      } catch (error) {
        if (!isMounted) return
        console.error("Session restore failed:", error)
        clearSession()
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    loadSession()

    return () => {
      isMounted = false
    }
  }, [clearSession])

  const login = async (email: string, password: string) => {
    setIsLoading(true)
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "Login failed")
      }

      const data = await response.json()
      setToken(data.token)
      setUser(data.user)
      localStorage.setItem(TOKEN_STORAGE_KEY, data.token)
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user))
    } catch (error) {
      console.error("Login error:", error)
      if (error instanceof Error) {
        throw error
      }
      throw new Error("Login failed. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const loginWithToken = async (nextToken: string) => {
    setIsLoading(true)
    try {
      const response = await fetch("/api/auth/me", {
        headers: {
          Authorization: `Bearer ${nextToken}`,
        },
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "Failed to restore account")
      }

      const data: { user: User } = await response.json()
      setToken(nextToken)
      setUser(data.user)
      localStorage.setItem(TOKEN_STORAGE_KEY, nextToken)
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user))
    } catch (error) {
      clearSession()
      if (error instanceof Error) {
        throw error
      }
      throw new Error("Failed to restore account")
    } finally {
      setIsLoading(false)
    }
  }

  const signup = async (
    firstName: string,
    lastName: string,
    email: string,
    phone: string,
    password: string
  ) => {
    setIsLoading(true)
    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName,
          lastName,
          email,
          phone,
          password,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "Signup failed")
      }

      const data = await response.json()
      setToken(data.token)
      setUser(data.user)
      localStorage.setItem(TOKEN_STORAGE_KEY, data.token)
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user))
    } catch (error) {
      console.error("Signup error:", error)
      if (error instanceof Error) {
        throw error
      }
      throw new Error("Signup failed. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const logout = () => {
    clearSession()
  }

  const updateUser = React.useCallback((updatedUser: User) => {
    setUser(updatedUser)
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updatedUser))
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        signup,
        loginWithToken,
        logout,
        updateUser,
        isAuthenticated: !!token && !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within AuthProvider")
  }
  return context
}
