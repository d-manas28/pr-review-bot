import 'dotenv/config';
import { geminiModel } from '../config/gemini.config.js';

async function testGemini() {
  console.log('🤖 Testing Gemini API...\n');

  try {
    const result = await geminiModel.generateContent('Say "Hello from Gemini!" in one sentence.');
    const response = result.response.text();
    
    console.log('✅ Gemini API Response:');
    console.log(`   ${response}\n`);
    console.log('✅ Gemini authentication successful!\n');
  } catch (error) {
    console.error('❌ Gemini API failed:');
    console.error(`   ${error.message}\n`);
    process.exit(1);
  }
}

testGemini();
