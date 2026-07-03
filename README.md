# Loopy 🔄

A social media platform for 7-second looped videos, inspired by Vine and Instagram.

## Features

- **7-Second Video Limit**: All videos are capped at 7 seconds for quick, engaging content
- **Auto-Looping**: Videos automatically loop for continuous viewing
- **User Authentication**: Sign up and login with secure JWT authentication
- **Feed**: Browse recent and trending videos
- **Profile Pages**: View user profiles and their uploaded loops
- **Like System**: Like and unlike videos
- **Modern UI**: Beautiful dark theme with gradient accents
- **Responsive Design**: Works on desktop and mobile devices

## Tech Stack

### Backend
- Node.js with Express
- SQLite database
- JWT authentication
- Multer for file uploads
- FFmpeg for video duration validation

### Frontend
- React 18
- Vite
- TailwindCSS
- React Router
- Lucide Icons
- Axios

## Prerequisites

- Node.js (v18 or higher)
- FFmpeg (for video duration validation)
  - Windows: Download from https://ffmpeg.org/download.html
  - Mac: `brew install ffmpeg`
  - Linux: `sudo apt install ffmpeg`

## Installation

1. **Clone the repository** (or navigate to the project folder)

2. **Install backend dependencies**:
   ```bash
   npm install
   ```

3. **Install frontend dependencies**:
   ```bash
   cd client
   npm install
   cd ..
   ```

4. **Set up environment variables**:
   - Copy `.env` file (already created)
   - Change `JWT_SECRET` to a secure random string in production

5. **Create uploads directory**:
   ```bash
   mkdir server/uploads
   ```

## Running the Application

### Option 1: Run both servers separately

**Terminal 1 - Backend**:
```bash
npm run dev
```

**Terminal 2 - Frontend**:
```bash
cd client
npm run dev
```

### Option 2: Run both simultaneously (requires concurrently)
```bash
npm run dev-all
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### Videos
- `POST /api/videos/upload` - Upload a video (authenticated)
- `GET /api/videos/:id` - Get single video
- `POST /api/videos/:id/like` - Like/unlike video (authenticated)
- `DELETE /api/videos/:id` - Delete video (authenticated)

### Users
- `GET /api/users/:id` - Get user profile
- `PUT /api/users/profile` - Update profile (authenticated)
- `GET /api/users/me/current` - Get current user (authenticated)

### Feed
- `GET /api/feed` - Get recent videos
- `GET /api/feed/trending` - Get trending videos

## Usage

1. **Sign up**: Create an account with username, email, and password
2. **Upload**: Click "Upload" and select a video (max 7 seconds, 50MB)
3. **Browse**: Scroll through the feed to discover loops
4. **Interact**: Like videos and view user profiles
5. **Loop**: Click on any video to play/pause - they auto-loop!

## Video Requirements

- **Duration**: Maximum 7 seconds
- **File size**: Maximum 50MB
- **Formats**: MP4, MOV, AVI, WebM

## Project Structure

```
loopy/
├── server/
│   ├── index.js          # Main server file
│   ├── database.js       # SQLite database setup
│   ├── middleware/       # Auth middleware
│   ├── routes/           # API routes
│   └── uploads/          # Uploaded video storage
├── client/
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── pages/        # Page components
│   │   ├── context/      # Auth context
│   │   └── main.jsx      # React entry point
│   └── package.json
├── package.json
└── README.md
```

## Development Notes

- The database (SQLite) is automatically created on first run
- Uploaded videos are stored in `server/uploads/`
- JWT tokens are stored in localStorage (for demo purposes)
- FFmpeg must be installed and in your PATH for video duration validation

## Future Enhancements

- Comments system
- Follow/unfollow users
- Video editing tools
- Hashtags and search
- Notifications
- Video sharing
- Analytics dashboard

## License

MIT

---

Made with ❤️ for short-form video lovers
