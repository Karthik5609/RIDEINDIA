import { NextRequest, NextResponse } from "next/server"
import bcryptjs from "bcryptjs"
import connectDB from "@/lib/mongodb"
import User from "@/models/User"
import { signAuthToken } from "@/lib/auth"

export async function POST(request: NextRequest) {
  try {
    await connectDB()

    const { firstName, lastName, email, phone, password } = await request.json()
    const normalizedEmail = String(email || "").trim().toLowerCase()
    const sanitizedPhone = String(phone || "").replace(/\D/g, "")

    // Validation
    if (!firstName || !lastName || !normalizedEmail || !sanitizedPhone || !password) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      )
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters" },
        { status: 400 }
      )
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: normalizedEmail })
    if (existingUser) {
      return NextResponse.json(
        { error: "Email already in use" },
        { status: 409 }
      )
    }

    // Hash password
    const hashedPassword = await bcryptjs.hash(password, 10)

    // Create user
    const user = await User.create({
      firstName,
      lastName,
      email: normalizedEmail,
      phone: sanitizedPhone,
      password: hashedPassword,
    })

    // Generate JWT token
    const token = signAuthToken({
      userId: user._id.toString(),
      email: user.email,
    })

    return NextResponse.json(
      {
        message: "Account created successfully",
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
      { status: 201 }
    )
  } catch (error) {
    console.error("Signup error:", error)

    // Better error messages
    if (error instanceof Error) {
      if (error.message.includes("MongoServerError")) {
        return NextResponse.json(
          { error: "Email already registered or database error" },
          { status: 409 }
        )
      }
      return NextResponse.json(
        { error: error.message || "An error occurred during signup" },
        { status: 500 }
      )
    }

    return NextResponse.json(
      { error: "An error occurred during signup. Please try again." },
      { status: 500 }
    )
  }
}
