/**
 * Test Script for Gemini API Connection
 * 
 * Run this to verify your API key is working before starting the server.
 * Usage: node test-api.js
 */

require('dotenv').config();

console.log('╔════════════════════════════════════════════════╗');
console.log('║  🧪 Testing Gemini API Connection            ║');
console.log('╚════════════════════════════════════════════════╝');
console.log('');

// Check if API key exists
const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey || apiKey === 'PASTE_YOUR_GEMINI_API_KEY_HERE') {
  console.error('❌ ERROR: API key not configured!');
  console.error('');
  console.error('📝 Steps to fix:');
  console.error('   1. Open the .env file in this folder');
  console.error('   2. Replace PASTE_YOUR_GEMINI_API_KEY_HERE with your actual key');
  console.error('   3. Save the file');
  console.error('   4. Run this test again');
  console.error('');
  console.error('🔗 Get your API key at: https://aistudio.google.com/');
  process.exit(1);
}

console.log('✓ API key found in .env file');
console.log(`  Key preview: ${apiKey.substring(0, 10)}...${apiKey.substring(apiKey.length - 4)}`);
console.log('');
console.log('🌐 Testing connection to Gemini API...');
console.log('');

// Test API call
async function testAPI() {
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: 'Respond with exactly: "API connection successful!"'
            }]
          }]
        })
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ API request failed!');
      console.error(`   Status: ${response.status} ${response.statusText}`);
      console.error(`   Error: ${errorText}`);
      console.error('');
      console.error('💡 Common issues:');
      console.error('   - Invalid API key (check for typos)');
      console.error('   - API key not activated');
      console.error('   - Billing not enabled (if required)');
      console.error('   - Network/firewall blocking requests');
      console.error('');
      console.error('🔗 Verify your key at: https://aistudio.google.com/');
      process.exit(1);
    }

    const data = await response.json();
    const responseText = data.candidates[0].content.parts[0].text;

    console.log('✅ SUCCESS! API is working!');
    console.log(`   Response: ${responseText}`);
    console.log('');
    console.log('╔════════════════════════════════════════════════╗');
    console.log('║  ✓ Your Gemini API is configured correctly   ║');
    console.log('╚════════════════════════════════════════════════╝');
    console.log('');
    console.log('🚀 Next steps:');
    console.log('   1. Run: npm start');
    console.log('   2. Server will start on http://localhost:3000');
    console.log('   3. Load the Chrome extension');
    console.log('   4. Start practicing interviews!');
    console.log('');

  } catch (error) {
    console.error('❌ Connection error!');
    console.error(`   ${error.message}`);
    console.error('');
    console.error('💡 Possible causes:');
    console.error('   - No internet connection');
    console.error('   - Firewall blocking the request');
    console.error('   - Network proxy issues');
    console.error('');
    process.exit(1);
  }
}

testAPI();
