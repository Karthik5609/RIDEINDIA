import { NextRequest, NextResponse } from "next/server"

import { getAuthPayload } from "@/lib/api-auth"
import connectDB from "@/lib/mongodb"
import RideCheckIn from "@/models/RideCheckIn"

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = getAuthPayload(request)
    await connectDB()
    const { id } = await params

    const checkIn = await RideCheckIn.findOne({
      _id: id,
      userId: payload.userId,
    })

    if (!checkIn) {
      return NextResponse.json({ error: "Check-in not found" }, { status: 404 })
    }

    checkIn.status = "safe"
    checkIn.checkedOutAt = new Date()
    await checkIn.save()

    return NextResponse.json(
      {
        checkIn: {
          id: checkIn._id.toString(),
          status: checkIn.status,
          checkedOutAt: checkIn.checkedOutAt.toISOString(),
        },
      },
      { status: 200 }
    )
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json(
      { error: "Failed to complete check-in" },
      { status: 500 }
    )
  }
}
