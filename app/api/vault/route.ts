import { NextRequest, NextResponse } from "next/server"

import { getAuthPayload } from "@/lib/api-auth"
import connectDB from "@/lib/mongodb"
import VaultEntry, { VaultCategory } from "@/models/VaultEntry"

const VALID_CATEGORIES: VaultCategory[] = [
  "service",
  "insurance",
  "puc",
  "license",
  "registration",
  "other",
]
const MAX_IMAGE_DATA_LENGTH = 3_000_000

function normalizeStatus(expiryDate?: Date) {
  if (!expiryDate) return "active"
  return expiryDate.getTime() < Date.now() ? "expired" : "active"
}

function normalizeImageData(value: unknown) {
  if (typeof value !== "string") return ""
  return value.trim()
}

function isValidImageData(imageData: string) {
  if (!imageData) return true
  if (!imageData.startsWith("data:image/")) return false
  if (imageData.length > MAX_IMAGE_DATA_LENGTH) return false
  return true
}

export async function GET(request: NextRequest) {
  try {
    const payload = getAuthPayload(request)
    await connectDB()

    const entries = await VaultEntry.find({ userId: payload.userId }).sort({
      expiryDate: 1,
      createdAt: -1,
    })

    return NextResponse.json(
      {
        entries: entries.map((entry) => ({
          id: entry._id.toString(),
          category: entry.category,
          title: entry.title,
          provider: entry.provider,
          documentNumber: entry.documentNumber,
          imageData: entry.imageData || null,
          issueDate: entry.issueDate ? entry.issueDate.toISOString() : null,
          expiryDate: entry.expiryDate ? entry.expiryDate.toISOString() : null,
          notes: entry.notes,
          status: entry.status,
          createdAt: entry.createdAt.toISOString(),
        })),
      },
      { status: 200 }
    )
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json(
      { error: "Failed to load vault entries" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const payload = getAuthPayload(request)
    await connectDB()

    const body = await request.json()
    const category = String(body.category || "other").trim() as VaultCategory
    const title = String(body.title || "").trim()
    const provider = String(body.provider || "").trim()
    const documentNumber = String(body.documentNumber || "").trim()
    const imageData = normalizeImageData(body.imageData)
    const notes = String(body.notes || "").trim()
    const issueDate = body.issueDate ? new Date(body.issueDate) : undefined
    const expiryDate = body.expiryDate ? new Date(body.expiryDate) : undefined

    if (!VALID_CATEGORIES.includes(category)) {
      return NextResponse.json({ error: "Invalid category" }, { status: 400 })
    }

    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 })
    }

    if (!isValidImageData(imageData)) {
      return NextResponse.json(
        { error: "Invalid image format or size. Use image files up to 2MB." },
        { status: 400 }
      )
    }

    if (issueDate && Number.isNaN(issueDate.getTime())) {
      return NextResponse.json({ error: "Invalid issue date" }, { status: 400 })
    }

    if (expiryDate && Number.isNaN(expiryDate.getTime())) {
      return NextResponse.json({ error: "Invalid expiry date" }, { status: 400 })
    }

    const created = await VaultEntry.create({
      userId: payload.userId,
      category,
      title,
      provider,
      documentNumber,
      imageData,
      issueDate,
      expiryDate,
      notes,
      status: normalizeStatus(expiryDate),
    })

    return NextResponse.json(
      {
        entry: {
          id: created._id.toString(),
          category: created.category,
          title: created.title,
          provider: created.provider,
          documentNumber: created.documentNumber,
          imageData: created.imageData || null,
          issueDate: created.issueDate ? created.issueDate.toISOString() : null,
          expiryDate: created.expiryDate ? created.expiryDate.toISOString() : null,
          notes: created.notes,
          status: created.status,
          createdAt: created.createdAt.toISOString(),
        },
      },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json(
      { error: "Failed to create vault entry" },
      { status: 500 }
    )
  }
}
