import { NextRequest, NextResponse } from "next/server"

import { getAuthPayload } from "@/lib/api-auth"
import connectDB from "@/lib/mongodb"
import MentorshipRequest from "@/models/MentorshipRequest"
import User from "@/models/User"

type ExperienceLevel = "beginner" | "intermediate" | "advanced" | "expert"

type MentorRecord = {
  _id: { toString: () => string }
  firstName: string
  lastName: string
  experience: ExperienceLevel
  ridingYears: number
  bio: string
  city: string
  menteeCount: number
  mentorRating?: number
}

export async function GET(request: NextRequest) {
  try {
    const payload = getAuthPayload(request)
    await connectDB()

    const search = request.nextUrl.searchParams.get("search")?.trim() || ""
    const experience =
      (request.nextUrl.searchParams.get("experience") as
        | ExperienceLevel
        | "all"
        | null) || "all"

    const andConditions: Array<Record<string, unknown>> = [
      { _id: { $ne: payload.userId } },
      {
        $or: [
          { isMentor: true },
          { experience: { $in: ["advanced", "expert"] } },
        ],
      },
    ]

    if (experience !== "all") {
      andConditions.push({ experience })
    }

    if (search) {
      const regex = new RegExp(search, "i")
      andConditions.push({
        $or: [{ firstName: regex }, { lastName: regex }, { city: regex }],
      })
    }

    const mentors = (await User.find({ $and: andConditions })
      .sort({ mentorRating: -1, ridingYears: -1 })
      .select(
        "firstName lastName experience ridingYears bio city menteeCount mentorRating isMentor"
      )) as unknown as MentorRecord[]

    const mentorIds = mentors.map((mentor) => mentor._id.toString())
    const requests = await MentorshipRequest.find({
      menteeId: payload.userId,
      mentorId: { $in: mentorIds },
      status: { $in: ["pending", "accepted"] },
    }).select("mentorId")

    const requestedMentorIds = new Set(
      requests.map((requestDoc) => requestDoc.mentorId.toString())
    )

    const response = mentors.map((mentor) => ({
      id: mentor._id.toString(),
      name: `${mentor.firstName} ${mentor.lastName}`.trim(),
      experience: mentor.experience,
      ridingYears: mentor.ridingYears || 0,
      bio: mentor.bio || "Experienced rider available for mentoring.",
      city: mentor.city || "India",
      mentees: mentor.menteeCount || 0,
      rating: mentor.mentorRating ?? 4.8,
      hasRequested: requestedMentorIds.has(mentor._id.toString()),
    }))

    return NextResponse.json({ mentors: response }, { status: 200 })
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json(
      { error: "Failed to load mentors" },
      { status: 500 }
    )
  }
}
