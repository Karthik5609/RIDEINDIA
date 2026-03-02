import mongoose, { Model, Schema, Types } from "mongoose"

export interface TripDocument {
  _id: Types.ObjectId
  organizerId: Types.ObjectId
  title: string
  description: string
  startPoint: string
  endPoint: string
  distance: number
  difficulty: "easy" | "moderate" | "challenging"
  departureDate: Date
  duration: number
  maxParticipants: number
  participants: Types.ObjectId[]
  status: "planning" | "upcoming" | "ongoing" | "completed"
  createdAt: Date
  updatedAt: Date
}

const tripSchema = new Schema<TripDocument>(
  {
    organizerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    startPoint: {
      type: String,
      required: true,
      trim: true,
    },
    endPoint: {
      type: String,
      required: true,
      trim: true,
    },
    distance: {
      type: Number,
      default: 0,
      min: 0,
    },
    difficulty: {
      type: String,
      enum: ["easy", "moderate", "challenging"],
      default: "moderate",
    },
    departureDate: {
      type: Date,
      required: true,
    },
    duration: {
      type: Number,
      default: 1,
      min: 1,
    },
    maxParticipants: {
      type: Number,
      required: true,
      min: 1,
    },
    participants: {
      type: [Schema.Types.ObjectId],
      ref: "User",
      default: [],
    },
    status: {
      type: String,
      enum: ["planning", "upcoming", "ongoing", "completed"],
      default: "planning",
    },
  },
  { timestamps: true }
)

const Trip =
  (mongoose.models.Trip as Model<TripDocument>) ||
  mongoose.model<TripDocument>("Trip", tripSchema)

export default Trip
