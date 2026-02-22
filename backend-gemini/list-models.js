/**
 * List Available Gemini Models
 * This will show you which models are actually available with your API key
 */

require('dotenv').config();

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey || apiKey === 'PASTE_YOUR_GEMINI_API_KEY_HERE') {
  console.error('❌ Please add your API key to .env file first!');
  process.exit(1);
}

console.log('🔍 Fetching available Gemini models...\n');

async function listModels() {
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
    );

    if (!response.ok) {
      console.error('❌ Failed to fetch models:', response.status);
      const error = await response.text();
      console.error(error);
      return;
    }

    const data = await response.json();
    
    console.log('✅ Available Models:\n');
    console.log('══════════════════════════════════════════════════════════');
    
    // Filter models that support generateContent
    const contentModels = data.models.filter(model => 
      model.supportedGenerationMethods && 
      model.supportedGenerationMethods.includes('generateContent')
    );

    contentModels.forEach((model, index) => {
      console.log(`\n${index + 1}. ${model.name}`);
      console.log(`   Display Name: ${model.displayName || 'N/A'}`);
      console.log(`   Description: ${model.description || 'N/A'}`);
      console.log(`   Methods: ${model.supportedGenerationMethods.join(', ')}`);
    });

    console.log('\n══════════════════════════════════════════════════════════');
    console.log('\n💡 RECOMMENDED MODEL TO USE:');
    
    if (contentModels.length > 0) {
      // Find the best model
      let bestModel = contentModels.find(m => m.name.includes('gemini-pro')) || contentModels[0];
      
      console.log(`\n   Model: ${bestModel.name}`);
      console.log(`   Use this in your code:\n`);
      
      // Extract just the model identifier
      const modelId = bestModel.name.replace('models/', '');
      console.log(`   https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent`);
      
      console.log('\n   In your server.js, use:');
      console.log(`   const MODEL_NAME = '${modelId}';`);
    } else {
      console.log('\n   ⚠️  No models found that support generateContent!');
      console.log('   Your API key might not be activated properly.');
    }

    console.log('\n══════════════════════════════════════════════════════════\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

listModels();
