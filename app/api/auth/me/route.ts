import { NextRequest, NextResponse } from "next/server"
import connectDB from "@/lib/mongodb"
import User from "@/models/User"
import { readBearerToken, verifyAuthToken } from "@/lib/auth"

export async function GET(request: NextRequest) {
  try {
    const token = readBearerToken(request.headers.get("authorization"))
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const payload = verifyAuthToken(token)
    await connectDB()

    const user = await User.findById(payload.userId)
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    return NextResponse.json(
      {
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
      },
      { status: 200 }
    )
  } catch (error) {
    if (error instanceof Error) {
      if (
        error.message.includes("jwt") ||
        error.message.includes("token") ||
        error.message.includes("Invalid")
      ) {
        return NextResponse.json({ error: "Invalid session" }, { status: 401 })
      }
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(
      { error: "Unable to validate session" },
      { status: 500 }
    )
  }
}
