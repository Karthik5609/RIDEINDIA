/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("fs")
const path = require("path")
const mongoose = require("mongoose")
const bcrypt = require("bcryptjs")

function loadEnv() {
  const envPath = path.join(process.cwd(), ".env.local")
  const raw = fs.readFileSync(envPath, "utf8")

  for (const line of raw.split(/\r?\n/)) {
    if (!line || line.trim().startsWith("#")) continue
    const idx = line.indexOf("=")
    if (idx === -1) continue
    const key = line.slice(0, idx).trim()
    const value = line.slice(idx + 1).trim()
    process.env[key] = value
  }
}

loadEnv()

const userSchema = new mongoose.Schema(
  {
    email: String,
    password: String,
    firstName: String,
    lastName: String,
    phone: String,
    experience: String,
    bio: String,
    ridingYears: Number,
    city: String,
    isMentor: Boolean,
    menteeCount: Number,
    mentorRating: Number,
  },
  { timestamps: true }
)

const experienceSchema = new mongoose.Schema(
  {
    userId: mongoose.Schema.Types.ObjectId,
    title: String,
    description: String,
    location: String,
    distance: Number,
    difficulty: String,
    likes: [mongoose.Schema.Types.ObjectId],
    commentsCount: Number,
  },
  { timestamps: true }
)

const tripSchema = new mongoose.Schema(
  {
    organizerId: mongoose.Schema.Types.ObjectId,
    title: String,
    description: String,
    startPoint: String,
    endPoint: String,
    distance: Number,
    difficulty: String,
    departureDate: Date,
    duration: Number,
    maxParticipants: Number,
    participants: [mongoose.Schema.Types.ObjectId],
    status: String,
  },
  { timestamps: true }
)

const mentorshipRequestSchema = new mongoose.Schema(
  {
    mentorId: mongoose.Schema.Types.ObjectId,
    menteeId: mongoose.Schema.Types.ObjectId,
    status: String,
    message: String,
  },
  { timestamps: true }
)

const User =
  mongoose.models.SeedUser || mongoose.model("SeedUser", userSchema, "users")
const Experience =
  mongoose.models.SeedExperience ||
  mongoose.model("SeedExperience", experienceSchema, "experiences")
const Trip =
  mongoose.models.SeedTrip || mongoose.model("SeedTrip", tripSchema, "trips")
const MentorshipRequest =
  mongoose.models.SeedMentorshipRequest ||
  mongoose.model(
    "SeedMentorshipRequest",
    mentorshipRequestSchema,
    "mentorshiprequests"
  )

async function main() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing in .env.local")
  }

  await mongoose.connect(process.env.MONGODB_URI)

  const legacyMentorEmails = [
    "arjun.mehta@rideindia.demo",
    "priya.singh@rideindia.demo",
    "vivek.nair@rideindia.demo",
  ]
  const legacyExperienceTitles = [
    "Sunrise Ride to Lonavala Ghats",
    "Konkan Coastal Weekend Run",
    "Mysore Breakfast Sprint",
  ]
  const legacyTripTitles = [
    "Weekend Nilgiri Twisties",
    "Mumbai Night Ride Discipline Session",
    "Pune to Mahabaleshwar Monsoon Prep Ride",
  ]

  const legacyUsers = await User.find({
    email: { $in: legacyMentorEmails },
  }).select("_id")
  const legacyUserIds = legacyUsers.map((user) => user._id)

  if (legacyUserIds.length > 0) {
    await MentorshipRequest.deleteMany({
      $or: [{ mentorId: { $in: legacyUserIds } }, { menteeId: { $in: legacyUserIds } }],
    })
  }
  await User.deleteMany({ email: { $in: legacyMentorEmails } })
  await Experience.deleteMany({ title: { $in: legacyExperienceTitles } })
  await Trip.deleteMany({ title: { $in: legacyTripTitles } })

  const sampleMentors = [
    {
      email: "tony.stark@rideindia.demo",
      firstName: "Tony",
      lastName: "Stark",
      phone: "9876543210",
      experience: "expert",
      bio: "Precision-focused rider inspired by cinematic action discipline and safety-first touring.",
      ridingYears: 13,
      city: "Chennai",
      isMentor: true,
      menteeCount: 7,
      mentorRating: 4.9,
    },
    {
      email: "arya.stark@rideindia.demo",
      firstName: "Arya",
      lastName: "Stark",
      phone: "9822001122",
      experience: "advanced",
      bio: "Urban and highway mentor focused on confidence, control, and smart overtaking.",
      ridingYears: 9,
      city: "Coimbatore",
      isMentor: true,
      menteeCount: 5,
      mentorRating: 4.8,
    },
    {
      email: "vijay.sethupathi@rideindia.demo",
      firstName: "Vijay",
      lastName: "Sethupathi",
      phone: "9890012345",
      experience: "expert",
      bio: "Long-distance and hill-route mentor helping riders with machine care and rain-ready setup.",
      ridingYears: 12,
      city: "Madurai",
      isMentor: true,
      menteeCount: 8,
      mentorRating: 4.9,
    },
  ]

  const hashedPassword = await bcrypt.hash("RideIndia@123", 10)
  const mentorIds = new Map()

  for (const mentor of sampleMentors) {
    const user = await User.findOneAndUpdate(
      { email: mentor.email },
      {
        $setOnInsert: {
          password: hashedPassword,
        },
        $set: mentor,
      },
      { upsert: true, returnDocument: "after" }
    )
    mentorIds.set(mentor.email, user._id)
  }

  const regularUser = await User.findOne({
    email: { $nin: sampleMentors.map((m) => m.email) },
  })

  const fallbackOwnerId = regularUser
    ? regularUser._id
    : mentorIds.get(sampleMentors[0].email)

  const sampleExperiences = [
    {
      title: "ECR Sunrise Run",
      description:
        "Started before dawn, smooth pace, and ocean breeze across the East Coast Road stretch.",
      location: "Chennai - Mahabalipuram",
      distance: 118,
      difficulty: "moderate",
      userId: mentorIds.get("tony.stark@rideindia.demo"),
      likes: [fallbackOwnerId],
      commentsCount: 3,
    },
    {
      title: "Coimbatore to Ooty Curves",
      description:
        "A crisp hill run with tight bends, clean visibility windows, and calm group spacing.",
      location: "Coimbatore - Ooty",
      distance: 190,
      difficulty: "challenging",
      userId: mentorIds.get("arya.stark@rideindia.demo"),
      likes: [fallbackOwnerId],
      commentsCount: 5,
    },
    {
      title: "Madurai Dawn Loop",
      description:
        "Early ride discipline session with hydration stops, smooth throttle control, and safe corner entry.",
      location: "Madurai - Dindigul",
      distance: 145,
      difficulty: "easy",
      userId: mentorIds.get("vijay.sethupathi@rideindia.demo"),
      likes: [],
      commentsCount: 1,
    },
  ]

  for (const exp of sampleExperiences) {
    const exists = await Experience.findOne({ title: exp.title })
    if (!exists) {
      await Experience.create(exp)
    }
  }

  const now = new Date()
  const inDays = (days) => new Date(now.getTime() + days * 24 * 60 * 60 * 1000)

  const sampleTrips = [
    {
      title: "Mission Dawn Control Ride",
      description:
        "Group ride focused on lane strategy, communication signals, and controlled pace.",
      startPoint: "Chennai",
      endPoint: "Yelagiri",
      distance: 235,
      difficulty: "moderate",
      departureDate: inDays(7),
      duration: 2,
      maxParticipants: 12,
      organizerId: mentorIds.get("tony.stark@rideindia.demo"),
      participants: [mentorIds.get("tony.stark@rideindia.demo"), fallbackOwnerId],
      status: "upcoming",
    },
    {
      title: "Shadow Lane Night Session",
      description:
        "Night city ride with focus on visibility triangles, braking gaps, and formation discipline.",
      startPoint: "Coimbatore",
      endPoint: "Erode",
      distance: 98,
      difficulty: "easy",
      departureDate: inDays(3),
      duration: 1,
      maxParticipants: 10,
      organizerId: mentorIds.get("arya.stark@rideindia.demo"),
      participants: [mentorIds.get("arya.stark@rideindia.demo")],
      status: "planning",
    },
    {
      title: "Master Rain-Line Prep Ride",
      description:
        "Practice ride for wet-weather cornering, braking, and visor safety before monsoon season.",
      startPoint: "Madurai",
      endPoint: "Kodaikanal",
      distance: 210,
      difficulty: "challenging",
      departureDate: inDays(12),
      duration: 2,
      maxParticipants: 8,
      organizerId: mentorIds.get("vijay.sethupathi@rideindia.demo"),
      participants: [mentorIds.get("vijay.sethupathi@rideindia.demo")],
      status: "upcoming",
    },
  ]

  for (const trip of sampleTrips) {
    const exists = await Trip.findOne({ title: trip.title })
    if (!exists) {
      await Trip.create(trip)
    }
  }

  if (regularUser) {
    const mentorId = mentorIds.get("tony.stark@rideindia.demo")
    const existingRequest = await MentorshipRequest.findOne({
      mentorId,
      menteeId: regularUser._id,
      status: { $in: ["pending", "accepted"] },
    })

    if (!existingRequest) {
      await MentorshipRequest.create({
        mentorId,
        menteeId: regularUser._id,
        status: "pending",
        message: "Need help improving highway group riding skills.",
      })
    }
  }

  const [users, experiences, trips, mentorshipRequests] = await Promise.all([
    User.countDocuments(),
    Experience.countDocuments(),
    Trip.countDocuments(),
    MentorshipRequest.countDocuments(),
  ])

  console.log(
    JSON.stringify(
      { users, experiences, trips, mentorshipRequests, seeded: true },
      null,
      2
    )
  )

  await mongoose.disconnect()
}

main().catch(async (error) => {
  console.error("Seed failed:", error.message)
  try {
    await mongoose.disconnect()
  } catch {}
  process.exit(1)
})
