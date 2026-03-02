import { NextRequest, NextResponse } from "next/server"
import { Types } from "mongoose"

import { getAuthPayload } from "@/lib/api-auth"
import connectDB from "@/lib/mongodb"
import Experience from "@/models/Experience"

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = getAuthPayload(request)
    await connectDB()
    const { id } = await params

    const experience = await Experience.findById(id)
    if (!experience) {
      return NextResponse.json({ error: "Experience not found" }, { status: 404 })
    }

    const alreadyLiked = experience.likes.some(
      (likeId) => likeId.toString() === payload.userId
    )

    if (alreadyLiked) {
      experience.likes = experience.likes.filter(
        (likeId) => likeId.toString() !== payload.userId
      )
    } else {
      experience.likes.push(new Types.ObjectId(payload.userId))
    }

    await experience.save()

    return NextResponse.json(
      {
        likes: experience.likes.length,
        likedByCurrentUser: !alreadyLiked,
      },
      { status: 200 }
    )
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json({ error: "Failed to like post" }, { status: 500 })
  }
}
