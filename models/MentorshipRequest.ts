import mongoose, { Model, Schema, Types } from "mongoose"

export interface MentorshipRequestDocument {
  _id: Types.ObjectId
  mentorId: Types.ObjectId
  menteeId: Types.ObjectId
  status: "pending" | "accepted" | "rejected"
  message: string
  createdAt: Date
  updatedAt: Date
}

const mentorshipRequestSchema = new Schema<MentorshipRequestDocument>(
  {
    mentorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    menteeId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending",
    },
    message: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { timestamps: true }
)

const MentorshipRequest =
  (mongoose.models.MentorshipRequest as Model<MentorshipRequestDocument>) ||
  mongoose.model<MentorshipRequestDocument>(
    "MentorshipRequest",
    mentorshipRequestSchema
  )

export default MentorshipRequest
