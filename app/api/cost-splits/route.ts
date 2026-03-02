import { NextRequest, NextResponse } from "next/server"

import { getAuthPayload } from "@/lib/api-auth"
import connectDB from "@/lib/mongodb"
import CostSplit from "@/models/CostSplit"

type IncomingItem = {
  label?: string
  amount?: number
  paidBy?: string
}

export async function GET(request: NextRequest) {
  try {
    const payload = getAuthPayload(request)
    await connectDB()

    const splits = await CostSplit.find({ userId: payload.userId }).sort({
      createdAt: -1,
    })

    return NextResponse.json(
      {
        splits: splits.map((split) => ({
          id: split._id.toString(),
          tripName: split.tripName,
          participants: split.participants,
          items: split.items,
          totalAmount: split.totalAmount,
          perHeadAmount: split.perHeadAmount,
          notes: split.notes,
          createdAt: split.createdAt.toISOString(),
        })),
      },
      { status: 200 }
    )
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json(
      { error: "Failed to load cost splits" },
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
    const participantsInput = Array.isArray(body.participants)
      ? body.participants
      : []
    const participants = participantsInput
      .map((entry) => String(entry || "").trim())
      .filter(Boolean)
    const itemsInput = Array.isArray(body.items) ? (body.items as IncomingItem[]) : []
    const notes = String(body.notes || "").trim()

    if (!tripName) {
      return NextResponse.json({ error: "Trip name is required" }, { status: 400 })
    }

    if (participants.length < 2) {
      return NextResponse.json(
        { error: "At least 2 participants are required" },
        { status: 400 }
      )
    }

    const items = itemsInput
      .map((item) => ({
        label: String(item.label || "").trim(),
        amount: Number(item.amount || 0),
        paidBy: String(item.paidBy || "").trim(),
      }))
      .filter((item) => item.label && Number.isFinite(item.amount) && item.amount > 0)

    if (items.length === 0) {
      return NextResponse.json(
        { error: "At least one valid expense item is required" },
        { status: 400 }
      )
    }

    const totalAmount = items.reduce((sum, item) => sum + item.amount, 0)
    const perHeadAmount = totalAmount / participants.length

    const created = await CostSplit.create({
      userId: payload.userId,
      tripName,
      participants,
      items,
      totalAmount,
      perHeadAmount,
      notes,
    })

    return NextResponse.json(
      {
        split: {
          id: created._id.toString(),
          tripName: created.tripName,
          participants: created.participants,
          items: created.items,
          totalAmount: created.totalAmount,
          perHeadAmount: created.perHeadAmount,
          notes: created.notes,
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
      { error: "Failed to create cost split" },
      { status: 500 }
    )
  }
}
