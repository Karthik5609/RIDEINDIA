import mongoose, { Model, Schema, Types } from "mongoose"

export type VaultCategory =
  | "service"
  | "insurance"
  | "puc"
  | "license"
  | "registration"
  | "other"

export interface VaultEntryDocument {
  _id: Types.ObjectId
  userId: Types.ObjectId
  bikeId?: Types.ObjectId
  category: VaultCategory
  title: string
  provider: string
  documentNumber: string
  imageData: string
  issueDate?: Date
  expiryDate?: Date
  notes: string
  status: "active" | "expired"
  createdAt: Date
  updatedAt: Date
}

const vaultEntrySchema = new Schema<VaultEntryDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    bikeId: {
      type: Schema.Types.ObjectId,
      ref: "Bike",
      required: false,
    },
    category: {
      type: String,
      enum: ["service", "insurance", "puc", "license", "registration", "other"],
      default: "other",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    provider: {
      type: String,
      default: "",
      trim: true,
    },
    documentNumber: {
      type: String,
      default: "",
      trim: true,
    },
    imageData: {
      type: String,
      default: "",
      trim: true,
      maxlength: 4_000_000,
    },
    issueDate: {
      type: Date,
      required: false,
    },
    expiryDate: {
      type: Date,
      required: false,
      index: true,
    },
    notes: {
      type: String,
      default: "",
      trim: true,
    },
    status: {
      type: String,
      enum: ["active", "expired"],
      default: "active",
      index: true,
    },
  },
  { timestamps: true }
)

const VaultEntry =
  (mongoose.models.VaultEntry as Model<VaultEntryDocument>) ||
  mongoose.model<VaultEntryDocument>("VaultEntry", vaultEntrySchema)

export default VaultEntry
