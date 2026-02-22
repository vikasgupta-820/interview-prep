// DOM Elements
const homeView = document.getElementById('homeView');
const loadingView = document.getElementById('loadingView');
const questionsView = document.getElementById('questionsView');
const historyView = document.getElementById('historyView');

const jobDescriptionInput = document.getElementById('jobDescription');
const generateQuestionsBtn = document.getElementById('generateQuestionsBtn');
const startPracticeBtn = document.getElementById('startPracticeBtn');
const viewHistoryBtn = document.getElementById('viewHistoryBtn');
const backToHomeBtn = document.getElementById('backToHomeBtn');
const backFromHistoryBtn = document.getElementById('backFromHistoryBtn');

const questionsList = document.getElementById('questionsList');
const questionCount = document.getElementById('questionCount');
const historyList = document.getElementById('historyList');

// Current session data
let currentQuestions = [];
let currentJobDescription = '';

// View management
function showView(viewToShow) {
  [homeView, loadingView, questionsView, historyView].forEach(view => {
    view.classList.add('hidden');
  });
  viewToShow.classList.remove('hidden');
}

// Generate questions using AI (simulated for demo)
async function generateQuestions(jobDescription) {
  showView(loadingView);
  
  try {
    // Send message to background script to call AI API
    const response = await chrome.runtime.sendMessage({
      action: 'generateQuestions',
      jobDescription: jobDescription
    });
    
    if (response.success) {
      currentQuestions = response.questions;
      currentJobDescription = jobDescription;
      displayQuestions(response.questions);
      showView(questionsView);
    } else {
      alert('Error generating questions. Using demo questions instead.');
      // Fallback to demo questions
      currentQuestions = generateDemoQuestions(jobDescription);
      currentJobDescription = jobDescription;
      displayQuestions(currentQuestions);
      showView(questionsView);
    }
  } catch (error) {
    console.error('Error:', error);
    // Fallback to demo questions
    currentQuestions = generateDemoQuestions(jobDescription);
    currentJobDescription = jobDescription;
    displayQuestions(currentQuestions);
    showView(questionsView);
  }
}

// Demo questions generator (fallback when API is not configured)
function generateDemoQuestions(jobDescription) {
  const keywords = jobDescription.toLowerCase();
  const questions = [];
  
  // Add behavioral questions
  questions.push({
    question: "Tell me about a time when you faced a significant challenge at work and how you overcame it.",
    type: "behavioral",
    difficulty: "medium"
  });
  
  questions.push({
    question: "Describe a situation where you had to work with a difficult team member. How did you handle it?",
    type: "behavioral",
    difficulty: "medium"
  });
  
  questions.push({
    question: "Give me an example of a goal you set and how you achieved it.",
    type: "behavioral",
    difficulty: "easy"
  });
  
  // Add technical questions based on keywords
  if (keywords.includes('python') || keywords.includes('software') || keywords.includes('developer')) {
    questions.push({
      question: "Explain the difference between a list and a tuple in Python. When would you use each?",
      type: "technical",
      difficulty: "easy"
    });
    
    questions.push({
      question: "How would you optimize a slow database query?",
      type: "technical",
      difficulty: "hard"
    });
  }
  
  if (keywords.includes('react') || keywords.includes('frontend') || keywords.includes('javascript')) {
    questions.push({
      question: "What are React hooks and why are they useful?",
      type: "technical",
      difficulty: "medium"
    });
    
    questions.push({
      question: "How do you handle state management in a large React application?",
      type: "technical",
      difficulty: "hard"
    });
  }
  
  if (keywords.includes('manager') || keywords.includes('lead')) {
    questions.push({
      question: "How do you handle conflicts between team members?",
      type: "situational",
      difficulty: "medium"
    });
    
    questions.push({
      question: "Tell me about a time you had to give difficult feedback to an employee.",
      type: "behavioral",
      difficulty: "hard"
    });
  }
  
  // Add general situational questions
  questions.push({
    question: "How would you prioritize your work when you have multiple urgent tasks?",
    type: "situational",
    difficulty: "medium"
  });
  
  questions.push({
    question: "What would you do if you disagreed with your manager's decision?",
    type: "situational",
    difficulty: "medium"
  });
  
  questions.push({
    question: "Where do you see yourself in 5 years?",
    type: "behavioral",
    difficulty: "easy"
  });
  
  questions.push({
    question: "Why do you want to work for our company?",
    type: "behavioral",
    difficulty: "easy"
  });
  
  return questions.slice(0, 12); // Return max 12 questions
}

// Display generated questions
function displayQuestions(questions) {
  questionCount.textContent = `${questions.length} questions`;
  questionsList.innerHTML = '';
  
  questions.forEach((q, index) => {
    const questionItem = document.createElement('div');
    questionItem.className = 'question-item';
    questionItem.innerHTML = `
      <div class="question-type">
        ${q.type}
        <span class="difficulty ${q.difficulty}">${q.difficulty}</span>
      </div>
      <div class="question-text">${index + 1}. ${q.question}</div>
    `;
    questionsList.appendChild(questionItem);
  });
}

// Load and display history
async function loadHistory() {
  const result = await chrome.storage.local.get(['practiceHistory']);
  const history = result.practiceHistory || [];
  
  if (history.length === 0) {
    historyList.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📝</div>
        <div class="empty-state-text">No practice sessions yet. Start your first session!</div>
      </div>
    `;
    return;
  }
  
  historyList.innerHTML = '';
  history.reverse().forEach(session => {
    const historyItem = document.createElement('div');
    historyItem.className = 'history-item';
    historyItem.innerHTML = `
      <div class="history-date">${new Date(session.date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })}</div>
      <div class="history-title">${session.jobTitle || 'Interview Practice'}</div>
      <div class="history-stats">
        <div class="stat">
          <span class="stat-label">Questions:</span>
          <span class="stat-value">${session.totalQuestions}</span>
        </div>
        ${session.score ? `
          <div class="stat">
            <span class="stat-label">Score:</span>
            <span class="stat-value">${session.score}/100</span>
          </div>
        ` : ''}
      </div>
    `;
    
    historyItem.addEventListener('click', () => {
      // Open dashboard with this session
      chrome.windows.create({
        url: `dashboard/dashboard.html?sessionId=${session.id}`,
        type: 'popup',
        width: 1000,
        height: 700
      });
    });
    
    historyList.appendChild(historyItem);
  });
}

// Event Listeners
generateQuestionsBtn.addEventListener('click', () => {
  const jobDescription = jobDescriptionInput.value.trim();
  
  if (!jobDescription) {
    alert('Please paste a job description first!');
    return;
  }
  
  if (jobDescription.length < 50) {
    alert('Please provide a more detailed job description (at least 50 characters).');
    return;
  }
  
  generateQuestions(jobDescription);
});

startPracticeBtn.addEventListener('click', () => {
  // Save current session and open recorder
  const sessionId = Date.now().toString();
  const sessionData = {
    id: sessionId,
    jobDescription: currentJobDescription,
    questions: currentQuestions,
    date: new Date().toISOString(),
    totalQuestions: currentQuestions.length,
    jobTitle: extractJobTitle(currentJobDescription)
  };
  
  chrome.storage.local.get(['practiceHistory'], (result) => {
    const history = result.practiceHistory || [];
    history.push(sessionData);
    chrome.storage.local.set({ practiceHistory: history });
  });
  
  // Open recorder in new window
  chrome.windows.create({
    url: `recorder/recorder.html?sessionId=${sessionId}`,
    type: 'popup',
    width: 1200,
    height: 800
  });
  
  // Close popup
  window.close();
});

viewHistoryBtn.addEventListener('click', () => {
  loadHistory();
  showView(historyView);
});

backToHomeBtn.addEventListener('click', () => {
  showView(homeView);
  jobDescriptionInput.value = '';
  currentQuestions = [];
  currentJobDescription = '';
});

backFromHistoryBtn.addEventListener('click', () => {
  showView(homeView);
});

// Helper function to extract job title
function extractJobTitle(jobDescription) {
  const lines = jobDescription.split('\n');
  const firstLine = lines[0].trim();
  
  // Try to extract job title from first line
  if (firstLine.length > 0 && firstLine.length < 100) {
    return firstLine;
  }
  
  // Look for common patterns
  const titleMatch = jobDescription.match(/(?:position|role|job title):\s*([^\n]+)/i);
  if (titleMatch) {
    return titleMatch[1].trim();
  }
  
  return 'Interview Practice';
}

// Initialize
showView(homeView);
