import 'dotenv/config';

async function listGeminiModels() {
  console.log('📋 Listing available Gemini models...\n');

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    const models = data.models || [];
    
    console.log(`✅ Found ${models.length} model(s):\n`);
    
    // Filter for generateContent-capable models
    const generateModels = models.filter(model => 
      model.supportedGenerationMethods?.includes('generateContent')
    );
    
    console.log('🤖 Models supporting generateContent:\n');
    
    generateModels.forEach(model => {
      const modelName = model.name.replace('models/', '');
      console.log(`   📦 ${modelName}`);
      console.log(`      Display name: ${model.displayName}`);
      console.log(`      Input token limit: ${model.inputTokenLimit || 'N/A'}`);
      console.log(`      Output token limit: ${model.outputTokenLimit || 'N/A'}\n`);
    });
    
    console.log('\n✅ Recommended for PR reviews (fast + good quality):\n');
    const recommended = generateModels.filter(m => 
      m.name.includes('flash') && !m.name.includes('exp')
    );
    
    recommended.forEach(model => {
      const modelName = model.name.replace('models/', '');
      console.log(`   ✨ ${modelName}`);
    });
    
  } catch (error) {
    console.error('❌ Failed to list models:');
    console.error(`   ${error.message}\n`);
    process.exit(1);
  }
}

listGeminiModels();
