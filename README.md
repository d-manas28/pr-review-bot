# AI-Powered GitHub PR Review Bot

### An intelligent, automated code review assistant that integrates with GitHub repositories to provide real-time, line-by-line feedback on pull requests using Google Gemini AI.

# ✨ Features

## Core Functionality ✅

🔄 Automated PR Analysis: Automatically triggers on PR open, reopen, and sync (new commits)
🎯 Line-Specific Comments: Posts intelligent review comments directly on problematic code lines
🔒 Security Scanning: Identifies SQL injection, XSS, and other security vulnerabilities
⚡ Performance Review: Detects inefficient algorithms, memory leaks, and optimization  opportunities
🐛 Bug Detection: Catches potential runtime errors, type issues, and logic bugs
✨ Code Quality: Suggests improvements for readability, maintainability, and best practices
📊 Summary Reports: Generates comprehensive PR-level summaries with issue counts and severity breakdown

## Bonus Features ⭐

💬 Interactive Conversations: Reply to bot comments and get contextual responses
🧠 Contextual Awareness: Bot remembers the original issue and provides clarifications
🔁 Multi-Turn Dialogue: Continue conversations within the same review thread
🚫 Smart Filtering: Ignores bot’s own comments to prevent infinite loops

# 🏗️ Architecture

## Basic Core Architecture

Flow Breakdown

1. Event Trigger
•	GitHub sends a webhook on PR events: `opened`, `synchronize`, `reopened`
•	Payload contains: PR number, repo, sender info
2. Webhook Handler
•	Verify webhook signature (security)
•	Extract: `repo`, `pr_number`, `action`
•	Route to PR processor
3. Fetch PR Diff
•	Use Octokit: `octokit.rest.pulls.listFiles(owner, repo, pull_number)`
•	Returns array of files with: `filename`, `patch` (diff), `additions`, `deletions`
4. Parse & Prepare Context
•	Extract changed lines from `patch` field
•	Format for LLM: filename + line numbers + code changes
•	Keep context under token limits
5. LLM Analysis
•	Send to Gemini: code diff + prompt asking for: bugs, security, performance, style issues
•	Gemini returns: list of issues with line numbers and suggestions
6. Post Comments
•	Use Octokit: `octokit.rest.pulls.createReviewComment()`
•	Parameters: `path` (file), `position` (line in diff), `body` (comment text)
•	Post line-specific comments
7. Bonus: Conversation
•	Listen to `pull_request_review_comment` event
•	If comment mentions bot → fetch context → respond with Gemini

## Future Proofing the System - Scalability & Reliability Analysis

### Quick Questions

1. What if concurrent users pushes the PR on the same repo? Do we need to handle it separately via asynchornous handling through Kafka Queue? This will also help us maintain the serialization
2. When this scales we need to store the information somewhere to keep track of logs, events and timestamps to roll back for fault tolerance? Should we consider some DB or In mem data structure for now and for later?
3. How do we maintain Low Letancy? Is it essential? if Yes what are the ways here to maintain it.
4. In case of Partition Tolerance, as per CAP, What should be preferred here consistency or Availability, and how do we ensure that?

### Answers

1. Scalability & Concurrency
Current Issue: Concurrent PRs → Synchronous processing blocks server .
Solution for Assignment (4-6 hrs):
•	In-memory queue (Node.js array + worker processing)
•	No Kafka needed - overkill for single-repo demo
•	Express responds 200 immediately, processes async
Production Solution:
•	Redis Queue (Bull/BullMQ) for persistence
•	Multiple worker processes
•	Kafka only if multi-tenant (100+ repos)
For this assignment: Use async/await with in-memory queue - sufficient .
2. Low Latency
Is it essential? No - GitHub expects response within 10s .
Optimization strategies:
•	Quick webhook ACK: Respond 200 within 1s, process later
•	Parallel API calls: Fetch files + analyze concurrently
•	Limit diff size: Skip files >500 lines (mention in comment)
•	GitHub rate limits: 100 concurrent, 80 content-generating/min
Target: <30s total (10s fetch + 15s LLM + 5s comment posting) .
3. Fault Tolerance & CAP
CAP Choice: Availability > Consistency
Why:
•	Missing one review comment is acceptable
•	Blocking PRs due to bot failure is not acceptable
•	GitHub webhooks retry 3 times if service down
Implementation:
•	Graceful failures: If LLM fails → post generic comment “Review in progress…”
•	Retry logic: Store failed jobs, retry 3 times
•	Idempotency: Track processed PRs (prevent duplicate reviews if webhook retries)
Storage for logs/tracking:
•	For assignment: Simple JSON file or SQLite (local, fast)
•	Production: PostgreSQL + Redis cache


# 📦 Prerequisites

Before you begin, ensure you have the following installed:
•	Node.js (v18.0.0 or higher)
•	npm (v9.0.0 or higher)
•	Git
•	GitHub Account with repository admin access
•	Google Gemini API Key ([Get one here](https://makersuite.google.com/app/apikey))
•	ngrok (for local development) - [Download](https://ngrok.com/download/mac-os)

# 🚀 Installation

Fork the following github code repository: https://github.com/d-manas28/pr-review-bot

### Step 1: Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/pr-review-bot.git
cd pr-review-bot
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Create GitHub App

1. Navigate to GitHub Settings:
•	Go to https://github.com/settings/apps
•	Click “New GitHub App”
2. Configure Basic Information:
    
    •       App Name: `your-repo-pr-review-bot` (must be unique)
    •	Homepage URL: `https://github.com/YOUR_USERNAME/pr-review-bot`
    •	Webhook URL: `https://YOUR_NGROK_URL/webhook` (we’ll set this up later)
    •	Webhook Secret: Generate a strong secret (save this!)
    

```bash
# Generate a secure secret
openssl rand -hex 32
```

1. Set Permissions:
- Repository Permissions:
•	Contents: `Read-only`
•	Issues: `Read & write`
•	Pull requests: `Read & write`
•	Meta `Read-only`
1. Subscribe to Events:
    
    •	✅ Pull request
    •	✅ Pull request review comment
    
2. Create the App and note down:
    
    •	App ID (shown on the app’s page)
    •	Private Key (click “Generate a private key” and download the `.pem` file)
    
3. Install App on Repository:
    
    •	Go to “Install App” tab
    •	Select repositories you want to monitor
    •	Click “Install”
    

# ⚙️ Configuration

## Step 1: Set Up Environment Variables

Create a `.env` file in the project root:

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```bash
# GitHub App Configuration
GITHUB_APP_ID=123456
GITHUB_PRIVATE_KEY_PATH=./private-key.pem
GITHUB_WEBHOOK_SECRET=your_webhook_secret_here

# Gemini AI Configuration
GEMINI_API_KEY=your_gemini_api_key_here

# Server Configuration
PORT=3000
NODE_ENV=development

# App Configuration (Optional - defaults provided)
MAX_FILE_SIZE=500
MAX_RETRIES=3
WORKER_DELAY_MS=2000
```

## Step 2: Add Private Key

Move your downloaded GitHub App private key to the project root:

```bash
mv ~/Downloads/your-app-name.*.private-key.pem ./private-key.pem
```

## Step 3: Start ngrok (For Local Development)

In a separate terminal:

```bash
ngrok http 3000
```

Copy the HTTPS URL (e.g., `https://abc123.ngrok-free.app`)

## Step 4: Update GitHub App Webhook URL

1.	Go to your GitHub App settings: <https://github.com/settings/apps>
2.	Click your app name
3.	Update “Webhook URL” to: `https://YOUR_NGROK_URL/webhook`
4.	Click “Save changes”

# 🎯 Usage

## Start the Bot

```bash
npm start
```

## Expected Output:

```bash
🔍 Validating environment variables...

✅ GITHUB_APP_ID: Set
✅ GITHUB_PRIVATE_KEY_PATH: Set
✅ GITHUB_WEBHOOK_SECRET: Set
✅ GEMINI_API_KEY: Set
✅ Private key file: Found

✅ All required environment variables validated!

🚀 PR Review Bot running on port 3000
📍 Webhook endpoint: http://localhost:3000/webhook
💚 Health check: http://localhost:3000/health
📊 Queue status: http://localhost:3000/status
⚙️  Queue worker started

```

## Test the Bot

	1.	Create a Test Branch:

```bash
git checkout -b test-pr-review
```

	2.	Add Test File with Issues:

```jsx
// test.js - Code with intentional issues
function calculateTotal(items) {
  var total = 0;  // Issue: var instead of let/const
  
  for (var i = 0; i < items.length; i++) {
    total = total + items[i].price;
  }
  
  console.log("Total:", total);  // Issue: console.log in production
  return total;
}

// SQL Injection vulnerability
function getUserData(userId) {
  const query = "SELECT * FROM users WHERE id = " + userId;
  return database.query(query);
}

module.exports = { calculateTotal, getUserData };

```

1. Push and Create PR:

```bash
git add test.js
git commit -m "Add test code for review"
git push origin test-pr-review
```

1. Create Pull Request on GitHub from `test-pr-review` to `main`
2. Watch the Bot Work! 🎉
•	Check your terminal for processing logs
•	Visit the PR on GitHub to see inline comments
•	Reply to a bot comment to test conversation feature

# 🛠️ Development

## Available Scripts

```bash
# Start server (production mode)
npm start

# Start server with auto-reload (development)
npm run dev

# Run tests (if implemented)
npm test

# Check code quality
npm run lint

# Format code
npm run format

```

# 🐛 Troubleshooting

## Common Issues

1. “Webhook signature verification failed”
Cause: Mismatch between webhook secret in GitHub App and `.env`
Fix:

```bash
# Regenerate webhook secret
openssl rand -hex 32

# Update GitHub App settings AND .env file
```

1. “Cannot read properties of undefined (reading ‘pulls’)”
Cause: GitHub API authentication issue
Fix:

```bash
# Test GitHub connection
node scripts/testGitHub.js

# Verify App ID, private key path, and installation
```

1. .“Gemini API error: quota exceeded”
Cause: Free tier API limit reached
Fix:
•	Wait for quota reset (usually daily)
•	Upgrade to paid tier
•	Reduce `MAX_FILE_SIZE` in config
2. “Bot posts multiple replies in a loop”
Cause: Bot replying to its own comments
Fix: Already handled! Bot checks `comment.user.type === 'Bot'`
3.  “ngrok tunnel expired”
Cause: Free ngrok tunnels expire after 2 hours
Fix:

```bash
# Restart ngrok
ngrok http 3000

# Update GitHub App webhook URL with new ngrok URL
```

1. Debug Mode
Enable detailed logging:

```bash
NODE_ENV=development npm start
```

1. Test Specific Components

```bash
# Test GitHub API connection
node scripts/testGitHub.js

# Test Gemini AI
node scripts/testGemini.js

# Test GitHub App installation
node scripts/testInstallation.js
```

# 🌟 Features Showcase

1. Automated Code Review
The bot analyzes code and posts inline comments with:
•	🔴 Severity Levels: HIGH, MEDIUM, LOW
•	🏷️ Categories: Security, Bug, Performance, Quality
•	💡 Suggestions: Actionable fix recommendations
2. Interactive Conversations
Reply to bot comments and get:
•	📖 Context-Aware Responses: Bot remembers the original issue
•	🤝 Helpful Clarifications: Explains the reasoning
•	🎯 Actionable Next Steps: Guides you to the fix
3. Comprehensive Summaries
Every PR gets a summary comment with:
•	📊 Issue Breakdown: Count by severity and category
•	📁 File-Level Analysis: Issues per file
•	✅ Action Items: Clear next steps

# 🤝 Contributing

## Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

# 🙏 Acknowledgments

•	Built with Google Gemini AI
•	GitHub integration via [@octokit/rest](https://github.com/octokit/rest.js)
•	Inspired by [CodeRabbit](https://www.coderabbit.ai/)

# 📧 Contact

Author: [Manas D](https://linkedin.com/in/dubey28manas)
GitHub: [@d-manas28](https://github.com/d-manas28)
Project: [pr-review-bot](https://github.com/d-manas28/pr-review-bot)

# 🎯 Assignment Completion Checklist

•	✅ GitHub App integration
•	✅ Event-driven webhook handling
•	✅ GitHub API authentication
•	✅ Diff parsing for changed files
•	✅ LLM analysis with Gemini
•	✅ Line-specific review comments
•	✅ Comprehensive documentation
•	✅ BONUS: Multi-turn conversations
•	✅ BONUS: Contextual awareness
•	✅ BONUS: Thread-based replies

### Ready to automate your code reviews? Star ⭐ this repo and happy coding! 🚀
