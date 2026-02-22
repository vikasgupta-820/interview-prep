# 🎯 Interview Prep Coach - Chrome Extension

An AI-powered interview practice extension that helps you prepare for job interviews with personalized feedback and analytics.

## Features

### Phase 1 (Current MVP):
- ✅ **Job Description Analysis**: Paste any job description and get tailored interview questions
- ✅ **Video Recording**: Practice answers with webcam and microphone
- ✅ **AI-Powered Feedback**: Get detailed analysis on your responses
- ✅ **Performance Dashboard**: View comprehensive analytics and insights
- ✅ **Progress Tracking**: Monitor improvement over multiple practice sessions

### Coming Soon (Phase 2):
- 🔜 Real-time interview coaching during live video calls
- 🔜 Body language analysis
- 🔜 Advanced speaking pattern recognition
- 🔜 Industry-specific question banks

## Installation

### Option 1: Load Unpacked Extension (For Development)

1. **Download/Clone this repository**
   ```bash
   git clone <repository-url>
   # or download and extract the ZIP file
   ```

2. **Create Icon Files**
   
   The extension needs three icon files in the `icons/` folder. You can:
   
   **Option A: Use online tool**
   - Visit https://www.favicon-generator.org/
   - Upload any square image (128x128 recommended)
   - Download the generated icons
   - Rename them to: `icon16.png`, `icon48.png`, `icon128.png`
   - Place in the `icons/` folder
   
   **Option B: Create simple colored squares**
   - Use any image editor (Paint, Photoshop, GIMP, etc.)
   - Create three square images: 16x16, 48x48, 128x128 pixels
   - Fill with any color (purple #667eea recommended)
   - Save as PNG files with names: `icon16.png`, `icon48.png`, `icon128.png`
   - Place in the `icons/` folder

3. **Open Chrome and navigate to Extensions**
   - Open Chrome browser
   - Type `chrome://extensions/` in the address bar
   - Press Enter

4. **Enable Developer Mode**
   - Toggle the "Developer mode" switch in the top-right corner

5. **Load the Extension**
   - Click "Load unpacked" button
   - Navigate to the `interview-prep-extension` folder
   - Click "Select Folder"

6. **Verify Installation**
   - You should see the extension appear in your extensions list
   - The extension icon should appear in your Chrome toolbar
   - Click the icon to open the popup

### Option 2: Package as .crx (For Distribution)

1. Follow steps 1-4 from Option 1
2. Click "Pack extension" button
3. Select the extension directory
4. Click "Pack Extension"
5. Share the generated `.crx` file

## Usage Guide

### Step 1: Create a Practice Session

1. **Click the extension icon** in your Chrome toolbar
2. **Paste a job description** into the text area
   - Example: Include job title, requirements, responsibilities
   - Minimum 50 characters for better question generation
3. **Click "Generate Interview Questions"**
   - The AI will analyze the job description
   - 10-12 tailored questions will be generated
   - Questions are categorized as behavioral, technical, or situational

### Step 2: Practice Your Answers

1. **Review the generated questions**
2. **Click "Start Practice Session"**
   - A new window will open with the recording interface
   - Grant camera and microphone permissions when prompted
3. **For each question:**
   - Read the question and tips
   - Click "Start Recording Answer"
   - Answer the question (aim for 30-120 seconds)
   - Click "Stop Recording"
   - Click "Next Question" to proceed
4. **Complete all questions** and click "Finish Session"

### Step 3: Review Your Performance

1. **Dashboard opens automatically** after finishing
2. **Summary View** shows:
   - Overall score
   - Average answer duration
   - Filler words count
   - STAR method usage
   - Top strengths and areas for improvement
   - Performance chart across all questions
3. **Question Details** (click any question):
   - Video playback of your answer
   - Content quality score
   - Confidence score
   - Specific feedback and tips
   - Speaking metrics (pace, filler words, duration)

### Step 4: Track Progress

1. Click the extension icon
2. Click "View History"
3. See all past practice sessions
4. Click any session to view its detailed results

## AI Configuration (Optional)

By default, the extension uses **demo/mock AI analysis** which generates simulated feedback without requiring any API setup. This is perfect for testing and demonstration.

### To Enable Real AI Analysis:

If you want to use actual AI for question generation and answer analysis:

1. **Get an API Key:**
   - Sign up at https://www.anthropic.com (for Claude)
   - OR https://platform.openai.com (for GPT-4)

2. **Set up a Backend Server:**
   
   Create a simple Node.js server (example):
   
   ```javascript
   // server.js
   const express = require('express');
   const Anthropic = require('@anthropic-ai/sdk');
   
   const app = express();
   app.use(express.json());
   
   const anthropic = new Anthropic({
     apiKey: process.env.ANTHROPIC_API_KEY
   });
   
   app.post('/api/generate-questions', async (req, res) => {
     const { jobDescription } = req.body;
     
     const message = await anthropic.messages.create({
       model: 'claude-sonnet-4-20250514',
       max_tokens: 2000,
       messages: [{
         role: 'user',
         content: `Generate 12 interview questions for this job:
         
   ${jobDescription}
   
   Return as JSON array with: question, type (behavioral/technical/situational), difficulty (easy/medium/hard)`
       }]
     });
     
     const questions = JSON.parse(message.content[0].text);
     res.json({ questions });
   });
   
   app.listen(3000, () => console.log('Server running on port 3000'));
   ```

3. **Update the Extension:**
   
   Edit `background/service-worker.js`:
   ```javascript
   const API_ENDPOINT = 'http://localhost:3000/api/generate-questions';
   // Uncomment the real API code and comment out the demo fallback
   ```

4. **Deploy Your Backend:**
   - Deploy to Vercel, Railway, Render, or any hosting service
   - Update `API_ENDPOINT` with your production URL

## Project Structure

```
interview-prep-extension/
├── manifest.json              # Extension configuration
├── popup/                     # Main popup interface
│   ├── popup.html            # UI for job description input
│   ├── popup.css             # Styling
│   └── popup.js              # Logic for question generation
├── recorder/                  # Video recording interface
│   ├── recorder.html         # Recording UI
│   ├── recorder.css          # Styling
│   └── recorder.js           # Recording and analysis logic
├── dashboard/                 # Results dashboard
│   ├── dashboard.html        # Analytics UI
│   ├── dashboard.css         # Styling
│   └── dashboard.js          # Data visualization logic
├── background/               
│   └── service-worker.js     # Background tasks and API calls
├── icons/                    # Extension icons
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md                 # This file
```

## Technology Stack

- **Frontend**: HTML, CSS, Vanilla JavaScript
- **Storage**: Chrome Storage API (local storage)
- **Media**: MediaRecorder API for video/audio capture
- **AI (Optional)**: Anthropic Claude API or OpenAI GPT API
- **Manifest**: Chrome Extension Manifest V3

## Features Breakdown

### Current Features:

1. **Question Generation**
   - Parses job descriptions
   - Generates relevant questions based on role and skills
   - Categorizes questions by type and difficulty

2. **Video Recording**
   - Webcam and microphone support
   - Real-time recording indicators
   - Timer for answer duration
   - Camera/mic toggle controls
   - Local video storage

3. **AI Analysis** (Demo Mode)
   - Content quality scoring
   - STAR method detection
   - Filler words counting
   - Speaking pace calculation (WPM)
   - Confidence scoring
   - Actionable feedback generation

4. **Dashboard Analytics**
   - Overall performance score
   - Question-by-question breakdown
   - Video playback
   - Performance trends
   - Strengths and improvements
   - Visual charts

5. **Session Management**
   - Practice history tracking
   - Session date/time recording
   - Progress over time
   - Re-watch past sessions

## Privacy & Data Storage

- **All data stored locally** in your browser using Chrome Storage API
- **No data sent to external servers** (in demo mode)
- **Video recordings** are stored as base64 in local storage
- **Recordings can be deleted** by clearing extension data
- If using real AI: Data is only sent to your configured AI API endpoint

## Troubleshooting

### Camera/Microphone Not Working

1. Check browser permissions:
   - Click the lock icon in address bar
   - Ensure camera and microphone are allowed
2. Close other apps using camera/microphone
3. Restart Chrome

### Extension Not Loading

1. Ensure all files are present in the folder
2. Check that icon files exist (icon16.png, icon48.png, icon128.png)
3. Verify manifest.json has no syntax errors
4. Check Chrome Extensions page for error messages

### Questions Not Generating

1. Demo mode uses fallback questions (this is normal)
2. Check console for errors (F12 → Console tab)
3. Ensure job description is at least 50 characters

### Videos Not Playing

1. Chrome supports video/webm format
2. Check if recording was completed (didn't close window mid-recording)
3. Try re-recording the answer

## Future Enhancements

- [ ] Real-time coaching during actual video calls
- [ ] Body language analysis using TensorFlow.js
- [ ] Eye contact tracking
- [ ] Comparison with industry benchmarks
- [ ] Export results as PDF report
- [ ] Share sessions with career coaches
- [ ] Mobile app version
- [ ] Integration with job boards (LinkedIn, Indeed)
- [ ] Company-specific question databases
- [ ] Mock interview with peer matching
- [ ] Voice-only practice mode
- [ ] Multi-language support

## Contributing

Contributions are welcome! To contribute:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - feel free to use and modify for your needs.

## Support

For issues, questions, or feature requests:
- Open an issue on GitHub
- Check existing issues for solutions

## Credits

Built with ❤️ for job seekers preparing for their dream roles.

## Version History

### v1.0.0 (Current)
- Initial MVP release
- Job description analysis
- Video recording
- Demo AI feedback
- Performance dashboard
- Session history

---

**Happy interviewing! 🎯**
