// Background service worker for handling API calls

// ============================================
// CONFIGURATION
// ============================================

// 🔧 CONFIGURE YOUR BACKEND URL HERE:
// If running locally: http://localhost:3000/api
// If deployed to Vercel: https://your-app.vercel.app/api
// If deployed to Railway: https://your-app.railway.app/api
const API_BASE_URL = 'http://localhost:3000/api';

// Toggle between real AI and demo mode
// Set to false to use demo questions (no backend needed)
// Set to true to use real AI backend
const USE_REAL_AI = true;

// ============================================
// MESSAGE LISTENERS
// ============================================

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'generateQuestions') {
    generateQuestionsWithAI(request.jobDescription)
      .then(questions => {
        sendResponse({ success: true, questions: questions });
      })
      .catch(error => {
        console.error('Error generating questions:', error);
        sendResponse({ success: false, error: error.message });
      });
    return true; // Keep message channel open for async response
  }
  
  if (request.action === 'analyzeAnswer') {
    analyzeAnswerWithAI(request.question, request.transcript, request.questionType)
      .then(analysis => {
        sendResponse({ success: true, analysis: analysis });
      })
      .catch(error => {
        console.error('Error analyzing answer:', error);
        sendResponse({ success: false, error: error.message });
      });
    return true;
  }
});

// ============================================
// AI INTEGRATION FUNCTIONS
// ============================================

// Generate questions using real AI backend
async function generateQuestionsWithAI(jobDescription) {
  if (!USE_REAL_AI) {
    // Fall back to demo questions
    console.log('Using demo mode - no backend required');
    throw new Error('Demo mode - using fallback questions');
  }
  
  try {
    console.log('🤖 Calling AI backend to generate questions...');
    
    const response = await fetch(`${API_BASE_URL}/generate-questions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        jobDescription: jobDescription
      })
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Server error: ${response.status}`);
    }
    
    const data = await response.json();
    
    if (!data.success || !data.questions) {
      throw new Error('Invalid response from server');
    }
    
    console.log(`✅ Generated ${data.questions.length} questions from AI`);
    return data.questions;
    
  } catch (error) {
    console.error('❌ Failed to generate questions with AI:', error);
    
    // If backend is not reachable, throw error to trigger demo fallback
    if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
      throw new Error('Backend server not reachable. Make sure the server is running on ' + API_BASE_URL);
    }
    
    throw error;
  }
}

// Analyze answer using real AI backend
async function analyzeAnswerWithAI(question, transcript, questionType) {
  if (!USE_REAL_AI) {
    // Fall back to demo analysis
    console.log('Using demo mode - generating simulated analysis');
    return generateDemoAnalysis();
  }
  
  try {
    console.log('🔍 Calling AI backend to analyze answer...');
    
    const response = await fetch(`${API_BASE_URL}/analyze-answer`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        question: question,
        transcript: transcript,
        questionType: questionType
      })
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Server error: ${response.status}`);
    }
    
    const data = await response.json();
    
    if (!data.success || !data.analysis) {
      throw new Error('Invalid response from server');
    }
    
    console.log('✅ Answer analysis complete');
    return data.analysis;
    
  } catch (error) {
    console.error('❌ Failed to analyze answer with AI:', error);
    
    // If backend is not reachable, fall back to demo analysis
    if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
      console.warn('⚠️ Backend not reachable, using demo analysis');
      return generateDemoAnalysis();
    }
    
    // For other errors, also fall back to demo
    console.warn('⚠️ AI analysis failed, using demo analysis');
    return generateDemoAnalysis();
  }
}

// ============================================
// DEMO/FALLBACK FUNCTIONS
// ============================================

// Generate demo analysis when backend is not available
function generateDemoAnalysis() {
  return {
    contentScore: Math.floor(Math.random() * 30) + 60, // 60-90
    confidenceScore: Math.floor(Math.random() * 30) + 60,
    starMethodUsed: Math.random() > 0.5,
    fillerWordsCount: Math.floor(Math.random() * 15),
    speakingPace: Math.floor(Math.random() * 40) + 120, // 120-160 wpm
    strengths: [
      'Clear and structured response',
      'Good use of specific examples',
      'Confident delivery'
    ],
    improvements: [
      'Could provide more context about the situation',
      'Consider adding measurable results',
      'Reduce filler words'
    ],
    feedback: 'Your answer demonstrates good understanding of the question. To improve, focus on providing more specific metrics and outcomes in your examples. Practice reducing filler words by pausing briefly to collect your thoughts before speaking.',
    isDemo: true // Flag to indicate this is demo analysis
  };
}

// Installation handler
chrome.runtime.onInstalled.addListener(() => {
  console.log('Interview Prep Coach extension installed!');
  
  // Initialize storage
  chrome.storage.local.get(['practiceHistory'], (result) => {
    if (!result.practiceHistory) {
      chrome.storage.local.set({ practiceHistory: [] });
    }
  });
});
