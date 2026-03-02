import mongoose from "mongoose"

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    firstName: {
      type: String,
      required: true,
    },
    lastName: {
      type: String,
      required: true,
    },
    phone: {
      type: String,
      required: true,
    },
    experience: {
      type: String,
      enum: ["beginner", "intermediate", "advanced", "expert"],
      default: "beginner",
    },
    bio: {
      type: String,
      default: "",
    },
    profileImage: {
      type: String,
      default: null,
    },
    ridingYears: {
      type: Number,
      default: 0,
    },
    favoriteRoutes: {
      type: [String],
      default: [],
    },
    city: {
      type: String,
      default: "",
    },
    isMentor: {
      type: Boolean,
      default: false,
    },
    menteeCount: {
      type: Number,
      default: 0,
    },
    mentorRating: {
      type: Number,
      default: 4.8,
      min: 0,
      max: 5,
    },
    preferredLanguage: {
      type: String,
      enum: ["en", "hi", "ta", "te", "kn"],
      default: "en",
    },
    womenSafetyMode: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
)

export default mongoose.models.User || mongoose.model("User", userSchema)
