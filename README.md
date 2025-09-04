# Facebook Group Scheduler

A comprehensive web application for managing and scheduling posts to multiple Facebook groups automatically.

## Features

- 🔐 **Facebook OAuth Login** - Secure authentication with Facebook
- 📊 **Smart Group Categorization** - AI-powered grouping of your Facebook groups
- 📝 **Content Management** - Upload photos, videos, and text content
- ⏰ **Intelligent Scheduling** - Rate-limited posting to avoid Facebook restrictions
- 📈 **Dashboard** - Monitor posting activity and group performance
- 🏷️ **Custom Group Categories** - Organize groups by photography, business, etc.

## Quick Start

### Option 1: Automated Setup (Recommended)
```bash
# Windows
setup.bat

# Linux/Mac
chmod +x setup.sh && ./setup.sh
```

### Option 2: Manual Setup
1. **Install Dependencies**
   ```bash
   npm run install:all
   ```

2. **Set up Facebook App**
   - Go to [Facebook Developers](https://developers.facebook.com/)
   - Create a new app
   - Add Facebook Login product
   - Get App ID and App Secret

3. **Configure Environment**
   ```bash
   cd server
   cp .env.example .env
   # Edit .env with your Facebook credentials

   cd ../client
   cp .env.example .env
   # Edit .env with your Facebook App ID
   ```
   # Edit .env with your Facebook credentials
   ```

4. **Run Development Server**
   ```bash
   npm run dev
   ```

## Project Structure

```
FBGroupScheduler/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── pages/         # Page components
│   │   ├── services/      # API services
│   │   └── utils/         # Utility functions
├── server/                # Node.js backend
│   ├── controllers/       # Route controllers
│   ├── models/           # Database models
│   ├── routes/           # API routes
│   ├── services/         # Business logic
│   └── utils/            # Server utilities
└── shared/               # Shared utilities
```

## API Endpoints

- `POST /auth/facebook` - Facebook authentication
- `GET /groups` - Get user's Facebook groups
- `POST /groups/categorize` - Categorize groups
- `POST /content` - Upload content
- `POST /schedule` - Schedule posts
- `GET /posts` - Get scheduled posts

## Safety Features

- **Rate Limiting**: Prevents posting too frequently to avoid Facebook bans
- **Error Handling**: Comprehensive error handling and logging
- **Queue System**: Manages posting queue efficiently
- **Monitoring**: Track posting success/failure rates

## Development

- Frontend: React.js with Material-UI
- Backend: Node.js with Express
- Database: SQLite (development) / PostgreSQL (production)
- Authentication: Facebook Login API
- Scheduling: Node-cron

## License

MIT License - see LICENSE file for details.
