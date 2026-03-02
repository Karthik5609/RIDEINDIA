import { NextRequest, NextResponse } from "next/server"

import { getAuthPayload } from "@/lib/api-auth"
import connectDB from "@/lib/mongodb"
import RideCheckIn from "@/models/RideCheckIn"

export async function GET(request: NextRequest) {
  try {
    const payload = getAuthPayload(request)
    await connectDB()

    const checkIns = await RideCheckIn.find({ userId: payload.userId }).sort({
      startedAt: -1,
    })

    return NextResponse.json(
      {
        checkIns: checkIns.map((item) => ({
          id: item._id.toString(),
          tripName: item.tripName,
          destination: item.destination,
          notes: item.notes,
          emergencyContactName: item.emergencyContactName,
          emergencyContactPhone: item.emergencyContactPhone,
          latitude: item.latitude ?? null,
          longitude: item.longitude ?? null,
          status: item.status,
          startedAt: item.startedAt.toISOString(),
          checkedOutAt: item.checkedOutAt ? item.checkedOutAt.toISOString() : null,
        })),
      },
      { status: 200 }
    )
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json(
      { error: "Failed to load check-ins" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const payload = getAuthPayload(request)
    await connectDB()

    const body = await request.json()
    const tripName = String(body.tripName || "").trim()
    const destination = String(body.destination || "").trim()
    const notes = String(body.notes || "").trim()
    const emergencyContactName = String(body.emergencyContactName || "").trim()
    const emergencyContactPhone = String(body.emergencyContactPhone || "").trim()
    const latitude = body.latitude !== undefined ? Number(body.latitude) : null
    const longitude = body.longitude !== undefined ? Number(body.longitude) : null

    if (!tripName) {
      return NextResponse.json({ error: "Trip name is required" }, { status: 400 })
    }

    if (
      (latitude !== null && !Number.isFinite(latitude)) ||
      (longitude !== null && !Number.isFinite(longitude))
    ) {
      return NextResponse.json(
        { error: "Invalid location coordinates" },
        { status: 400 }
      )
    }

    const created = await RideCheckIn.create({
      userId: payload.userId,
      tripName,
      destination,
      notes,
      emergencyContactName,
      emergencyContactPhone,
      latitude: latitude ?? undefined,
      longitude: longitude ?? undefined,
      status: "active",
      startedAt: new Date(),
    })

    return NextResponse.json(
      {
        checkIn: {
          id: created._id.toString(),
          tripName: created.tripName,
          destination: created.destination,
          notes: created.notes,
          emergencyContactName: created.emergencyContactName,
          emergencyContactPhone: created.emergencyContactPhone,
          latitude: created.latitude ?? null,
          longitude: created.longitude ?? null,
          status: created.status,
          startedAt: created.startedAt.toISOString(),
          checkedOutAt: null,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json(
      { error: "Failed to create check-in" },
      { status: 500 }
    )
  }
}
