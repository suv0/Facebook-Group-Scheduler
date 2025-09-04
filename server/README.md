# Facebook Group Scheduler

A comprehensive Node.js backend API for managing Facebook group posts with intelligent scheduling and rate limiting.

## Setup Instructions

### 1. Facebook App Configuration

1. Go to [Facebook Developers](https://developers.facebook.com/)
2. Create a new app
3. Add **Facebook Login** product
4. Add **Groups API** permissions
5. Set up App Secret and configure permissions

### 2. Environment Variables

Copy `.env.example` to `.env` and update:

```bash
cp .env.example .env
```

Required environment variables:
```
FACEBOOK_APP_ID=your_facebook_app_id
FACEBOOK_APP_SECRET=your_facebook_app_secret
JWT_SECRET=your_jwt_secret_key
NODE_ENV=development
DATABASE_URL=./database.sqlite
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Start Development Server

```bash
npm run dev
```

## Available Scripts

- `npm start` - Runs the server in production mode
- `npm run dev` - Runs the server with nodemon for development
- `npm test` - Launches the test runner

## API Endpoints

### Authentication
- `POST /api/auth/facebook` - Facebook OAuth login
- `POST /api/auth/logout` - User logout

### Groups
- `GET /api/groups` - Get user's Facebook groups
- `POST /api/groups/sync` - Sync groups from Facebook
- `PUT /api/groups/:id/category` - Update group category

### Content
- `GET /api/content` - Get user's content library
- `POST /api/content` - Upload new content
- `PUT /api/content/:id` - Update content
- `DELETE /api/content/:id` - Delete content

### Scheduling
- `GET /api/schedule` - Get scheduled posts
- `POST /api/schedule` - Create new scheduled post
- `PUT /api/schedule/:id` - Update scheduled post
- `DELETE /api/schedule/:id` - Cancel scheduled post

### Dashboard
- `GET /api/dashboard/stats` - Get dashboard statistics

## Features

- Facebook Graph API integration
- JWT authentication
- SQLite database with optimized schema
- Intelligent post scheduling with rate limiting
- AI-powered group categorization
- File upload handling (photos/videos)
- Comprehensive error handling and logging
- Security middleware (helmet, CORS)

## Technology Stack

- Node.js with Express.js
- SQLite database
- Facebook Graph API
- JWT for authentication
- Multer for file uploads
- Node-cron for scheduling
- Winston for logging

## Database Schema

The application uses SQLite with the following tables:
- `users` - User accounts and Facebook tokens
- `facebook_groups` - Synced Facebook groups
- `group_categories` - Custom group categorizations
- `content` - User's content library
- `scheduled_posts` - Scheduled post queue
- `post_groups` - Many-to-many post-group relationships
- `posting_analytics` - Post performance tracking

## Rate Limiting

To prevent Facebook account restrictions:
- Maximum 20 posts per hour
- Maximum 100 posts per day
- Intelligent queue management
- Automatic retry with exponential backoff

## Learn More

- [Express.js documentation](https://expressjs.com/)
- [Facebook Graph API](https://developers.facebook.com/docs/graph-api/)
- [SQLite documentation](https://www.sqlite.org/docs.html)
