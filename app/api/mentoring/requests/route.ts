import { NextRequest, NextResponse } from "next/server"

import { getAuthPayload } from "@/lib/api-auth"
import connectDB from "@/lib/mongodb"
import MentorshipRequest from "@/models/MentorshipRequest"
import User from "@/models/User"

export async function GET(request: NextRequest) {
  try {
    const payload = getAuthPayload(request)
    await connectDB()

    const requests = await MentorshipRequest.find({
      menteeId: payload.userId,
    })
      .sort({ createdAt: -1 })
      .populate("mentorId", "firstName lastName")

    const response = requests.map((requestDoc) => {
      const mentor = requestDoc.mentorId as unknown as {
        _id: { toString: () => string }
        firstName?: string
        lastName?: string
      }

      return {
        id: requestDoc._id.toString(),
        mentorId: mentor?._id?.toString() || "",
        mentorName: `${mentor?.firstName || ""} ${mentor?.lastName || ""}`.trim(),
        status: requestDoc.status,
        message: requestDoc.message || "",
      }
    })

    return NextResponse.json({ requests: response }, { status: 200 })
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json(
      { error: "Failed to load mentoring requests" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const payload = getAuthPayload(request)
    await connectDB()

    const body = await request.json()
    const mentorId = String(body.mentorId || "").trim()
    const message = String(body.message || "").trim()

    if (!mentorId) {
      return NextResponse.json({ error: "Mentor is required" }, { status: 400 })
    }

    if (mentorId === payload.userId) {
      return NextResponse.json(
        { error: "You cannot request mentoring from yourself" },
        { status: 400 }
      )
    }

    const mentor = await User.findById(mentorId).select(
      "isMentor experience firstName lastName"
    )
    if (!mentor) {
      return NextResponse.json({ error: "Mentor not found" }, { status: 404 })
    }

    if (
      !mentor.isMentor &&
      !["advanced", "expert"].includes(mentor.experience || "")
    ) {
      return NextResponse.json(
        { error: "Selected user is not available for mentoring" },
        { status: 400 }
      )
    }

    const existingRequest = await MentorshipRequest.findOne({
      mentorId,
      menteeId: payload.userId,
      status: { $in: ["pending", "accepted"] },
    })

    if (existingRequest) {
      return NextResponse.json(
        { error: "Mentoring request already sent" },
        { status: 409 }
      )
    }

    const created = await MentorshipRequest.create({
      mentorId,
      menteeId: payload.userId,
      status: "pending",
      message,
    })

    return NextResponse.json(
      {
        request: {
          id: created._id.toString(),
          mentorId,
          status: created.status,
          message: created.message,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json(
      { error: "Failed to send mentoring request" },
      { status: 500 }
    )
  }
}
