# 🏍️ RideIndia - Indian Moto Riders Community Platform

A modern web platform for Indian motorcycle riders to socially interact, share experiences, organize trips, and mentor each other.

![Next.js](https://img.shields.io/badge/Next.js-16.0.10-black?logo=next.js)
![React](https://img.shields.io/badge/React-19.2.0-blue?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)
![Tailwind](https://img.shields.io/badge/Tailwind-4.1.9-38B2AC?logo=tailwind-css)
![MongoDB](https://img.shields.io/badge/MongoDB-Latest-green?logo=mongodb)

## ✨ Features

### 🔐 Authentication
- **User Registration** - Sign up with email, phone (Indian format), and secure password
- **User Login** - Secure JWT-based authentication
- **Remember Me** - Optional 30-day session persistence

### 👤 User Profile
- Experience levels: Beginner → Intermediate → Advanced → Expert
- Bio, riding years, and city information

### 🏍️ Bike Management
- Add unlimited motorcycles with full details
- Track KMs, condition, registration
- Edit and delete bikes

### 🎟️ Experience Sharing
- Share riding experiences with the community
- Like and comment on others' experiences
- Filter by difficulty level

### 🛣️ Trip Planning
- Organize group rides and trips
- Join other riders' trips
- Filter by status and difficulty

### 👨‍🎓 Mentoring System
- Find experienced mentors
- Request mentoring
- Become a mentor for intermediate+ riders

### 📱 Responsive Design
- Mobile-first approach
- Works on all devices
- Dark/light mode support

## 🚀 Tech Stack

- **Next.js 16** - React framework with App Router
- **TypeScript** - Type-safe code
- **Tailwind CSS 4** - Styling with CSS variables
- **shadcn/ui** - Premium UI components
- **MongoDB** - Cloud database
- **Mongoose** - Database ORM
- **JWT** - Secure authentication
- **React Hook Form** - Form management
- **Zod** - Data validation

## 📁 Project Structure

```
app/
├── api/auth/              # Authentication endpoints
├── auth/                  # Login/signup pages
├── dashboard/             # Main dashboard
├── profile/               # User profile
├── bikes/                 # Bike management
├── feed/                  # Experience feed
├── trips/                 # Trip planning
└── mentoring/             # Mentoring system

components/
├── auth/                  # Auth components
└── ui/                    # UI components

contexts/
└── AuthContext.tsx        # Global auth state

models/
├── User.ts
├── Bike.ts
├── Experience.ts
├── Trip.ts
└── Mentorship.ts
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB Atlas account (free tier)

### Setup Instructions

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Configure Database**
   - Create MongoDB Atlas cluster
   - Update `.env.local` with connection string
   - See [SETUP_GUIDE.md](./SETUP_GUIDE.md) for detailed steps

3. **Run Development Server**
   ```bash
   npm run dev
   ```

4. **Open in Browser**
   ```
   http://localhost:3000
   ```

5. **Sign Up & Explore**
   - Create account with email and phone
   - Complete your profile
   - Add bikes, share experiences, organize trips!

## 📖 Documentation

- [SETUP_GUIDE.md](./SETUP_GUIDE.md) - Detailed MongoDB Atlas setup
- [Architecture & API](./DOCS/API.md) - API endpoints and architecture

## 🔑 Key Features

✅ Secure JWT authentication
✅ Responsive mobile-first design
✅ Dark/light mode support
✅ Form validation with Zod
✅ Indian phone number formatting
✅ Experience level system
✅ Trip matching and joining
✅ Mentoring system
✅ Community feed
✅ Bike management

## 🌐 Deployment

Deploy to Vercel in one click:

1. Push code to GitHub
2. Import to Vercel
3. Add environment variables
4. Deploy!

## 📞 Support

See [SETUP_GUIDE.md](./SETUP_GUIDE.md) for setup help.

## 📄 License

MIT License

Happy riding! 🏍️💨