# PR Review Bot

AI-powered GitHub Pull Request review bot using Gemini LLM. Automatically analyzes code changes and provides intelligent, line-specific feedback.

## Features

- 🤖 Automated PR review using Google Gemini
- 💬 Line-specific comments on code changes
- 🔍 Identifies bugs, security issues, performance bottlenecks
- ⚡ Async processing with in-memory queue
- 🔄 Retry mechanism with exponential backoff
- 📊 Event logging and tracking

## Tech Stack

- **Backend:** Node.js + Express
- **GitHub Integration:** Octokit (@octokit/webhooks, @octokit/rest)
- **LLM:** Google Gemini API
- **Storage:** SQLite/JSON (event logs)

## Setup

### 1. Prerequisites

- Node.js 16+
- GitHub account
- Google AI Studio account (for Gemini API)

### 2. Install Dependencies

npm install

### 3. Create GitHub App

1. Go to GitHub Settings → Developer Settings → GitHub Apps → New GitHub App
2. Configure:
   - **Webhook URL:** `https://your-ngrok-url/webhook`
   - **Webhook Secret:** Generate random string
   - **Permissions:**
     - Pull requests: Read & Write
     - Contents: Read
   - **Subscribe to events:**
     - Pull request
     - Pull request review comment
3. Generate and download private key (.pem file)
4. Install app on your repository

### 4. Get Gemini API Key

1. Visit https://ai.google.dev/
2. Click "Get API Key"
3. Copy your API key

### 5. Configure Environment

Create `.env` file in root:
cp .env.example .env

Fill in your credentials:
- `GITHUB_APP_ID` - From GitHub App settings page
- `GITHUB_PRIVATE_KEY_PATH` - Path to downloaded .pem file
- `GITHUB_WEBHOOK_SECRET` - Webhook secret you created
- `GEMINI_API_KEY` - From Google AI Studio

### 6. Run with ngrok (Development)
Terminal 1 - Start ngrok
npx ngrok http 3000
Terminal 2 - Start server
npm start

Update GitHub App webhook URL with ngrok URL.

pr-review-bot/
├── config/              # API configurations
├── controllers/         # Webhook handlers
├── services/           # Business logic
├── utils/              # Helper functions
├── middleware/         # Express middleware
├── data/               # Storage (logs, processed PRs)
└── index.js            # Entry point


## Usage

1. Create a PR in your configured repository
2. Bot automatically triggers on PR events
3. Receives line-specific review comments within 30-60 seconds
4. Reply to bot comments for follow-up discussion (bonus feature)

## API Endpoints

- `POST /webhook` - GitHub webhook receiver
- `GET /health` - Health check

## Development

npm start          # Start with nodemon
npm run dev        # Development mode


## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `PORT` | Server port | No (default: 3000) |
| `GITHUB_APP_ID` | GitHub App ID | Yes |
| `GITHUB_PRIVATE_KEY_PATH` | Path to .pem file | Yes |
| `GITHUB_WEBHOOK_SECRET` | Webhook secret | Yes |
| `GEMINI_API_KEY` | Gemini API key | Yes |
| `MAX_FILE_SIZE` | Max lines per file | No (default: 500) |
| `MAX_RETRIES` | Retry attempts | No (default: 3) |

## Limitations

- Free tier Gemini API: 1,500 requests/day
- GitHub rate limit: 5,000 requests/hour
- Max file size: 500 lines (configurable)

## Assignment Details

Built as part of recruitment assignment for automated PR review system.

**Time:** 4-6 hours  
**Requirements:** GitHub webhook integration, LLM analysis, line comments

## License

MIT

## Author

Built by dmanas28
