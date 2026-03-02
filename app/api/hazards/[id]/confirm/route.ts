import { NextRequest, NextResponse } from "next/server"
import { Types } from "mongoose"

import { getAuthPayload } from "@/lib/api-auth"
import connectDB from "@/lib/mongodb"
import Hazard from "@/models/Hazard"

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = getAuthPayload(request)
    await connectDB()
    const { id } = await params

    const hazard = await Hazard.findById(id)
    if (!hazard) {
      return NextResponse.json({ error: "Hazard not found" }, { status: 404 })
    }

    const userId = payload.userId
    const hasConfirmed = hazard.confirmations.some(
      (value) => value.toString() === userId
    )

    if (hasConfirmed) {
      hazard.confirmations = hazard.confirmations.filter(
        (value) => value.toString() !== userId
      )
    } else {
      hazard.confirmations.push(new Types.ObjectId(userId))
      hazard.rejections = hazard.rejections.filter(
        (value) => value.toString() !== userId
      )
    }

    await hazard.save()

    return NextResponse.json(
      {
        confirmations: hazard.confirmations.length,
        rejections: hazard.rejections.length,
        userVote: hasConfirmed ? null : "confirmed",
      },
      { status: 200 }
    )
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json(
      { error: "Failed to confirm hazard" },
      { status: 500 }
    )
  }
}
