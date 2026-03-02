import mongoose, { Model, Schema, Types } from "mongoose"

export interface ExperienceMediaItem {
  url: string
  type: "image" | "video"
  mimeType: string
  fileName: string
  size: number
}

export interface ExperienceDocument {
  _id: Types.ObjectId
  userId: Types.ObjectId
  title: string
  description: string
  location: string
  distance: number
  difficulty: "easy" | "moderate" | "challenging"
  media: ExperienceMediaItem[]
  likes: Types.ObjectId[]
  commentsCount: number
  createdAt: Date
  updatedAt: Date
}

const experienceSchema = new Schema<ExperienceDocument>(
  {
    userId: {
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
    location: {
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
    media: {
      type: [
        {
          url: {
            type: String,
            required: true,
            trim: true,
          },
          type: {
            type: String,
            enum: ["image", "video"],
            required: true,
          },
          mimeType: {
            type: String,
            required: true,
            trim: true,
          },
          fileName: {
            type: String,
            required: true,
            trim: true,
          },
          size: {
            type: Number,
            required: true,
            min: 0,
          },
        },
      ],
      default: [],
    },
    likes: {
      type: [Schema.Types.ObjectId],
      ref: "User",
      default: [],
    },
    commentsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
)

const Experience =
  (mongoose.models.Experience as Model<ExperienceDocument>) ||
  mongoose.model<ExperienceDocument>("Experience", experienceSchema)

export default Experience
