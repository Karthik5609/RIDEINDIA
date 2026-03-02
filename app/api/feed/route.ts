import { randomUUID } from "crypto"
import { mkdir, writeFile } from "fs/promises"
import { extname, join } from "path"
import { NextRequest, NextResponse } from "next/server"

import { getAuthPayload } from "@/lib/api-auth"
import connectDB from "@/lib/mongodb"
import Experience, { ExperienceMediaItem } from "@/models/Experience"
import User from "@/models/User"

export const runtime = "nodejs"

class BadRequestError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "BadRequestError"
  }
}

type ExperienceUser = {
  _id: { toString: () => string }
  firstName?: string
  lastName?: string
}

const MAX_MEDIA_FILES = 6
const MAX_IMAGE_SIZE_BYTES = 8 * 1024 * 1024
const MAX_VIDEO_SIZE_BYTES = 50 * 1024 * 1024

const IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
])

const VIDEO_MIME_TYPES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
])

function getFileExtension(file: File): string {
  const fromName = extname(file.name || "").toLowerCase()
  if (fromName) return fromName

  if (file.type === "image/jpeg") return ".jpg"
  if (file.type === "image/png") return ".png"
  if (file.type === "image/webp") return ".webp"
  if (file.type === "image/gif") return ".gif"
  if (file.type === "video/mp4") return ".mp4"
  if (file.type === "video/webm") return ".webm"
  if (file.type === "video/quicktime") return ".mov"

  return ""
}

function normalizeDifficulty(value: string): "easy" | "moderate" | "challenging" {
  if (value === "easy" || value === "moderate" || value === "challenging") {
    return value
  }
  return "moderate"
}

function validateExternalMedia(
  media: unknown
): { valid: boolean; mediaItems: ExperienceMediaItem[]; error?: string } {
  if (!Array.isArray(media)) {
    return { valid: true, mediaItems: [] }
  }

  if (media.length > MAX_MEDIA_FILES) {
    return {
      valid: false,
      mediaItems: [],
      error: `Maximum ${MAX_MEDIA_FILES} files are allowed`,
    }
  }

  const parsed: ExperienceMediaItem[] = []
  for (const item of media) {
    if (!item || typeof item !== "object") {
      return { valid: false, mediaItems: [], error: "Invalid media payload" }
    }

    const url =
      "url" in item && typeof item.url === "string" ? item.url.trim() : ""
    const type = "type" in item && item.type === "video" ? "video" : "image"
    const mimeType =
      "mimeType" in item && typeof item.mimeType === "string"
        ? item.mimeType.trim()
        : type === "video"
          ? "video/mp4"
          : "image/jpeg"
    const fileName =
      "fileName" in item && typeof item.fileName === "string"
        ? item.fileName.trim()
        : "media"
    const size = "size" in item && typeof item.size === "number" ? item.size : 0

    if (!url.startsWith("/")) {
      return {
        valid: false,
        mediaItems: [],
        error: "Media URL must be an internal path",
      }
    }

    parsed.push({
      url,
      type,
      mimeType,
      fileName,
      size,
    })
  }

  return { valid: true, mediaItems: parsed }
}

async function saveMediaFiles(formData: FormData): Promise<ExperienceMediaItem[]> {
  const fileEntries = formData.getAll("media")
  const files = fileEntries.filter(
    (entry): entry is File => entry instanceof File && entry.size > 0
  )

  if (files.length === 0) return []

  if (files.length > MAX_MEDIA_FILES) {
    throw new BadRequestError(`Maximum ${MAX_MEDIA_FILES} files are allowed`)
  }

  const uploadDir = join(process.cwd(), "public", "uploads", "experiences")
  await mkdir(uploadDir, { recursive: true })

  const savedMedia: ExperienceMediaItem[] = []

  for (const file of files) {
    const isImage = IMAGE_MIME_TYPES.has(file.type)
    const isVideo = VIDEO_MIME_TYPES.has(file.type)

    if (!isImage && !isVideo) {
      throw new BadRequestError("Only JPG, PNG, WEBP, GIF, MP4, WEBM, and MOV files are supported")
    }

    if (isImage && file.size > MAX_IMAGE_SIZE_BYTES) {
      throw new BadRequestError("Each image must be 8MB or smaller")
    }

    if (isVideo && file.size > MAX_VIDEO_SIZE_BYTES) {
      throw new BadRequestError("Each video must be 50MB or smaller")
    }

    const fileExtension = getFileExtension(file)
    const storedFileName = `${Date.now()}-${randomUUID()}${fileExtension}`
    const filePath = join(uploadDir, storedFileName)
    const buffer = Buffer.from(await file.arrayBuffer())
    await writeFile(filePath, buffer)

    savedMedia.push({
      url: `/uploads/experiences/${storedFileName}`,
      type: isVideo ? "video" : "image",
      mimeType: file.type || (isVideo ? "video/mp4" : "image/jpeg"),
      fileName: file.name || storedFileName,
      size: file.size,
    })
  }

  return savedMedia
}

export async function GET(request: NextRequest) {
  try {
    const payload = getAuthPayload(request)
    await connectDB()

    const experiences = await Experience.find()
      .sort({ createdAt: -1 })
      .populate("userId", "firstName lastName")

    const response = experiences.map((experience) => {
      const user = experience.userId as unknown as ExperienceUser
      const likedByCurrentUser = experience.likes.some(
        (likeId) => likeId.toString() === payload.userId
      )

      return {
        id: experience._id.toString(),
        userId: user?._id?.toString() || "",
        userName: `${user?.firstName || ""} ${user?.lastName || ""}`.trim(),
        title: experience.title,
        description: experience.description,
        location: experience.location,
        distance: experience.distance,
        difficulty: experience.difficulty,
        media: (experience.media || []).map((item) => ({
          url: item.url,
          type: item.type,
          mimeType: item.mimeType,
          fileName: item.fileName,
          size: item.size,
        })),
        date: experience.createdAt.toISOString(),
        likes: experience.likes.length,
        comments: experience.commentsCount,
        likedByCurrentUser,
      }
    })

    return NextResponse.json({ experiences: response }, { status: 200 })
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json(
      { error: "Failed to load experiences" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const payload = getAuthPayload(request)
    await connectDB()

    const contentType = request.headers.get("content-type") || ""
    let title = ""
    let description = ""
    let location = ""
    let distance = 0
    let difficulty: "easy" | "moderate" | "challenging" = "moderate"
    let media: ExperienceMediaItem[] = []

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData()
      title = String(formData.get("title") || "").trim()
      description = String(formData.get("description") || "").trim()
      location = String(formData.get("location") || "").trim()
      distance = Number(formData.get("distance") || 0)
      difficulty = normalizeDifficulty(String(formData.get("difficulty") || "moderate"))
      media = await saveMediaFiles(formData)
    } else {
      const body = await request.json()
      title = String(body.title || "").trim()
      description = String(body.description || "").trim()
      location = String(body.location || "").trim()
      distance = Number(body.distance || 0)
      difficulty = normalizeDifficulty(String(body.difficulty || "moderate"))
      const mediaValidation = validateExternalMedia(body.media)
      if (!mediaValidation.valid) {
        return NextResponse.json(
          { error: mediaValidation.error || "Invalid media payload" },
          { status: 400 }
        )
      }
      media = mediaValidation.mediaItems
    }

    if (!title || !description || !location) {
      return NextResponse.json(
        { error: "Title, description, and location are required" },
        { status: 400 }
      )
    }

    const created = await Experience.create({
      userId: payload.userId,
      title,
      description,
      location,
      distance: Number.isFinite(distance) && distance > 0 ? distance : 0,
      difficulty,
      media,
    })

    const user = await User.findById(payload.userId).select("firstName lastName")
    const userName = `${user?.firstName || ""} ${user?.lastName || ""}`.trim()

    return NextResponse.json(
      {
        experience: {
          id: created._id.toString(),
          userId: payload.userId,
          userName,
          title: created.title,
          description: created.description,
          location: created.location,
          distance: created.distance,
          difficulty: created.difficulty,
          media: (created.media || []).map((item) => ({
            url: item.url,
            type: item.type,
            mimeType: item.mimeType,
            fileName: item.fileName,
            size: item.size,
          })),
          date: created.createdAt.toISOString(),
          likes: 0,
          comments: 0,
          likedByCurrentUser: false,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    if (error instanceof BadRequestError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    const message =
      error instanceof Error ? error.message : "Failed to create experience"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
