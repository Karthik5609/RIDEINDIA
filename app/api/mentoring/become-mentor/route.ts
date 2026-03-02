import { NextRequest, NextResponse } from "next/server"

import { getAuthPayload } from "@/lib/api-auth"
import connectDB from "@/lib/mongodb"
import User from "@/models/User"

export async function POST(request: NextRequest) {
  try {
    const payload = getAuthPayload(request)
    await connectDB()

    const updatedUser = await User.findByIdAndUpdate(
      payload.userId,
      { isMentor: true },
      { new: true }
    )

    if (!updatedUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    return NextResponse.json(
      {
        user: {
          id: updatedUser._id.toString(),
          firstName: updatedUser.firstName,
          lastName: updatedUser.lastName,
          email: updatedUser.email,
          phone: updatedUser.phone,
          experience: updatedUser.experience,
          city: updatedUser.city,
          bio: updatedUser.bio,
          ridingYears: updatedUser.ridingYears,
          isMentor: updatedUser.isMentor,
          menteeCount: updatedUser.menteeCount,
          mentorRating: updatedUser.mentorRating,
        },
      },
      { status: 200 }
    )
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json(
      { error: "Failed to update mentor status" },
      { status: 500 }
    )
  }
}
