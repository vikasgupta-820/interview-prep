// Get session ID from URL
const urlParams = new URLSearchParams(window.location.search);
const sessionId = urlParams.get('sessionId');

// DOM Elements
const videoPreview = document.getElementById('videoPreview');
const recordingIndicator = document.getElementById('recordingIndicator');
const speechIndicator = document.getElementById('speechIndicator');
const recordingTime = document.getElementById('recordingTime');
const wordCount = document.getElementById('wordCount');
const currentQuestionNum = document.getElementById('currentQuestionNum');
const totalQuestions = document.getElementById('totalQuestions');
const progressFill = document.getElementById('progressFill');
const questionType = document.getElementById('questionType');
const questionDifficulty = document.getElementById('questionDifficulty');
const questionText = document.getElementById('questionText');
const answerTimer = document.getElementById('answerTimer');
const startRecordingBtn = document.getElementById('startRecordingBtn');
const stopRecordingBtn = document.getElementById('stopRecordingBtn');
const nextQuestionBtn = document.getElementById('nextQuestionBtn');
const finishSessionBtn = document.getElementById('finishSessionBtn');
const completionModal = document.getElementById('completionModal');
const toggleCameraBtn = document.getElementById('toggleCameraBtn');
const toggleMicBtn = document.getElementById('toggleMicBtn');

// State
let sessionData = null;
let currentQuestionIndex = 0;
let mediaRecorder = null;
let recordedChunks = [];
let stream = null;
let recordingStartTime = null;
let timerInterval = null;
let answerStartTime = null;
let answerTimerInterval = null;
let cameraEnabled = true;
let micEnabled = true;

// Recording state for each question
let questionRecordings = [];

// Speech recognition for live transcription
let recognition = null;
let currentTranscript = '';

// Load session data
async function loadSession() {
  const result = await chrome.storage.local.get(['practiceHistory']);
  const history = result.practiceHistory || [];
  sessionData = history.find(s => s.id === sessionId);
  
  if (!sessionData) {
    alert('Session not found!');
    window.close();
    return;
  }
  
  totalQuestions.textContent = sessionData.questions.length;
  questionRecordings = new Array(sessionData.questions.length).fill(null);
  
  displayQuestion(0);
  initCamera();
}

// Initialize camera
async function initCamera() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 1280, height: 720 },
      audio: true
    });
    videoPreview.srcObject = stream;
  } catch (error) {
    console.error('Error accessing camera:', error);
    alert('Could not access camera/microphone. Please check permissions.');
  }
}

// Display question
function displayQuestion(index) {
  const question = sessionData.questions[index];
  currentQuestionIndex = index;
  currentQuestionNum.textContent = index + 1;
  
  questionType.textContent = question.type.toUpperCase();
  questionText.textContent = question.question;
  
  // Update difficulty badge
  questionDifficulty.textContent = question.difficulty;
  questionDifficulty.className = `difficulty ${question.difficulty}`;
  
  // Update progress bar
  const progress = ((index + 1) / sessionData.questions.length) * 100;
  progressFill.style.width = `${progress}%`;
  
  // Reset UI
  resetRecordingUI();
  
  // Check if this question was already answered
  if (questionRecordings[index]) {
    showNextQuestionButton();
  }
}

// Reset recording UI
function resetRecordingUI() {
  startRecordingBtn.classList.remove('hidden');
  stopRecordingBtn.classList.add('hidden');
  nextQuestionBtn.classList.add('hidden');
  finishSessionBtn.classList.add('hidden');
  recordingIndicator.classList.add('hidden');
  answerTimer.textContent = '0:00';
  
  if (timerInterval) {
    clearInterval(timerInterval);
  }
  if (answerTimerInterval) {
    clearInterval(answerTimerInterval);
  }
}

// Show next question button
function showNextQuestionButton() {
  startRecordingBtn.classList.add('hidden');
  stopRecordingBtn.classList.add('hidden');
  
  if (currentQuestionIndex < sessionData.questions.length - 1) {
    nextQuestionBtn.classList.remove('hidden');
  } else {
    finishSessionBtn.classList.remove('hidden');
  }
}

// Start recording
async function startRecording() {
  if (!stream) {
    alert('Camera not initialized');
    return;
  }
  
  recordedChunks = [];
  currentTranscript = '';
  recordingStartTime = Date.now();
  answerStartTime = Date.now();
  
  // Set up MediaRecorder for video
  mediaRecorder = new MediaRecorder(stream, {
    mimeType: 'video/webm;codecs=vp9'
  });
  
  mediaRecorder.ondataavailable = (event) => {
    if (event.data.size > 0) {
      recordedChunks.push(event.data);
    }
  };
  
  mediaRecorder.onstop = async () => {
    const blob = new Blob(recordedChunks, { type: 'video/webm' });
    await saveRecording(blob, currentTranscript);
    showNextQuestionButton();
  };
  
  mediaRecorder.start();
  
  // Start speech recognition for transcription
  startSpeechRecognition();
  
  // Update UI
  startRecordingBtn.classList.add('hidden');
  stopRecordingBtn.classList.remove('hidden');
  recordingIndicator.classList.remove('hidden');
  
  // Start timers
  startTimers();
  
  // Check if speech is being captured after 10 seconds
  setTimeout(() => {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      const words = currentTranscript.trim().split(/\s+/).filter(w => w.length > 0);
      if (words.length === 0) {
        console.warn('⚠️ WARNING: No speech captured after 10 seconds!');
        console.warn('   Speech recognition may not be working!');
        console.warn('   Check: 1) Blue "Listening..." badge visible?, 2) Microphone permissions?, 3) Speaking aloud?');
        
        // Flash a warning in the UI
        if (speechIndicator && !speechIndicator.classList.contains('hidden')) {
          speechIndicator.style.background = 'rgba(255, 68, 68, 0.95)';
          speechIndicator.querySelector('.speech-text').textContent = '⚠️ No speech detected!';
          setTimeout(() => {
            speechIndicator.style.background = 'rgba(102, 126, 234, 0.95)';
            speechIndicator.querySelector('.speech-text').textContent = 'Listening...';
          }, 3000);
        }
      }
    }
  }, 10000); // Check after 10 seconds
}

// Start speech recognition for live transcription
function startSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  
  if (!SpeechRecognition) {
    console.warn('⚠️ Speech recognition not supported in this browser');
    alert('Speech recognition is not supported in your browser. Your answer will be analyzed based on duration only. For best results, use Chrome.');
    return;
  }
  
  recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = 'en-US';
  recognition.maxAlternatives = 1;
  
  recognition.onstart = () => {
    console.log('✅ Speech recognition started successfully');
    if (speechIndicator) {
      speechIndicator.classList.remove('hidden');
    }
  };
  
  recognition.onresult = (event) => {
    let interimTranscript = '';
    let finalTranscript = '';
    
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalTranscript += transcript + ' ';
        console.log('🎤 Final transcript:', transcript);
      } else {
        interimTranscript += transcript;
      }
    }
    
    if (finalTranscript) {
      currentTranscript += finalTranscript;
      console.log('📝 Total transcript so far:', currentTranscript.substring(0, 100) + '...');
      
      // Update word count display
      const words = currentTranscript.trim().split(/\s+/).filter(w => w.length > 0);
      if (wordCount) {
        wordCount.textContent = `${words.length} words`;
      }
    }
  };
  
  recognition.onerror = (event) => {
    console.error('❌ Speech recognition error:', event.error);
    if (event.error === 'no-speech') {
      console.warn('⚠️ No speech detected - make sure you\'re speaking into the microphone');
    } else if (event.error === 'not-allowed') {
      alert('Microphone access denied. Please allow microphone access and try again.');
    } else if (event.error === 'network') {
      console.warn('⚠️ Network error - speech recognition needs internet connection');
    }
  };
  
  recognition.onend = () => {
    console.log('🛑 Speech recognition ended');
    console.log(`Final transcript length: ${currentTranscript.length} characters`);
  };
  
  try {
    recognition.start();
    console.log('🎙️ Attempting to start speech recognition...');
  } catch (error) {
    console.error('❌ Failed to start speech recognition:', error);
    alert('Could not start speech recognition: ' + error.message);
  }
}

// Stop recording
function stopRecording() {
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    mediaRecorder.stop();
    stopTimers();
    
    // Hide speech indicator
    if (speechIndicator) {
      speechIndicator.classList.add('hidden');
    }
    
    // Stop speech recognition
    if (recognition) {
      recognition.stop();
      recognition = null;
    }
    
    console.log(`🛑 Recording stopped. Total transcript: "${currentTranscript}"`);
    console.log(`📊 Word count: ${currentTranscript.split(/\s+/).filter(w => w.length > 0).length}`);
  }
}

// Start timers
function startTimers() {
  timerInterval = setInterval(() => {
    const elapsed = Date.now() - recordingStartTime;
    recordingTime.textContent = formatTime(elapsed);
  }, 100);
  
  answerTimerInterval = setInterval(() => {
    const elapsed = Date.now() - answerStartTime;
    answerTimer.textContent = formatTime(elapsed);
  }, 100);
}

// Stop timers
function stopTimers() {
  if (timerInterval) {
    clearInterval(timerInterval);
  }
  if (answerTimerInterval) {
    clearInterval(answerTimerInterval);
  }
}

// Format time (milliseconds to MM:SS)
function formatTime(ms) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

// Save recording
async function saveRecording(blob, transcript) {
  // Convert blob to base64 for storage
  const reader = new FileReader();
  reader.readAsDataURL(blob);
  
  reader.onloadend = async () => {
    const base64data = reader.result;
    const duration = Date.now() - answerStartTime;
    
    questionRecordings[currentQuestionIndex] = {
      questionId: currentQuestionIndex,
      question: sessionData.questions[currentQuestionIndex].question,
      questionType: sessionData.questions[currentQuestionIndex].type,
      videoData: base64data,
      transcript: transcript || '',
      duration: duration,
      timestamp: new Date().toISOString()
    };
    
    console.log(`Saved recording for question ${currentQuestionIndex + 1}`);
    console.log(`Transcript: ${transcript || '(no speech detected)'}`);
    
    // Update session in storage
    const result = await chrome.storage.local.get(['practiceHistory']);
    const history = result.practiceHistory || [];
    const sessionIndex = history.findIndex(s => s.id === sessionId);
    
    if (sessionIndex !== -1) {
      history[sessionIndex].recordings = questionRecordings.filter(r => r !== null);
      await chrome.storage.local.set({ practiceHistory: history });
    }
  };
}

// Toggle camera
function toggleCamera() {
  const videoTrack = stream.getVideoTracks()[0];
  cameraEnabled = !cameraEnabled;
  videoTrack.enabled = cameraEnabled;
  
  toggleCameraBtn.style.opacity = cameraEnabled ? '1' : '0.5';
  
  if (!cameraEnabled) {
    videoPreview.style.background = '#000';
  }
}

// Toggle microphone
function toggleMic() {
  const audioTrack = stream.getAudioTracks()[0];
  micEnabled = !micEnabled;
  audioTrack.enabled = micEnabled;
  
  toggleMicBtn.style.opacity = micEnabled ? '1' : '0.5';
}

// Next question
function nextQuestion() {
  if (currentQuestionIndex < sessionData.questions.length - 1) {
    displayQuestion(currentQuestionIndex + 1);
  }
}

// Finish session
async function finishSession() {
  console.log('🏁 Finishing session...');
  console.log('📊 Total recordings:', questionRecordings.filter(r => r !== null).length);
  
  completionModal.classList.remove('hidden');
  
  try {
    // Analyze all recordings and wait for completion
    console.log('🤖 Starting AI analysis...');
    await analyzeRecordings();
    console.log('✅ Analysis complete!');
    
    // IMPORTANT: Wait a moment to ensure storage write is complete
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Verify data was saved before opening dashboard
    const verification = await chrome.storage.local.get(['practiceHistory']);
    const savedSession = verification.practiceHistory.find(s => s.id === sessionId);
    
    console.log('🔍 Final verification before opening dashboard:');
    console.log('  - Session found:', !!savedSession);
    console.log('  - Has analyses:', !!savedSession?.analyses);
    console.log('  - Analyses count:', savedSession?.analyses?.length || 0);
    console.log('  - Score:', savedSession?.score);
    console.log('  - Completed:', savedSession?.completed);
    
    if (!savedSession?.analyses || savedSession.analyses.length === 0) {
      console.error('❌ ERROR: No analyses were saved!');
      console.error('Session data:', savedSession);
      alert('Error: Analysis data was not saved properly. Check the console for details.');
      return;
    }
    
    // Wait 1 second then open dashboard
    console.log('📈 Opening dashboard in 1 second...');
    setTimeout(() => {
      chrome.windows.create({
        url: `dashboard/dashboard.html?sessionId=${sessionId}`,
        type: 'popup',
        width: 1000,
        height: 700
      });
      window.close();
    }, 1000);
    
  } catch (error) {
    console.error('❌ Error during analysis:', error);
    alert('Error analyzing recordings: ' + error.message);
  }
}

// Analyze recordings with AI
async function analyzeRecordings() {
  const recordings = questionRecordings.filter(r => r !== null);
  const analyses = [];
  
  console.log('🔍 ========== STARTING ANALYSIS ==========');
  console.log('📊 Total recordings to analyze:', recordings.length);
  console.log('📝 Recordings data:', recordings.map(r => ({
    questionId: r.questionId,
    hasTranscript: !!r.transcript,
    transcriptLength: r.transcript?.length || 0,
    transcript: r.transcript?.substring(0, 50) + '...'
  })));
  
  for (let i = 0; i < recordings.length; i++) {
    const recording = recordings[i];
    const question = sessionData.questions[recording.questionId];
    
    console.log(`\n🔍 Analyzing answer ${i + 1}/${recordings.length}...`);
    console.log('Question:', question.question.substring(0, 50) + '...');
    
    const transcript = recording.transcript || '';
    console.log('Transcript length:', transcript.length, 'characters');
    console.log('Transcript content:', transcript);
    console.log('Transcript preview:', transcript.substring(0, 100));
    
    // STRICT CHECK: Only analyze if we have actual speech content
    // Empty, very short, or placeholder transcripts = no speech detected
    const hasRealSpeech = transcript && 
                          transcript.trim().length > 0 && 
                          transcript.toLowerCase() !== 'no speech detected' &&
                          !transcript.startsWith('[') && // Not a placeholder message
                          transcript.split(/\s+/).filter(w => w.length > 0).length >= 3; // At least 3 words
    
    if (!hasRealSpeech) {
      console.warn('❌ NO REAL SPEECH DETECTED - transcript is empty or too short');
      console.warn('   This means speech recognition did NOT work!');
      console.warn('   Creating zero-score analysis...');
      
      // If no speech detected, create a clear zero-score analysis
      const noSpeechAnalysis = {
        questionId: recording.questionId,
        contentScore: 0,
        confidenceScore: 0,
        starMethodUsed: false,
        fillerWordsCount: 0,
        speakingPace: 0,
        duration: recording.duration,
        strengths: [],
        improvements: [
          'No speech detected',
          'Please check your microphone permissions',
          'Ensure you speak clearly during recording',
          'Look for the blue "Listening..." badge when recording'
        ],
        feedback: '⚠️ NO SPEECH WAS DETECTED in this recording. Your microphone may not be working, or speech recognition failed. Before your next attempt: 1) Check microphone permissions in Chrome, 2) Test your mic in another app, 3) Make sure the blue "Listening..." badge appears when you start recording.',
        noSpeechDetected: true
      };
      console.log('📊 Adding no-speech analysis:', noSpeechAnalysis);
      analyses.push(noSpeechAnalysis);
      continue;
    }
    
    console.log('✅ Real speech detected! Sending to AI for analysis...');
    
    // Send transcript to AI for analysis
    try {
      console.log('🤖 Sending to AI for analysis...');
      console.log('Request data:', {
        question: question.question.substring(0, 50) + '...',
        transcriptLength: transcript.length,
        questionType: question.type
      });
      
      const response = await chrome.runtime.sendMessage({
        action: 'analyzeAnswer',
        question: question.question,
        transcript: transcript,
        questionType: question.type
      });
      
      console.log('📨 AI Response received:', response);
      
      if (response.success) {
        const analysis = {
          ...response.analysis,
          questionId: recording.questionId,
          duration: recording.duration,
          transcript: transcript
        };
        console.log('✅ AI analysis complete for question', i + 1, ':', analysis);
        analyses.push(analysis);
      } else {
        // If AI analysis fails, use basic metrics from transcript
        console.warn('⚠️ AI analysis failed, using basic analysis');
        const basicAnalysis = analyzeTranscriptBasic(transcript, recording, question);
        console.log('📊 Basic analysis:', basicAnalysis);
        analyses.push(basicAnalysis);
      }
    } catch (error) {
      console.error('❌ Error analyzing answer:', error);
      // Fallback to basic analysis
      const basicAnalysis = analyzeTranscriptBasic(transcript, recording, question);
      console.log('📊 Fallback to basic analysis:', basicAnalysis);
      analyses.push(basicAnalysis);
    }
  }
  
  console.log('\n✅ ========== ANALYSIS COMPLETE ==========');
  console.log('📊 Total analyses created:', analyses.length);
  console.log('📈 Analyses summary:', analyses.map(a => ({
    questionId: a.questionId,
    contentScore: a.contentScore,
    confidenceScore: a.confidenceScore,
    hasTranscript: !!a.transcript,
    noSpeechDetected: a.noSpeechDetected
  })));
  
  // Save analyses to session
  console.log('💾 Saving analyses to storage...');
  const result = await chrome.storage.local.get(['practiceHistory']);
  const history = result.practiceHistory || [];
  const sessionIndex = history.findIndex(s => s.id === sessionId);
  
  console.log('📂 Current history length:', history.length);
  console.log('📍 Session index:', sessionIndex);
  
  if (sessionIndex !== -1) {
    history[sessionIndex].analyses = analyses;
    
    // Calculate overall score
    const avgScore = analyses.reduce((sum, a) => sum + a.contentScore, 0) / analyses.length;
    history[sessionIndex].score = Math.round(avgScore);
    history[sessionIndex].completed = true;
    history[sessionIndex].completedDate = new Date().toISOString();
    
    console.log('💾 Updated session data:', {
      id: history[sessionIndex].id,
      score: history[sessionIndex].score,
      completed: history[sessionIndex].completed,
      analysesCount: history[sessionIndex].analyses.length
    });
    
    await chrome.storage.local.set({ practiceHistory: history });
    console.log('✅ Saved to storage successfully!');
    
    // Verify save
    const verification = await chrome.storage.local.get(['practiceHistory']);
    const savedSession = verification.practiceHistory.find(s => s.id === sessionId);
    console.log('🔍 Verification - Session retrieved from storage:', {
      hasAnalyses: !!savedSession?.analyses,
      analysesCount: savedSession?.analyses?.length || 0,
      score: savedSession?.score
    });
  } else {
    console.error('❌ Session not found in history! Session ID:', sessionId);
    console.log('Available session IDs:', history.map(s => s.id));
  }
  
  console.log('========== END ANALYSIS ==========\n');
}

// Basic analysis from transcript (fallback when AI is unavailable)
function analyzeTranscriptBasic(transcript, recording, question) {
  const words = transcript.split(/\s+/).filter(w => w.length > 0);
  const wordCount = words.length;
  const duration = recording.duration / 1000; // Convert to seconds
  const wpm = Math.round((wordCount / duration) * 60);
  
  // Count filler words
  const fillerWords = ['um', 'uh', 'like', 'you know', 'basically', 'actually', 'literally', 'sort of', 'kind of'];
  let fillerCount = 0;
  const lowerTranscript = transcript.toLowerCase();
  fillerWords.forEach(filler => {
    const matches = lowerTranscript.match(new RegExp(`\\b${filler}\\b`, 'g'));
    if (matches) fillerCount += matches.length;
  });
  
  // Basic scoring based on actual content
  let contentScore = 30; // Base score
  if (wordCount > 50) contentScore += 15;
  if (wordCount > 100) contentScore += 15;
  if (wordCount > 150) contentScore += 10;
  if (wordCount > 200) contentScore += 5;
  if (duration > 30 && duration < 150) contentScore += 10; // Good length
  
  // Penalty for too short or too long
  if (duration < 20) contentScore -= 20;
  if (duration > 180) contentScore -= 10;
  
  // Check for STAR method keywords
  const starKeywords = ['situation', 'task', 'action', 'result', 'when', 'challenge', 'achieved', 'outcome'];
  const starMatches = starKeywords.filter(keyword => lowerTranscript.includes(keyword)).length;
  const hasStarMethod = starMatches >= 3;
  if (hasStarMethod) contentScore += 10;
  
  return {
    questionId: recording.questionId,
    contentScore: Math.min(Math.max(contentScore, 0), 95),
    confidenceScore: Math.max(30, Math.min(85 - (fillerCount * 4), 90)),
    starMethodUsed: hasStarMethod,
    fillerWordsCount: fillerCount,
    speakingPace: wpm,
    duration: recording.duration,
    transcript: transcript,
    strengths: [
      wordCount > 120 ? 'Provided comprehensive answer with good detail' : wordCount > 60 ? 'Gave a solid response' : 'Kept answer concise',
      fillerCount < 5 ? 'Spoke clearly with minimal filler words' : fillerCount < 10 ? 'Generally clear communication' : 'Communicated your thoughts',
      wpm >= 120 && wpm <= 160 ? 'Good speaking pace' : 'Spoke at your natural pace'
    ],
    improvements: [
      wordCount < 75 ? 'Provide more specific examples and details in your answer' : null,
      fillerCount > 8 ? 'Try to reduce filler words (um, uh, like) - pause instead' : null,
      !hasStarMethod && question.type === 'behavioral' ? 'Use STAR method: Situation, Task, Action, Result' : null,
      wpm < 100 ? 'Try speaking a bit faster - aim for 120-150 words per minute' : null,
      wpm > 180 ? 'Slow down your speaking pace for better clarity' : null,
      duration < 25 ? 'Elaborate more on your examples' : null
    ].filter(i => i !== null),
    feedback: `You spoke for ${Math.floor(duration)} seconds with ${wordCount} words (${wpm} WPM). ${
      fillerCount > 8 ? 'Work on reducing filler words by pausing to collect your thoughts. ' : ''
    }${
      wordCount < 75 ? 'Try to provide more specific examples and measurable outcomes. ' : ''
    }${
      !hasStarMethod && question.type === 'behavioral' ? 'For behavioral questions, structure your answer using STAR method. ' : ''
    }${
      contentScore < 60 ? 'Practice expanding your answers with more detail and specific examples.' : 'Keep practicing to refine your delivery!'
    }`,
    basicAnalysis: true
  };
}

// Event Listeners
startRecordingBtn.addEventListener('click', startRecording);
stopRecordingBtn.addEventListener('click', stopRecording);
nextQuestionBtn.addEventListener('click', nextQuestion);
finishSessionBtn.addEventListener('click', finishSession);
toggleCameraBtn.addEventListener('click', toggleCamera);
toggleMicBtn.addEventListener('click', toggleMic);

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
  if (stream) {
    stream.getTracks().forEach(track => track.stop());
  }
});

// Initialize
loadSession();
