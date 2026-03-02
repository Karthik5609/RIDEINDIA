import mongoose, { Model, Schema, Types } from "mongoose"

export type HazardType =
  | "pothole"
  | "gravel"
  | "waterlogging"
  | "accident"
  | "oil_spill"
  | "police_check"
  | "road_block"
  | "construction"
  | "animal_crossing"

export type HazardSeverity = "low" | "medium" | "high"
export type HazardStatus = "active" | "resolved"

export interface HazardDocument {
  _id: Types.ObjectId
  reporterId: Types.ObjectId
  type: HazardType
  severity: HazardSeverity
  description: string
  address: string
  location: {
    type: "Point"
    coordinates: [number, number]
  }
  status: HazardStatus
  confirmations: Types.ObjectId[]
  rejections: Types.ObjectId[]
  expiresAt: Date
  createdAt: Date
  updatedAt: Date
}

const hazardSchema = new Schema<HazardDocument>(
  {
    reporterId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        "pothole",
        "gravel",
        "waterlogging",
        "accident",
        "oil_spill",
        "police_check",
        "road_block",
        "construction",
        "animal_crossing",
      ],
      required: true,
    },
    severity: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
      required: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    address: {
      type: String,
      trim: true,
      default: "",
    },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
        required: true,
      },
      coordinates: {
        type: [Number],
        required: true,
        validate: {
          validator: (value: number[]) => value.length === 2,
          message: "Coordinates must include [longitude, latitude]",
        },
      },
    },
    status: {
      type: String,
      enum: ["active", "resolved"],
      default: "active",
      required: true,
      index: true,
    },
    confirmations: {
      type: [Schema.Types.ObjectId],
      ref: "User",
      default: [],
    },
    rejections: {
      type: [Schema.Types.ObjectId],
      ref: "User",
      default: [],
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
  },
  { timestamps: true }
)

hazardSchema.index({ location: "2dsphere" })
hazardSchema.index({ expiresAt: 1 })

const Hazard =
  (mongoose.models.Hazard as Model<HazardDocument>) ||
  mongoose.model<HazardDocument>("Hazard", hazardSchema)

export default Hazard
