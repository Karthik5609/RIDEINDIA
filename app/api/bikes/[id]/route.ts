import { NextRequest, NextResponse } from "next/server"
import connectDB from "@/lib/mongodb"
import Bike from "@/models/Bike"
import { readBearerToken, verifyAuthToken } from "@/lib/auth"

function requireAuth(request: NextRequest) {
  const token = readBearerToken(request.headers.get("authorization"))
  if (!token) {
    throw new Error("Unauthorized")
  }

  return verifyAuthToken(token)
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = requireAuth(request)
    await connectDB()
    const { id } = await params

    const deleted = await Bike.findOneAndDelete({
      _id: id,
      userId: payload.userId,
    })

    if (!deleted) {
      return NextResponse.json({ error: "Bike not found" }, { status: 404 })
    }

    return NextResponse.json({ message: "Bike deleted" }, { status: 200 })
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    return NextResponse.json({ error: "Failed to delete bike" }, { status: 500 })
  }
}
