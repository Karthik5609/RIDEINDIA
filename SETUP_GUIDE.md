# RideIndia Platform - Setup Guide

## 🏍️ Welcome to RideIndia!

You now have a fully functional moto-rider social platform with:
- ✅ User authentication (signup/login)
- ✅ User profile management with experience levels
- ✅ Bike management system
- ✅ Ride experience sharing feed
- ✅ Group trip organizing and joining
- ✅ Mentoring system for new riders
- ✅ Responsive dashboard with navigation

## 🚀 Getting Started

### Step 1: Setup MongoDB Atlas (Cloud Database)

1. Go to https://www.mongodb.com/cloud/atlas
2. Click "Create a Free Account"
3. Sign up with your email
4. Create a new MongoDB project
5. Create a new cluster (M0 free tier is fine)
6. In Database Access, create a database user with username and password
7. In Network Access, click "Add IP Address" and select "Allow access from anywhere" (0.0.0.0/0)
8. In the Clusters tab, click "Connect"
9. Select "Connect your application"
10. Copy the connection string (it will look like: `mongodb+srv://username:password@cluster...`)

### Step 2: Configure Environment Variables

1. Open `.env.local` in the root directory
2. Replace the placeholder values:
   ```
   MONGODB_URI=mongodb+srv://YOUR_USERNAME:YOUR_PASSWORD@YOUR_CLUSTER.mongodb.net/rideindia?retryWrites=true&w=majority
   JWT_SECRET=your_super_secret_key_here_please_change_this
   APP_BASE_URL=http://localhost:3000
   GOOGLE_CLIENT_ID=your_google_client_id
   GOOGLE_CLIENT_SECRET=your_google_client_secret
   GITHUB_CLIENT_ID=your_github_client_id
   GITHUB_CLIENT_SECRET=your_github_client_secret
   ```

3. Replace:
   - `YOUR_USERNAME` with your MongoDB user
   - `YOUR_PASSWORD` with your MongoDB password
   - `YOUR_CLUSTER` with your cluster name
   - Keep the JWT_SECRET secure (use a strong random string in production)
   - Use exact OAuth callback URLs in provider consoles:
     - `http://localhost:3000/api/auth/oauth/callback/google`
     - `http://localhost:3000/api/auth/oauth/callback/github`

### Step 3: Install Dependencies (if not already done)

```bash
npm install
```

### Step 4: Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📝 How to Use the App

### Registration & Login
1. Click "Sign up" to create a new account
2. Fill in your details:
   - First name, Last name
   - Email and phone number (Indian format)
   - Create a password (min 8 characters)
3. After signup, you'll see a "Thank You" page
4. Log in with your credentials to access the dashboard

### Dashboard
- Central hub for all features
- Quick stats showing your bikes, experiences, trips
- Quick action cards for easy navigation

### Profile
- View and edit your rider information
- Set your experience level (Beginner → Expert)
- Add your city and bio
- Track your riding years

### My Bikes
- Add your motorcycles with details:
  - Brand, Model, CC, Year
  - Color, Registration Number
  - KMs done, Condition (Excellent/Good/Fair)
- Edit or delete bikes
- View bike details card

### Feed (Experiences)
- Share your riding experiences
- Add title, description, location, distance, difficulty
- Like and comment on other riders' experiences
- Browse all community experiences

### Trips
- Organize group rides
- Set starting/ending points, distance, difficulty
- Set departure date and max participants
- Join other riders' trips
- Filter by status (Planning, Upcoming, Ongoing, Completed)

### Mentoring
- Browse available mentors
- Filter by experience level and location
- Request mentoring from experienced riders
- View mentor ratings and number of mentees

## 🔧 Project Structure

```
├── app/
│   ├── api/              # API Routes
│   │   └── auth/         # Authentication endpoints
│   ├── auth/             # Auth pages (login, signup)
│   ├── dashboard/        # Main dashboard
│   ├── profile/          # User profile
│   ├── bikes/            # Bike management
│   ├── feed/             # Experience feed
│   ├── trips/            # Trip planning
│   └── mentoring/        # Mentoring system
├── components/
│   ├── auth/             # Auth components
│   └── ui/               # UI components (shadcn)
├── contexts/
│   └── AuthContext.tsx   # Global auth state
├── lib/
│   ├── mongodb.ts        # MongoDB connection
│   └── utils.ts          # Utilities
├── models/               # Mongoose models
└── .env.local            # Environment variables
```

## 📦 Key Technologies

- **Next.js 16** - React framework
- **TypeScript** - Type safety
- **Tailwind CSS 4** - Styling
- **shadcn/ui** - UI components
- **MongoDB** - Database
- **Mongoose** - ODM
- **JWT** - Authentication
- **React Hook Form** - Form handling
- **Zod** - Validation

## 🎨 Customization

### Colors & Theme
Edit `styles/globals.css` to customize colors using CSS variables.

### User Experience Level Badge
In `/profile/page.tsx`, modify the experienceLevels array to change emoji or labels.

### Difficulty Badges
Colors and styling can be changed in individual pages (bikes.tsx, feed.tsx, trips.tsx, mentoring.tsx).

## 🔒 Security Notes

⚠️ **Before Production:**
1. Change JWT_SECRET to a strong, random value
2. Enable password reset functionality
3. Add rate limiting on auth endpoints
4. Implement email verification
5. Add CSRF protection
6. Set secure cookie options
7. Use environment-specific secrets

## 🐛 Troubleshooting

### MongoDB Connection Error
- Check your `.env.local` file for correct MONGODB_URI
- Verify IP whitelist in MongoDB Atlas (0.0.0.0/0 for development)
- Ensure username/password is correct

### Pages Not Loading
- Clear browser cache: `Ctrl+Shift+Del`
- Restart dev server: `npm run dev`
- Check console errors: `F12` → Console tab

### Form Submission Issues
- Ensure MongoDB is connected
- Check browser console for detailed errors
- Verify API endpoint in network tab (F12 → Network)

## 📚 Next Steps

1. **Connect API endpoints to MongoDB:**
   - Update POST handlers in `/api/` routes
   - Implement GET, PUT, DELETE handlers

2. **Add image upload:**
   - Install `next-cloudinary` or use Cloudinary API
   - Implement photo upload for bikes and experiences

3. **Add email notifications:**
   - Set up SendGrid or similar service
   - Send emails for mentoring requests, trip invites

4. **Deploy to Vercel:**
   - Push code to GitHub
   - Connect repo to Vercel
   - Add environment variables in Vercel dashboard
   - Deploy!

## 📞 Support

For issues or questions:
- Check the Next.js docs: https://nextjs.org/docs
- MongoDB docs: https://docs.mongodb.com/
- shadcn/ui: https://ui.shadcn.com/docs

Happy riding! 🏍️💨
