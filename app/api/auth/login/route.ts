import { NextRequest, NextResponse } from "next/server"
import bcryptjs from "bcryptjs"
import connectDB from "@/lib/mongodb"
import User from "@/models/User"
import { signAuthToken } from "@/lib/auth"

export async function POST(request: NextRequest) {
  try {
    await connectDB()

    const { email, password } = await request.json()
    const normalizedEmail = String(email || "").trim().toLowerCase()

    // Validation
    if (!normalizedEmail || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      )
    }

    // Find user
    const user = await User.findOne({ email: normalizedEmail })
    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      )
    }

    // Check password
    const isPasswordValid = await bcryptjs.compare(password, user.password)
    if (!isPasswordValid) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      )
    }

    // Generate JWT token
    const token = signAuthToken({
      userId: user._id.toString(),
      email: user.email,
    })

    return NextResponse.json(
      {
        message: "Login successful",
        user: {
          id: user._id.toString(),
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          phone: user.phone,
          experience: user.experience,
          city: user.city,
          bio: user.bio,
          ridingYears: user.ridingYears,
          isMentor: user.isMentor,
          menteeCount: user.menteeCount,
          mentorRating: user.mentorRating,
          preferredLanguage: user.preferredLanguage || "en",
          womenSafetyMode: Boolean(user.womenSafetyMode),
        },
        token,
      },
      { status: 200 }
    )
  } catch (error) {
    console.error("Login error:", error)

    // Better error messages
    if (error instanceof Error) {
      if (error.message.includes("MongoServerError") || error.message.includes("connection")) {
        return NextResponse.json(
          { error: "Database connection error. Please try again." },
          { status: 500 }
        )
      }
      return NextResponse.json(
        { error: error.message || "An error occurred during login" },
        { status: 500 }
      )
    }

    return NextResponse.json(
      { error: "An error occurred during login. Please try again." },
      { status: 500 }
    )
  }
}
