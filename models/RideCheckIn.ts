import mongoose, { Model, Schema, Types } from "mongoose"

export interface RideCheckInDocument {
  _id: Types.ObjectId
  userId: Types.ObjectId
  tripName: string
  destination: string
  notes: string
  emergencyContactName: string
  emergencyContactPhone: string
  latitude?: number
  longitude?: number
  status: "active" | "safe"
  startedAt: Date
  checkedOutAt?: Date
  createdAt: Date
  updatedAt: Date
}

const rideCheckInSchema = new Schema<RideCheckInDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    tripName: {
      type: String,
      required: true,
      trim: true,
    },
    destination: {
      type: String,
      default: "",
      trim: true,
    },
    notes: {
      type: String,
      default: "",
      trim: true,
    },
    emergencyContactName: {
      type: String,
      default: "",
      trim: true,
    },
    emergencyContactPhone: {
      type: String,
      default: "",
      trim: true,
    },
    latitude: {
      type: Number,
      required: false,
    },
    longitude: {
      type: Number,
      required: false,
    },
    status: {
      type: String,
      enum: ["active", "safe"],
      default: "active",
      index: true,
    },
    startedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    checkedOutAt: {
      type: Date,
      required: false,
    },
  },
  { timestamps: true }
)

const RideCheckIn =
  (mongoose.models.RideCheckIn as Model<RideCheckInDocument>) ||
  mongoose.model<RideCheckInDocument>("RideCheckIn", rideCheckInSchema)

export default RideCheckIn
