import mongoose, { Model, Schema, Types } from "mongoose"

export interface BikeDocument {
  _id: Types.ObjectId
  userId: Types.ObjectId
  brand: string
  model: string
  cc: number
  year: number
  color: string
  registration: string
  kmsDone: number
  condition: "excellent" | "good" | "fair"
  createdAt: Date
  updatedAt: Date
}

const bikeSchema = new Schema<BikeDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    brand: {
      type: String,
      required: true,
      trim: true,
    },
    model: {
      type: String,
      required: true,
      trim: true,
    },
    cc: {
      type: Number,
      required: true,
      min: 1,
    },
    year: {
      type: Number,
      required: true,
      min: 1900,
    },
    color: {
      type: String,
      default: "",
      trim: true,
    },
    registration: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    kmsDone: {
      type: Number,
      default: 0,
      min: 0,
    },
    condition: {
      type: String,
      enum: ["excellent", "good", "fair"],
      default: "good",
    },
  },
  {
    timestamps: true,
  }
)

const Bike =
  (mongoose.models.Bike as Model<BikeDocument>) ||
  mongoose.model<BikeDocument>("Bike", bikeSchema)

export default Bike
