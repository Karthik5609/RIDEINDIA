import { NextRequest, NextResponse } from "next/server"
import { Types } from "mongoose"

import { getAuthPayload } from "@/lib/api-auth"
import connectDB from "@/lib/mongodb"
import Trip from "@/models/Trip"

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = getAuthPayload(request)
    await connectDB()
    const { id } = await params

    const trip = await Trip.findById(id)
    if (!trip) {
      return NextResponse.json({ error: "Trip not found" }, { status: 404 })
    }

    const alreadyJoined = trip.participants.some(
      (participantId) => participantId.toString() === payload.userId
    )

    if (!alreadyJoined && trip.participants.length >= trip.maxParticipants) {
      return NextResponse.json({ error: "Trip is full" }, { status: 400 })
    }

    if (!alreadyJoined) {
      trip.participants.push(new Types.ObjectId(payload.userId))
      await trip.save()
    }

    return NextResponse.json(
      {
        participants: trip.participants.length,
        maxParticipants: trip.maxParticipants,
        isJoined: true,
      },
      { status: 200 }
    )
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json({ error: "Failed to join trip" }, { status: 500 })
  }
}
