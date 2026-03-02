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

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = getAuthPayload(request)
    await connectDB()
    const { id } = await params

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

    const entry = await VaultEntry.findOneAndUpdate(
      { _id: id, userId: payload.userId },
      {
        category,
        title,
        provider,
        documentNumber,
        imageData,
        issueDate,
        expiryDate,
        notes,
        status: normalizeStatus(expiryDate),
      },
      { new: true }
    )

    if (!entry) {
      return NextResponse.json({ error: "Entry not found" }, { status: 404 })
    }

    return NextResponse.json(
      {
        entry: {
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
        },
      },
      { status: 200 }
    )
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json(
      { error: "Failed to update vault entry" },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = getAuthPayload(request)
    await connectDB()
    const { id } = await params

    const result = await VaultEntry.findOneAndDelete({
      _id: id,
      userId: payload.userId,
    })

    if (!result) {
      return NextResponse.json({ error: "Entry not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true }, { status: 200 })
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json(
      { error: "Failed to delete vault entry" },
      { status: 500 }
    )
  }
}
