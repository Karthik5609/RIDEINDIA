import { NextRequest, NextResponse } from "next/server"

import { getAuthPayload } from "@/lib/api-auth"
import connectDB from "@/lib/mongodb"
import Hazard, {
  HazardDocument,
  HazardSeverity,
  HazardStatus,
  HazardType,
} from "@/models/Hazard"

type HazardReporter = {
  _id: { toString: () => string }
  firstName?: string
  lastName?: string
}

const HAZARD_TYPES: HazardType[] = [
  "pothole",
  "gravel",
  "waterlogging",
  "accident",
  "oil_spill",
  "police_check",
  "road_block",
  "construction",
  "animal_crossing",
]

const HAZARD_SEVERITIES: HazardSeverity[] = ["low", "medium", "high"]
const HAZARD_STATUSES: HazardStatus[] = ["active", "resolved"]

function isHazardType(value: string): value is HazardType {
  return HAZARD_TYPES.includes(value as HazardType)
}

function isHazardSeverity(value: string): value is HazardSeverity {
  return HAZARD_SEVERITIES.includes(value as HazardSeverity)
}

function isHazardStatus(value: string): value is HazardStatus {
  return HAZARD_STATUSES.includes(value as HazardStatus)
}

function mapHazardForClient(hazard: HazardDocument, currentUserId: string) {
  const reporter = hazard.reporterId as unknown as HazardReporter
  const hasConfirmed = hazard.confirmations.some(
    (value) => value.toString() === currentUserId
  )
  const hasRejected = hazard.rejections.some(
    (value) => value.toString() === currentUserId
  )

  return {
    id: hazard._id.toString(),
    reporterId: reporter?._id?.toString() || "",
    reporterName: `${reporter?.firstName || ""} ${reporter?.lastName || ""}`.trim(),
    type: hazard.type,
    severity: hazard.severity,
    description: hazard.description,
    address: hazard.address,
    latitude: hazard.location.coordinates[1],
    longitude: hazard.location.coordinates[0],
    status: hazard.status,
    confirmations: hazard.confirmations.length,
    rejections: hazard.rejections.length,
    userVote: hasConfirmed ? "confirmed" : hasRejected ? "rejected" : null,
    createdAt: hazard.createdAt.toISOString(),
    expiresAt: hazard.expiresAt.toISOString(),
  }
}

export async function GET(request: NextRequest) {
  try {
    const payload = getAuthPayload(request)
    await connectDB()

    const searchParams = request.nextUrl.searchParams
    const type = String(searchParams.get("type") || "").trim()
    const severity = String(searchParams.get("severity") || "").trim()
    const status = String(searchParams.get("status") || "active").trim()
    const lat = Number(searchParams.get("lat") || "")
    const lng = Number(searchParams.get("lng") || "")
    const radiusKm = Number(searchParams.get("radiusKm") || "30")
    const limit = Number(searchParams.get("limit") || "100")

    const query: {
      type?: HazardType
      severity?: HazardSeverity
      status?: HazardStatus
      location?: {
        $near: {
          $geometry: {
            type: "Point"
            coordinates: [number, number]
          }
          $maxDistance: number
        }
      }
    } = {}

    if (type && isHazardType(type)) query.type = type
    if (severity && isHazardSeverity(severity)) query.severity = severity
    if (status && isHazardStatus(status)) query.status = status

    const hasValidLocation = Number.isFinite(lat) && Number.isFinite(lng)
    const maxDistanceMeters = Number.isFinite(radiusKm) && radiusKm > 0
      ? Math.min(radiusKm, 200) * 1000
      : 30000

    if (hasValidLocation) {
      query.location = {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [lng, lat],
          },
          $maxDistance: maxDistanceMeters,
        },
      }
    }

    const safeLimit =
      Number.isFinite(limit) && limit > 0 ? Math.min(limit, 200) : 100

    const hazards = await Hazard.find(query)
      .sort({ createdAt: -1 })
      .limit(safeLimit)
      .populate("reporterId", "firstName lastName")

    return NextResponse.json(
      { hazards: hazards.map((hazard) => mapHazardForClient(hazard, payload.userId)) },
      { status: 200 }
    )
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json(
      { error: "Failed to load hazards" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const payload = getAuthPayload(request)
    await connectDB()

    const body = await request.json()
    const type = String(body.type || "").trim()
    const severity = String(body.severity || "medium").trim()
    const description = String(body.description || "").trim()
    const address = String(body.address || "").trim()
    const latitude = Number(body.latitude)
    const longitude = Number(body.longitude)

    if (!isHazardType(type)) {
      return NextResponse.json({ error: "Invalid hazard type" }, { status: 400 })
    }

    if (!isHazardSeverity(severity)) {
      return NextResponse.json({ error: "Invalid hazard severity" }, { status: 400 })
    }

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return NextResponse.json(
        { error: "Valid latitude and longitude are required" },
        { status: 400 }
      )
    }

    if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
      return NextResponse.json(
        { error: "Coordinates are out of range" },
        { status: 400 }
      )
    }

    const created = await Hazard.create({
      reporterId: payload.userId,
      type,
      severity,
      description,
      address,
      location: {
        type: "Point",
        coordinates: [longitude, latitude],
      },
      status: "active",
      confirmations: [],
      rejections: [],
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    })

    await created.populate("reporterId", "firstName lastName")

    return NextResponse.json(
      { hazard: mapHazardForClient(created, payload.userId) },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json(
      { error: "Failed to report hazard" },
      { status: 500 }
    )
  }
}
