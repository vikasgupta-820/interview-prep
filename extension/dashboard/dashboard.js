// Get session ID from URL
const urlParams = new URLSearchParams(window.location.search);
const sessionId = urlParams.get('sessionId');

// DOM Elements
const sessionDate = document.getElementById('sessionDate');
const overallScore = document.getElementById('overallScore');
const questionsList = document.getElementById('questionsList');
const summaryView = document.getElementById('summaryView');
const questionDetailView = document.getElementById('questionDetailView');
const backToSummaryBtn = document.getElementById('backToSummaryBtn');

// Summary elements
const totalQuestions = document.getElementById('totalQuestions');
const avgDuration = document.getElementById('avgDuration');
const avgFillerWords = document.getElementById('avgFillerWords');
const starMethodCount = document.getElementById('starMethodCount');
const topStrengths = document.getElementById('topStrengths');
const topImprovements = document.getElementById('topImprovements');
const performanceChart = document.getElementById('performanceChart');

// Detail elements
const detailQuestionType = document.getElementById('detailQuestionType');
const detailDifficulty = document.getElementById('detailDifficulty');
const detailQuestionText = document.getElementById('detailQuestionText');
const playbackVideo = document.getElementById('playbackVideo');
const contentScoreBar = document.getElementById('contentScoreBar');
const contentScoreValue = document.getElementById('contentScoreValue');
const confidenceScoreBar = document.getElementById('confidenceScoreBar');
const confidenceScoreValue = document.getElementById('confidenceScoreValue');
const detailStrengths = document.getElementById('detailStrengths');
const detailImprovements = document.getElementById('detailImprovements');
const detailFeedback = document.getElementById('detailFeedback');
const speakingPaceValue = document.getElementById('speakingPaceValue');
const fillerWordsValue = document.getElementById('fillerWordsValue');
const durationValue = document.getElementById('durationValue');
const starMethodValue = document.getElementById('starMethodValue');
const debugBtn = document.getElementById('debugBtn');

// State
let sessionData = null;
let currentView = 'summary';

// Debug button handler
debugBtn.addEventListener('click', async () => {
  console.log('🐛 ========== DEBUG INFO ==========');
  console.log('Session ID:', sessionId);
  console.log('Session Data:', sessionData);
  
  const result = await chrome.storage.local.get(['practiceHistory']);
  console.log('All Sessions:', result.practiceHistory);
  
  const currentSession = result.practiceHistory?.find(s => s.id === sessionId);
  console.log('Current Session from Storage:', currentSession);
  
  if (currentSession) {
    console.log('Has analyses?', !!currentSession.analyses);
    console.log('Analyses count:', currentSession.analyses?.length || 0);
    console.log('Analyses:', currentSession.analyses);
    console.log('Has recordings?', !!currentSession.recordings);
    console.log('Recordings count:', currentSession.recordings?.length || 0);
    console.log('Score:', currentSession.score);
    console.log('Completed:', currentSession.completed);
  }
  
  alert('Debug info logged to console (press F12 to view)');
  console.log('========== END DEBUG INFO ==========');
});

// Load session data
async function loadSession() {
  console.log('📊 Loading session:', sessionId);
  
  // Try loading with a retry mechanism (in case data is still being saved)
  let attempts = 0;
  let loadedSession = null;
  
  while (attempts < 3 && (!loadedSession?.analyses || loadedSession.analyses.length === 0)) {
    attempts++;
    console.log(`📂 Load attempt ${attempts}/3...`);
    
    const result = await chrome.storage.local.get(['practiceHistory']);
    const history = result.practiceHistory || [];
    loadedSession = history.find(s => s.id === sessionId);
    
    console.log('📝 Session data loaded:', {
      found: !!loadedSession,
      hasAnalyses: !!loadedSession?.analyses,
      analysesCount: loadedSession?.analyses?.length || 0,
      score: loadedSession?.score,
      completed: loadedSession?.completed
    });
    
    if (loadedSession?.analyses && loadedSession.analyses.length > 0) {
      console.log('✅ Data loaded successfully!');
      break;
    }
    
    if (attempts < 3) {
      console.log('⏳ Data not ready, waiting 500ms and retrying...');
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }
  
  sessionData = loadedSession;
  
  if (!sessionData) {
    console.error('❌ Session not found after 3 attempts!');
    alert('Session not found!');
    window.close();
    return;
  }
  
  // Check if session has been analyzed
  if (!sessionData.analyses || sessionData.analyses.length === 0) {
    console.warn('⚠️ No analyses found for this session after 3 attempts');
    console.log('Session details:', {
      id: sessionData.id,
      completed: sessionData.completed,
      recordingsCount: sessionData.recordings?.length || 0,
      analysesCount: sessionData.analyses?.length || 0
    });
    
    if (!sessionData.completed) {
      alert('This session is not yet complete. Please finish all questions first.');
      window.close();
      return;
    } else {
      console.error('❌ Session is marked complete but has no analyses!');
      console.log('Full session data:', sessionData);
      alert('Analysis data is missing. This may be due to:\n1. Speech recognition not working\n2. Backend not running\n3. Data save error\n\nCheck the console (F12) for details.');
    }
  }
  
  displaySummary();
  buildQuestionNav();
}

// Display summary view
function displaySummary() {
  const analyses = sessionData.analyses || [];
  
  console.log('📊 Displaying summary for', analyses.length, 'analyses');
  
  // Set header info
  const date = new Date(sessionData.completedDate || sessionData.date);
  sessionDate.textContent = date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
  
  overallScore.textContent = sessionData.score || '--';
  
  // Show message if no analyses
  if (analyses.length === 0) {
    totalQuestions.textContent = '0';
    avgDuration.textContent = '--';
    avgFillerWords.textContent = '--';
    starMethodCount.textContent = '--';
    
    topStrengths.innerHTML = '<li style="color: #999;">No analysis available yet. The session may still be processing.</li>';
    topImprovements.innerHTML = '<li style="color: #999;">Complete the practice session to see detailed feedback.</li>';
    
    performanceChart.innerHTML = '<p style="text-align: center; color: #999; padding: 40px;">No data available</p>';
    return;
  }
  
  // Calculate summary stats
  totalQuestions.textContent = analyses.length;
  
  console.log('Analyses:', analyses);
  
  if (analyses.length > 0) {
    // Average duration
    const avgDur = analyses.reduce((sum, a) => sum + (a.duration || 0), 0) / analyses.length;
    avgDuration.textContent = formatDuration(avgDur);
    
    // Average filler words
    const avgFiller = analyses.reduce((sum, a) => sum + (a.fillerWordsCount || 0), 0) / analyses.length;
    avgFillerWords.textContent = Math.round(avgFiller);
    
    // STAR method count
    const starCount = analyses.filter(a => a.starMethodUsed).length;
    starMethodCount.textContent = `${starCount}/${analyses.length}`;
    
    // Collect all strengths and improvements
    const allStrengths = {};
    const allImprovements = {};
    
    analyses.forEach(a => {
      (a.strengths || []).forEach(s => {
        allStrengths[s] = (allStrengths[s] || 0) + 1;
      });
      (a.improvements || []).forEach(i => {
        allImprovements[i] = (allImprovements[i] || 0) + 1;
      });
    });
    
    // Display top strengths
    topStrengths.innerHTML = '';
    const strengthEntries = Object.entries(allStrengths);
    if (strengthEntries.length > 0) {
      strengthEntries
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .forEach(([strength, count]) => {
          const li = document.createElement('li');
          li.textContent = `${strength} (${count}x)`;
          topStrengths.appendChild(li);
        });
    } else {
      topStrengths.innerHTML = '<li style="color: #999;">No strengths identified</li>';
    }
    
    // Display top improvements
    topImprovements.innerHTML = '';
    const improvementEntries = Object.entries(allImprovements);
    if (improvementEntries.length > 0) {
      improvementEntries
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .forEach(([improvement, count]) => {
          const li = document.createElement('li');
          li.textContent = `${improvement} (${count}x)`;
          topImprovements.appendChild(li);
        });
    } else {
      topImprovements.innerHTML = '<li style="color: #999;">No improvements suggested</li>';
    }
    
    // Build performance chart
    buildPerformanceChart(analyses);
  }
}

// Build performance chart
function buildPerformanceChart(analyses) {
  performanceChart.innerHTML = '';
  
  const maxScore = 100;
  
  analyses.forEach((analysis, index) => {
    const bar = document.createElement('div');
    bar.className = 'chart-bar';
    const height = (analysis.contentScore / maxScore) * 200;
    bar.style.height = `${height}px`;
    
    const label = document.createElement('div');
    label.className = 'chart-bar-label';
    label.textContent = `Q${index + 1}`;
    
    const value = document.createElement('div');
    value.className = 'chart-bar-value';
    value.textContent = analysis.contentScore;
    
    bar.appendChild(label);
    bar.appendChild(value);
    
    bar.addEventListener('click', () => {
      showQuestionDetail(index);
    });
    
    performanceChart.appendChild(bar);
  });
}

// Build question navigation
function buildQuestionNav() {
  questionsList.innerHTML = '';
  
  sessionData.questions.forEach((question, index) => {
    const analysis = sessionData.analyses ? sessionData.analyses[index] : null;
    
    const navItem = document.createElement('div');
    navItem.className = 'question-nav-item';
    navItem.dataset.questionIndex = index;
    
    const score = analysis ? analysis.contentScore : null;
    let scoreBadgeClass = 'medium';
    if (score >= 80) scoreBadgeClass = 'high';
    else if (score < 60) scoreBadgeClass = 'low';
    
    navItem.innerHTML = `
      <div class="question-nav-number">Question ${index + 1}</div>
      <div class="question-nav-text">${question.question}</div>
      ${score ? `
        <div class="question-nav-score">
          <span class="score-badge ${scoreBadgeClass}">${score}/100</span>
        </div>
      ` : ''}
    `;
    
    navItem.addEventListener('click', () => {
      showQuestionDetail(index);
    });
    
    questionsList.appendChild(navItem);
  });
}

// Show question detail view
function showQuestionDetail(questionIndex) {
  const question = sessionData.questions[questionIndex];
  const analysis = sessionData.analyses ? sessionData.analyses[questionIndex] : null;
  const recording = sessionData.recordings ? sessionData.recordings[questionIndex] : null;
  
  if (!analysis) {
    alert('No analysis available for this question');
    return;
  }
  
  // Update active state in nav
  document.querySelectorAll('.question-nav-item').forEach((item, idx) => {
    if (idx === questionIndex) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });
  
  // Populate detail view
  detailQuestionType.textContent = question.type.toUpperCase();
  detailDifficulty.textContent = question.difficulty;
  detailDifficulty.className = `difficulty ${question.difficulty}`;
  detailQuestionText.textContent = question.question;
  
  // Set video source if available
  if (recording && recording.videoData) {
    playbackVideo.src = recording.videoData;
  } else {
    playbackVideo.style.display = 'none';
  }
  
  // Score bars
  contentScoreValue.textContent = analysis.contentScore;
  contentScoreBar.style.width = `${analysis.contentScore}%`;
  
  confidenceScoreValue.textContent = analysis.confidenceScore;
  confidenceScoreBar.style.width = `${analysis.confidenceScore}%`;
  
  // Strengths
  detailStrengths.innerHTML = '';
  (analysis.strengths || []).forEach(strength => {
    const li = document.createElement('li');
    li.textContent = strength;
    detailStrengths.appendChild(li);
  });
  
  // Improvements
  detailImprovements.innerHTML = '';
  (analysis.improvements || []).forEach(improvement => {
    const li = document.createElement('li');
    li.textContent = improvement;
    detailImprovements.appendChild(li);
  });
  
  // Feedback
  detailFeedback.textContent = analysis.feedback || 'No detailed feedback available.';
  
  // Metrics
  speakingPaceValue.textContent = `${analysis.speakingPace || 0} WPM`;
  fillerWordsValue.textContent = analysis.fillerWordsCount || 0;
  durationValue.textContent = formatDuration(analysis.duration || 0);
  starMethodValue.textContent = analysis.starMethodUsed ? 'Yes ✓' : 'No ✗';
  
  // Switch views
  summaryView.classList.add('hidden');
  questionDetailView.classList.remove('hidden');
  currentView = 'detail';
}

// Show summary view
function showSummaryView() {
  questionDetailView.classList.add('hidden');
  summaryView.classList.remove('hidden');
  currentView = 'summary';
  
  // Clear active state
  document.querySelectorAll('.question-nav-item').forEach(item => {
    item.classList.remove('active');
  });
}

// Format duration (milliseconds to MM:SS)
function formatDuration(ms) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

// Event Listeners
backToSummaryBtn.addEventListener('click', showSummaryView);

// Initialize
loadSession();
