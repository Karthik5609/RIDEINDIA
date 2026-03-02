import mongoose, { Model, Schema, Types } from "mongoose"

export interface CostSplitItem {
  label: string
  amount: number
  paidBy: string
}

export interface CostSplitDocument {
  _id: Types.ObjectId
  userId: Types.ObjectId
  tripName: string
  participants: string[]
  items: CostSplitItem[]
  totalAmount: number
  perHeadAmount: number
  notes: string
  createdAt: Date
  updatedAt: Date
}

const costSplitSchema = new Schema<CostSplitDocument>(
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
    participants: {
      type: [String],
      default: [],
    },
    items: {
      type: [
        {
          label: { type: String, required: true, trim: true },
          amount: { type: Number, required: true, min: 0 },
          paidBy: { type: String, default: "", trim: true },
        },
      ],
      default: [],
    },
    totalAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    perHeadAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    notes: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { timestamps: true }
)

const CostSplit =
  (mongoose.models.CostSplit as Model<CostSplitDocument>) ||
  mongoose.model<CostSplitDocument>("CostSplit", costSplitSchema)

export default CostSplit
