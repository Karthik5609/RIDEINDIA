import { NextRequest, NextResponse } from "next/server"

import { getAuthPayload } from "@/lib/api-auth"
import connectDB from "@/lib/mongodb"
import Trip from "@/models/Trip"

type TripStatus = "planning" | "upcoming" | "ongoing" | "completed"

type TripOrganizer = {
  _id: { toString: () => string }
  firstName?: string
  lastName?: string
}

function mapTripForClient(
  trip: {
    _id: { toString: () => string }
    organizerId: unknown
    title: string
    description: string
    startPoint: string
    endPoint: string
    distance: number
    difficulty: "easy" | "moderate" | "challenging"
    departureDate: Date
    duration: number
    maxParticipants: number
    participants: Array<{ toString: () => string }>
    status: TripStatus
  },
  currentUserId: string
) {
  const organizer = trip.organizerId as TripOrganizer
  return {
    id: trip._id.toString(),
    organizerId: organizer?._id?.toString() || "",
    organizerName: `${organizer?.firstName || ""} ${organizer?.lastName || ""}`.trim(),
    title: trip.title,
    description: trip.description,
    startPoint: trip.startPoint,
    endPoint: trip.endPoint,
    distance: trip.distance,
    difficulty: trip.difficulty,
    departureDate: trip.departureDate.toISOString(),
    duration: trip.duration,
    maxParticipants: trip.maxParticipants,
    participants: trip.participants.length,
    status: trip.status,
    isJoined: trip.participants.some((p) => p.toString() === currentUserId),
  }
}

export async function GET(request: NextRequest) {
  try {
    const payload = getAuthPayload(request)
    await connectDB()

    const status = request.nextUrl.searchParams.get("status")
    const query: { status?: TripStatus } = {}
    if (
      status &&
      ["planning", "upcoming", "ongoing", "completed"].includes(status)
    ) {
      query.status = status as TripStatus
    }

    const trips = await Trip.find(query)
      .sort({ departureDate: 1 })
      .populate("organizerId", "firstName lastName")

    return NextResponse.json(
      {
        trips: trips.map((trip) => mapTripForClient(trip, payload.userId)),
      },
      { status: 200 }
    )
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json({ error: "Failed to load trips" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const payload = getAuthPayload(request)
    await connectDB()

    const body = await request.json()
    const title = String(body.title || "").trim()
    const description = String(body.description || "").trim()
    const startPoint = String(body.startPoint || "").trim()
    const endPoint = String(body.endPoint || "").trim()
    const distance = Number(body.distance || 0)
    const difficulty = String(body.difficulty || "moderate")
    const departureDate = new Date(body.departureDate)
    const duration = Number(body.duration || 1)
    const maxParticipants = Number(body.maxParticipants || 0)

    if (
      !title ||
      !description ||
      !startPoint ||
      !endPoint ||
      !body.departureDate ||
      !maxParticipants
    ) {
      return NextResponse.json(
        {
          error:
            "Title, description, route points, departure date, and max participants are required",
        },
        { status: 400 }
      )
    }

    if (!["easy", "moderate", "challenging"].includes(difficulty)) {
      return NextResponse.json({ error: "Invalid difficulty" }, { status: 400 })
    }

    if (Number.isNaN(departureDate.getTime())) {
      return NextResponse.json(
        { error: "Invalid departure date" },
        { status: 400 }
      )
    }

    if (!Number.isFinite(maxParticipants) || maxParticipants < 1) {
      return NextResponse.json(
        { error: "Max participants must be at least 1" },
        { status: 400 }
      )
    }

    const created = await Trip.create({
      organizerId: payload.userId,
      title,
      description,
      startPoint,
      endPoint,
      distance: Number.isFinite(distance) && distance > 0 ? distance : 0,
      difficulty,
      departureDate,
      duration: Number.isFinite(duration) && duration > 0 ? duration : 1,
      maxParticipants,
      participants: [payload.userId],
      status: "planning",
    })

    await created.populate("organizerId", "firstName lastName")

    return NextResponse.json(
      { trip: mapTripForClient(created, payload.userId) },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json({ error: "Failed to create trip" }, { status: 500 })
  }
}
