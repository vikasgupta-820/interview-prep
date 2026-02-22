/**
 * Interview Prep Coach - Backend Server (Google Gemini)
 * 
 * This server handles all AI API calls to keep your API key secure.
 * The Chrome extension will connect to this server instead of calling AI directly.
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 3000;

// ============================================
// MIDDLEWARE CONFIGURATION
// ============================================

// Enable CORS for Chrome extension
app.use(cors({
  origin: function(origin, callback) {
    // Allow Chrome extensions and localhost
    if (!origin || 
        origin.startsWith('chrome-extension://') || 
        origin.includes('localhost')) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

// Parse JSON request bodies
app.use(express.json({ limit: '10mb' }));

// Rate limiting to prevent abuse
const limiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: parseInt(process.env.MAX_REQUESTS_PER_MINUTE) || 15,
  message: { error: 'Too many requests, please try again later.' }
});

app.use('/api/', limiter);

// ============================================
// VALIDATION & SECURITY
// ============================================

// Validate API key is configured
if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'PASTE_YOUR_GEMINI_API_KEY_HERE') {
  console.error('❌ ERROR: GEMINI_API_KEY not configured!');
  console.error('📝 Please edit the .env file and add your API key.');
  console.error('🔗 Get a key at: https://aistudio.google.com/');
  process.exit(1);
}

// ============================================
// API ENDPOINTS
// ============================================

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'Interview Prep Backend is running!',
    ai_provider: 'Google Gemini'
  });
});

// Generate interview questions from job description
app.post('/api/generate-questions', async (req, res) => {
  try {
    const { jobDescription } = req.body;

    // Validation
    if (!jobDescription || jobDescription.trim().length < 50) {
      return res.status(400).json({ 
        error: 'Job description must be at least 50 characters long.' 
      });
    }

    console.log('📝 Generating questions for job description...');

    // Call Gemini API
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `You are an expert interview coach. Analyze this job description and generate 12 highly relevant interview questions.

Job Description:
${jobDescription}

Requirements:
- Generate exactly 12 questions
- Mix of behavioral (50%), technical (30%), and situational (20%) questions
- Questions should be specific to the role and required skills
- Vary difficulty: 4 easy, 6 medium, 2 hard
- Each question should help assess if candidate fits the role

Return ONLY a JSON array (no markdown, no code blocks) with this exact structure:
[
  {
    "question": "Tell me about a time when...",
    "type": "behavioral",
    "difficulty": "medium"
  }
]

Types: behavioral, technical, situational
Difficulties: easy, medium, hard`
            }]
          }]
        })
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Gemini API error:', response.status, errorText);
      throw new Error(`Gemini API error: ${response.status}`);
    }

    const data = await response.json();
    let text = data.candidates[0].content.parts[0].text;

    // Clean up response (remove markdown code blocks if present)
    text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

    // Parse JSON
    const questions = JSON.parse(text);

    // Validate response structure
    if (!Array.isArray(questions) || questions.length === 0) {
      throw new Error('Invalid response format from AI');
    }

    // Ensure all questions have required fields
    const validatedQuestions = questions.map((q, index) => ({
      question: q.question || `Question ${index + 1}`,
      type: ['behavioral', 'technical', 'situational'].includes(q.type) 
        ? q.type 
        : 'behavioral',
      difficulty: ['easy', 'medium', 'hard'].includes(q.difficulty) 
        ? q.difficulty 
        : 'medium'
    }));

    console.log(`✅ Generated ${validatedQuestions.length} questions`);

    res.json({ 
      success: true, 
      questions: validatedQuestions 
    });

  } catch (error) {
    console.error('❌ Error generating questions:', error.message);
    res.status(500).json({ 
      success: false,
      error: 'Failed to generate questions. Please try again.',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Analyze interview answer
app.post('/api/analyze-answer', async (req, res) => {
  try {
    const { question, transcript, questionType } = req.body;

    // Validation
    if (!question || !transcript) {
      return res.status(400).json({ 
        error: 'Question and transcript are required.' 
      });
    }

    // Note: We allow short transcripts - they'll just get lower scores
    // which is more helpful than rejecting them entirely
    
    console.log('🔍 Analyzing answer...');
    console.log('  Question:', question.substring(0, 50) + '...');
    console.log('  Transcript length:', transcript.length, 'characters');

    // Call Gemini API for analysis
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `You are an expert interview coach analyzing a candidate's answer.

Interview Question (${questionType || 'behavioral'}):
${question}

Candidate's Answer:
${transcript}

Provide detailed analysis in this EXACT JSON format (no markdown, no code blocks):
{
  "contentScore": 75,
  "confidenceScore": 80,
  "starMethodUsed": true,
  "fillerWordsCount": 5,
  "speakingPace": 145,
  "strengths": [
    "Specific strength 1",
    "Specific strength 2",
    "Specific strength 3"
  ],
  "improvements": [
    "Specific improvement 1",
    "Specific improvement 2",
    "Specific improvement 3"
  ],
  "feedback": "2-3 sentence detailed feedback on how to improve this answer."
}

Scoring guidelines:
- contentScore (0-100): Did they answer the question fully? Provide specific examples?
- confidenceScore (0-100): Based on word choice, did they sound confident?
- starMethodUsed (boolean): For behavioral questions, did they use Situation-Task-Action-Result?
- fillerWordsCount: Estimate based on "um", "uh", "like", "you know" in transcript
- speakingPace: Estimate words per minute (120-160 is ideal)
- strengths: What they did well
- improvements: Specific actionable improvements
- feedback: Constructive advice`
            }]
          }]
        })
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Gemini API error:', response.status, errorText);
      throw new Error(`Gemini API error: ${response.status}`);
    }

    const data = await response.json();
    let text = data.candidates[0].content.parts[0].text;

    // Clean up response
    text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

    // Parse JSON
    const analysis = JSON.parse(text);

    // Validate and ensure all required fields exist
    const validatedAnalysis = {
      contentScore: Math.min(100, Math.max(0, analysis.contentScore || 70)),
      confidenceScore: Math.min(100, Math.max(0, analysis.confidenceScore || 70)),
      starMethodUsed: Boolean(analysis.starMethodUsed),
      fillerWordsCount: Math.max(0, analysis.fillerWordsCount || 0),
      speakingPace: Math.max(80, Math.min(200, analysis.speakingPace || 140)),
      strengths: Array.isArray(analysis.strengths) ? analysis.strengths.slice(0, 5) : [],
      improvements: Array.isArray(analysis.improvements) ? analysis.improvements.slice(0, 5) : [],
      feedback: analysis.feedback || 'Good effort! Keep practicing to improve your interview skills.'
    };

    console.log('✅ Analysis complete');

    res.json({ 
      success: true, 
      analysis: validatedAnalysis 
    });

  } catch (error) {
    console.error('❌ Error analyzing answer:', error.message);
    console.error('Full error:', error);
    console.error('Stack:', error.stack);
    res.status(500).json({ 
      success: false,
      error: 'Failed to analyze answer. Please try again.',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// ============================================
// ERROR HANDLING
// ============================================

// 404 handler
app.use((req, res) => {
  res.status(404).json({ 
    error: 'Endpoint not found',
    availableEndpoints: [
      'GET /api/health',
      'POST /api/generate-questions',
      'POST /api/analyze-answer'
    ]
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('❌ Server error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// ============================================
// START SERVER
// ============================================

app.listen(PORT, () => {
  console.log('╔════════════════════════════════════════════════╗');
  console.log('║  🎯 Interview Prep Coach - Backend Server     ║');
  console.log('╚════════════════════════════════════════════════╝');
  console.log('');
  console.log(`✅ Server running on: http://localhost:${PORT}`);
  console.log(`🤖 AI Provider: Google Gemini`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV}`);
  console.log('');
  console.log('📡 Available endpoints:');
  console.log(`   GET  http://localhost:${PORT}/api/health`);
  console.log(`   POST http://localhost:${PORT}/api/generate-questions`);
  console.log(`   POST http://localhost:${PORT}/api/analyze-answer`);
  console.log('');
  console.log('🔧 To test: Open http://localhost:' + PORT + '/api/health');
  console.log('');
  console.log('Press Ctrl+C to stop the server');
  console.log('════════════════════════════════════════════════');
});
