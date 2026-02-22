# 🎯 Interview Prep Coach - Backend (Google Gemini)

This is the backend server for the Interview Prep Coach Chrome extension. It handles all AI API calls to keep your API key secure.

## 🔑 Setup Instructions

### Step 1: Get Your API Key

1. Go to https://aistudio.google.com/
2. Sign in with your Google account
3. Click "Get API Key"
4. Create a new API key
5. Copy the API key (it looks like: `AIzaSyD...`)

### Step 2: Configure the API Key

1. Open the `.env` file in this folder
2. Find this line:
   ```
   GEMINI_API_KEY=PASTE_YOUR_GEMINI_API_KEY_HERE
   ```
3. Replace `PASTE_YOUR_GEMINI_API_KEY_HERE` with your actual API key:
   ```
   GEMINI_API_KEY=AIzaSyDXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
   ```
4. Save the file

### Step 3: Install Dependencies

Open terminal in this folder and run:

```bash
npm install
```

This will install:
- express (web server)
- cors (allows extension to connect)
- dotenv (loads .env file)
- express-rate-limit (prevents API abuse)

### Step 4: Test Your API Key

Before starting the server, verify your API key works:

```bash
npm test
```

You should see:
```
✅ SUCCESS! API is working!
✓ Your Gemini API is configured correctly
```

If you see an error, check:
- API key is pasted correctly (no extra spaces)
- API key is activated in Google AI Studio
- You have internet connection

### Step 5: Start the Server

```bash
npm start
```

You should see:
```
╔════════════════════════════════════════════════╗
║  🎯 Interview Prep Coach - Backend Server     ║
╚════════════════════════════════════════════════╝

✅ Server running on: http://localhost:3000
🤖 AI Provider: Google Gemini
```

Keep this terminal window open while using the extension!

### Step 6: Configure the Extension

1. Open the Chrome extension folder
2. Edit `background/service-worker.js`
3. Find the line:
   ```javascript
   const API_BASE_URL = 'http://localhost:3000/api';
   ```
4. Make sure it's set to `http://localhost:3000/api`
5. Reload the extension in Chrome

## 🧪 Testing the Server

### Test Health Endpoint
Open in browser:
```
http://localhost:3000/api/health
```

Should return:
```json
{
  "status": "ok",
  "message": "Interview Prep Backend is running!",
  "ai_provider": "Google Gemini"
}
```

### Test Question Generation
Using curl or Postman:
```bash
curl -X POST http://localhost:3000/api/generate-questions \
  -H "Content-Type: application/json" \
  -d '{"jobDescription": "Software Engineer with Python and React experience. 3+ years required."}'
```

Should return 12 interview questions.

## 🚀 Deployment (Optional)

### Deploy to Vercel (Free)

1. Install Vercel CLI:
   ```bash
   npm i -g vercel
   ```

2. Deploy:
   ```bash
   vercel
   ```

3. Add environment variable in Vercel dashboard:
   - Go to your project settings
   - Add `GEMINI_API_KEY` with your API key
   - Redeploy

4. Update extension to use your Vercel URL:
   ```javascript
   const API_BASE_URL = 'https://your-app.vercel.app/api';
   ```

### Deploy to Railway (Free)

1. Go to https://railway.app/
2. Create new project from GitHub
3. Add environment variable: `GEMINI_API_KEY`
4. Railway will auto-deploy

## 📁 File Structure

```
backend-gemini/
├── .env                 # 🔑 YOUR API KEY GOES HERE
├── server.js           # Main server code
├── package.json        # Dependencies
├── test-api.js         # API test script
├── .gitignore          # Prevents committing secrets
└── README.md           # This file
```

## 🔒 Security Notes

✅ **DO:**
- Keep `.env` file secret
- Never commit `.env` to Git
- Use environment variables
- Set up rate limiting (already included)

❌ **DON'T:**
- Share your API key
- Commit `.env` to GitHub
- Put API key in extension code
- Use same key for multiple projects

## 💰 API Costs

Google Gemini pricing:
- **Free tier:** 60 requests per minute
- **Free forever** with rate limits!

For this extension:
- Question generation: ~1,000 tokens per request
- Answer analysis: ~1,500 tokens per request
- Well within free tier for personal use

## 🛠️ Troubleshooting

### Error: "API key not configured"
- Check `.env` file exists
- Make sure key is pasted correctly
- No quotes around the key
- No spaces before/after `=`

### Error: "CORS error"
- Make sure server is running
- Check extension URL in `ALLOWED_ORIGINS`
- Reload the extension

### Error: "Too many requests"
- You've hit the rate limit
- Wait 1 minute and try again
- Free tier: 15 requests/minute

### Server won't start
- Check if port 3000 is already in use
- Try changing PORT in `.env` to 3001
- Make sure Node.js is installed (v18+)

## 📞 Support

If you have issues:
1. Run `npm test` to verify API key
2. Check server logs in terminal
3. Test `/api/health` endpoint
4. Verify extension is using correct URL

## 🎉 You're All Set!

Once the server is running:
1. ✅ Server: http://localhost:3000
2. ✅ Extension: Loaded in Chrome
3. ✅ API Key: Configured
4. 🚀 Start practicing interviews!
