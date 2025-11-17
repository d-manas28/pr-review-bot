import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize Gemini API
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Get model instance
export const geminiModel = genAI.getGenerativeModel({ 
  model: 'gemini-2.5-flash-lite',
  generationConfig: {
    temperature: 0.3,  // Lower = more focused
    topP: 0.95,
    topK: 40,
    maxOutputTokens: 2048,
  }
});

export const geminiConfig = {
  apiKey: process.env.GEMINI_API_KEY,
  timeout: parseInt(process.env.LLM_TIMEOUT_MS) || 15000
};
