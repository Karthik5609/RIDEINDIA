import { NextRequest, NextResponse } from "next/server"
import connectDB from "@/lib/mongodb"
import Bike from "@/models/Bike"
import { readBearerToken, verifyAuthToken } from "@/lib/auth"

function toClientBike(bike: {
  _id: { toString: () => string }
  brand: string
  model: string
  cc: number
  year: number
  color: string
  registration: string
  kmsDone: number
  condition: "excellent" | "good" | "fair"
}) {
  return {
    id: bike._id.toString(),
    brand: bike.brand,
    model: bike.model,
    cc: bike.cc,
    year: bike.year,
    color: bike.color,
    registration: bike.registration,
    kmsDone: bike.kmsDone,
    condition: bike.condition,
  }
}

function requireAuth(request: NextRequest) {
  const token = readBearerToken(request.headers.get("authorization"))
  if (!token) {
    throw new Error("Unauthorized")
  }

  return verifyAuthToken(token)
}

export async function GET(request: NextRequest) {
  try {
    const payload = requireAuth(request)
    await connectDB()

    const bikes = await Bike.find({ userId: payload.userId }).sort({
      createdAt: -1,
    })

    return NextResponse.json(
      { bikes: bikes.map((bike) => toClientBike(bike)) },
      { status: 200 }
    )
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    return NextResponse.json(
      { error: "Failed to fetch bikes" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const payload = requireAuth(request)
    await connectDB()

    const body = await request.json()
    const brand = String(body.brand || "").trim()
    const model = String(body.model || "").trim()
    const registration = String(body.registration || "")
      .trim()
      .toUpperCase()
    const cc = Number(body.cc)
    const year = Number(body.year)
    const color = String(body.color || "").trim()
    const kmsDone = Number(body.kmsDone || 0)
    const condition = String(body.condition || "good")

    if (!brand || !model || !registration || !Number.isFinite(cc) || cc <= 0) {
      return NextResponse.json(
        { error: "Brand, model, registration, and valid CC are required" },
        { status: 400 }
      )
    }

    if (!Number.isFinite(year) || year < 1900 || year > 2100) {
      return NextResponse.json(
        { error: "Please provide a valid manufacturing year" },
        { status: 400 }
      )
    }

    if (!["excellent", "good", "fair"].includes(condition)) {
      return NextResponse.json({ error: "Invalid bike condition" }, { status: 400 })
    }

    const bike = await Bike.create({
      userId: payload.userId,
      brand,
      model,
      cc,
      year,
      color,
      registration,
      kmsDone: Number.isFinite(kmsDone) && kmsDone > 0 ? kmsDone : 0,
      condition,
    })

    return NextResponse.json({ bike: toClientBike(bike) }, { status: 201 })
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    return NextResponse.json({ error: "Failed to create bike" }, { status: 500 })
  }
}
